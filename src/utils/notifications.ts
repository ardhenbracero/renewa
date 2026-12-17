import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

import { formatCurrency } from "@/utils/format";
import { syncWidget } from "@/utils/widget";
import {
  getNextRenewalAfter,
  getUpcomingRenewalDate,
  isTrialRenewal,
} from "@db/dateLogic";
import { getUnpaidSharedMembers } from "@db/members";
import type { Subscription } from "@db/schema";
import { getActiveSubscriptions } from "@db/subscriptions";

// Local, on-device reminders only: nothing is sent to a server. All at 9:00 AM:
// - the day before each renewal (main "Renewal reminders" switch)
// - 7 days before, for plans longer than a week (own switch, on by default)
// - the last day of the month, if a Family Sharing member hasn't paid

const ENABLED_KEY = "settings:reminders";
const WEEK_BEFORE_KEY = "settings:weekReminders";
const REMIND_HOUR = 9;
const MAX_SCHEDULED = 60; // iOS keeps at most 64 pending local notifications

// Show reminders as a banner even while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export type ReminderPermission = "granted" | "denied" | "undetermined";

export async function getRemindersEnabled(): Promise<boolean> {
  try {
    // On by default; only an explicit "false" turns reminders off
    return (await AsyncStorage.getItem(ENABLED_KEY)) !== "false";
  } catch {
    return true;
  }
}

export async function getWeekBeforeEnabled(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(WEEK_BEFORE_KEY)) !== "false";
  } catch {
    return true;
  }
}

export async function setWeekBeforeEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(WEEK_BEFORE_KEY, String(enabled));
  } catch (e) {
    console.warn("Failed to save week-before setting", e);
  }
  await syncReminders();
}

export async function setRemindersEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(ENABLED_KEY, String(enabled));
  } catch (e) {
    console.warn("Failed to save reminder setting", e);
  }
  await syncReminders();
}

export async function getReminderPermission(): Promise<ReminderPermission> {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (granted) return "granted";
  return canAskAgain ? "undetermined" : "denied";
}

// Asks iOS once; afterwards the user has to change it in iOS Settings
async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

// 9:00 AM local time, `daysBefore` days before `renewal`
function reminderTime(renewal: Date, daysBefore: number): Date {
  return new Date(
    renewal.getFullYear(),
    renewal.getMonth(),
    renewal.getDate() - daysBefore,
    REMIND_HOUR,
  );
}

// The first reminder still in the future: the upcoming renewal's, or the
// one after it if that time has already passed
function nextReminder(
  sub: Subscription,
  daysBefore: number,
): { fireAt: Date; renewal: Date } | null {
  const now = Date.now();
  for (const renewal of [
    getUpcomingRenewalDate(sub),
    getNextRenewalAfter(sub),
  ]) {
    const fireAt = reminderTime(renewal, daysBefore);
    if (fireAt.getTime() > now) return { fireAt, renewal };
  }
  return null;
}

// A week-before reminder only makes sense when a cycle is longer than a week
function hasWeekBefore(sub: Subscription): boolean {
  if (sub.billingCycle === "weekly") return false;
  if (sub.billingCycle === "custom") return (sub.customIntervalDays ?? 30) > 7;
  return true;
}

function weekBeforeContent(sub: Subscription, renewal: Date) {
  const price = formatCurrency(sub.amount, sub.currency);
  const day = renewal.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  if (isTrialRenewal(sub, renewal)) {
    return {
      title: `Your ${sub.name} trial ends in a week`,
      body: sub.autoPay
        ? `It becomes ${price} on ${day}. Cancel before then if you don't want it.`
        : `It ends on ${day} and won't auto-renew.`,
    };
  }
  return {
    title: `${sub.name} renews in a week`,
    body: sub.autoPay
      ? `${price} will be charged on ${day}.`
      : `${price} is due on ${day}.`,
  };
}

// 9:00 AM on the last day of this month, or next month's if that has passed
function monthEndTime(): Date {
  const now = new Date();
  for (const offset of [1, 2]) {
    const fireAt = new Date(
      now.getFullYear(),
      now.getMonth() + offset,
      0, // day 0 = last day of the previous month
      REMIND_HOUR,
    );
    if (fireAt.getTime() > now.getTime()) return fireAt;
  }
  return new Date(now.getFullYear(), now.getMonth() + 2, 0, REMIND_HOUR);
}

