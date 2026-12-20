import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

import { colorForName } from "@/components/InitialsAvatar";
import { serviceColor } from "@/components/service-icon";
import { getService } from "@/constants/service-catalog";
import { toIsoDate } from "@/utils/date";
import { formatCurrency } from "@/utils/format";
import { buildPaymentHistory } from "@/utils/payment-history";
import { getRenewalOccurrencesInMonth, toMonthlyAmount } from "@db/dateLogic";
import { getPaymentsForYear } from "@db/memberPayments";
import { photoKey } from "@db/memberPhotos";
import { getAllSharedMembers, getUnpaidSharedMembers } from "@db/members";
import { getActiveSubscriptions } from "@db/subscriptions";

// Home Screen / Lock Screen widget bridge. The widget (targets/widget, SwiftUI)
// can't read SQLite, so the app writes a small JSON summary into the shared
// App Group container and asks iOS to redraw. Stays on the device.
//
// Expo Go has no native module for this, so it is skipped there (like
// purchases.ts). Widgets only work in a development build or TestFlight.

export const APP_GROUP = "group.com.ardhen.renewa";
const SNAPSHOT_KEY = "widget:snapshot";
const MONTHS_AHEAD = 3; // this month + 2, so the calendar works after the 1st
const MAX_RENEWALS = 250;
const MAX_PEOPLE = 8; // the medium widget shows 4; extra is cheap headroom

const IN_EXPO_GO =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

type WidgetRenewal = {
  id: number;
  name: string;
  date: string; // YYYY-MM-DD
  amount: string; // already formatted, e.g. "₱549"
  color: string; // #RRGGBB
  initials: string;
  // How to draw the icon, same as ServiceLogo: "glyph" (white logo on the
  // brand color), "svg" (color logo on white), "text" (letters), or
  // "initials" (custom service). Images: assets/widget-logos/<logoId>.png
  logoKind: "glyph" | "svg" | "text" | "initials";
  logoId?: string;
  logoText?: string;
  logoFg?: string;
};

// Same initials as InitialsAvatar: first letter of the first two words
function initialsOf(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

// Payment History widget: this year's grid, same data and order as the
// Payment History screen (most missed first). Names only, no amounts.
function buildHistory(today: Date) {
  const year = today.getFullYear();
  const live = getAllSharedMembers();
  const people = buildPaymentHistory(
    year,
    getPaymentsForYear(year),
    live.map((m) => ({
      name: m.name,
      paid: m.paid,
      subscriptionId: m.subscriptionId,
      subscriptionName: m.subscriptionName,
    })),
    today,
  );
  // People who still owe a share this cycle (same as the month-end reminder)
  const unpaidNow = new Set(getUnpaidSharedMembers().map((m) => photoKey(m.name)));
  return {
    year,
    count: people.length,
    unpaidNow: unpaidNow.size,
    people: people.slice(0, MAX_PEOPLE).map((p) => ({
      name: p.name,
      initials: initialsOf(p.name),
      color: colorForName(p.name),
      months: p.months, // 12 statuses, Jan..Dec
    })),
  };
}

function logoFields(iconSlug: string | null) {
  const service = getService(iconSlug);
  if (!service) return { logoKind: "initials" as const };
  const { logo } = service;
  if (logo.kind === "text") {
    return { logoKind: "text" as const, logoText: logo.text, logoFg: logo.fg };
  }
  return { logoKind: logo.kind, logoId: service.id };
}

function buildSnapshot() {
  const today = new Date();
  const renewals: WidgetRenewal[] = [];
  const subs = getActiveSubscriptions();

  // Small widget: same numbers as the Vault card (no currency conversion)
  const monthly = subs.reduce((sum, sub) => sum + toMonthlyAmount(sub), 0);
  const totals = {
    monthly: formatCurrency(monthly),
    yearly: formatCurrency(monthly * 12),
    active: subs.length,
  };

  for (const sub of subs) {
    const color = serviceColor(sub.name, sub.iconSlug);
    const amount = formatCurrency(sub.amount, sub.currency);
    const initials = initialsOf(sub.name);
    const logo = logoFields(sub.iconSlug);
    for (let i = 0; i < MONTHS_AHEAD; i++) {
      const month = new Date(today.getFullYear(), today.getMonth() + i, 1);
      for (const date of getRenewalOccurrencesInMonth(
        sub,
        month.getFullYear(),
        month.getMonth(),
      )) {
        renewals.push({
          id: sub.id,
          name: sub.name,
          date: toIsoDate(date),
          amount,
          color,
          initials,
          ...logo,
        });
      }
    }
  }

  renewals.sort((a, b) => a.date.localeCompare(b.date));
  return {
    v: 1,
    totals,
    renewals: renewals.slice(0, MAX_RENEWALS),
    history: buildHistory(today),
  };
}

let lastJson: string | null = null;

// Called from syncReminders(), which already runs after every change to
// subscriptions and on launch/foreground. Cheap: skips when nothing changed.
export function syncWidget(): void {
  if (Platform.OS !== "ios" || IN_EXPO_GO) return;
  try {
    const json = JSON.stringify(buildSnapshot());
    if (json === lastJson) return;
    const { ExtensionStorage } = require("@bacons/apple-targets");
    new ExtensionStorage(APP_GROUP).set(SNAPSHOT_KEY, json);
    ExtensionStorage.reloadWidget();
    lastJson = json;
  } catch (e) {
    console.warn("Failed to update widget", e);
  }
}