// "Ana (Netflix)", "Ana (Netflix) and Ben (Spotify)", "Ana, Ben and 2 others"
function unpaidSharesContent(
  unpaid: { name: string; subscriptionName: string }[],
) {
  const count = unpaid.length;
  if (count === 1) {
    const [m] = unpaid;
    return {
      title: `${m.name} hasn't paid yet`,
      body: `Their ${m.subscriptionName} share is still marked unpaid.`,
    };
  }
  const named = unpaid.map((m) => `${m.name} (${m.subscriptionName})`);
  const who =
    count === 2
      ? `${named[0]} and ${named[1]}`
      : `${unpaid[0].name}, ${unpaid[1].name} and ${count - 2} ${
          count - 2 === 1 ? "other" : "others"
        }`;
  return {
    title: `${count} shares still unpaid`,
    body: `${who} haven't paid their share yet.`,
  };
}

function reminderContent(sub: Subscription, renewal: Date) {
  const price = formatCurrency(sub.amount, sub.currency);
  // "Trial ends" only for the renewal where the trial ends, not every cycle
  if (isTrialRenewal(sub, renewal)) {
    return {
      title: `Your ${sub.name} trial ends tomorrow`,
      body: sub.autoPay
        ? `Cancel today if you don't want to be charged ${price}.`
        : "It won't auto-renew. Renew it if you want to keep it.",
    };
  }
  // Only debit/credit name a card; cash or "Not set" keeps the short wording
  const card =
    sub.paymentMethod === "debit" || sub.paymentMethod === "credit"
      ? ` to your ${sub.paymentMethod} card`
      : "";
  return {
    title: `${sub.name} renews tomorrow`,
    body: sub.autoPay
      ? `${price} will be charged automatically${card}.`
      : `${price} is due. Remember to pay it.`,
  };
}

let lastPlan: string | null = null;
let queue: Promise<void> = Promise.resolve();

// Rebuilds all scheduled reminders from the database. Safe to call often:
// calls run one at a time, and nothing is rescheduled if the plan is unchanged.
export function syncReminders(): Promise<void> {
  queue = queue.then(runSync, runSync);
  return queue;
}

async function runSync() {
  // The widget needs the same triggers as reminders, but not their switches
  syncWidget();
  try {
    const enabled = await getRemindersEnabled();
    const weekBefore = enabled && (await getWeekBeforeEnabled());
    let subs = enabled ? getActiveSubscriptions() : [];
    let unpaid = enabled ? getUnpaidSharedMembers() : [];
    if ((subs.length > 0 || unpaid.length > 0) && !(await ensurePermission())) {
      subs = [];
      unpaid = [];
    }

    type Planned = {
      fireAt: Date;
      title: string;
      body: string;
      data: Record<string, string | number>;
    };
    const all: Planned[] = [];

    for (const sub of subs) {
      const dayBefore = nextReminder(sub, 1);
      if (dayBefore) {
        all.push({
          fireAt: dayBefore.fireAt,
          ...reminderContent(sub, dayBefore.renewal),
          data: { subscriptionId: sub.id, kind: "day-before" },
        });
      }
      const week =
        weekBefore && hasWeekBefore(sub) ? nextReminder(sub, 7) : null;
      if (week) {
        all.push({
          fireAt: week.fireAt,
          ...weekBeforeContent(sub, week.renewal),
          data: { subscriptionId: sub.id, kind: "week-before" },
        });
      }
    }

    // One reminder for everyone still unpaid. Paid flags only change in the
    // app, and every change re-syncs, so this text is never out of date.
    if (unpaid.length > 0) {
      all.push({
        fireAt: monthEndTime(),
        ...unpaidSharesContent(unpaid),
        data: { kind: "unpaid-shares" },
      });
    }

    // Soonest first; iOS keeps only 64 pending, so the rest wait for a later sync
    const plan = all
      .sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime())
      .slice(0, MAX_SCHEDULED);

    const key = JSON.stringify(plan);
    if (key === lastPlan) return;

    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const p of plan) {
      await Notifications.scheduleNotificationAsync({
        content: { title: p.title, body: p.body, data: p.data },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: p.fireAt,
        },
      });
    }
    lastPlan = key;
  } catch (e) {
    console.warn("Failed to sync reminders", e);
  }
}
