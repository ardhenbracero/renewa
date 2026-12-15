import { parseIsoDate } from "@/utils/date";
import { BillingCycle, Subscription } from "./schema";

// Adds `months` to a date, landing on `day` (default: the date's own day)
// clamped to the last day of the target month (Jan 31 + 1 month = Feb 28,
// not Mar 3). Passing the billing day lets Feb 28 + 1 month be Mar 31.
function addMonthsClamped(
  date: Date,
  months: number,
  day = date.getDate(),
): Date {
  const result = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0,
  ).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

// Returns the date `times` billing cycles after `date`. Monthly and yearly
// steps land on `billingDay` (clamped to short months), so the day survives
// Renew storing a clamped date: Jan 31 -> Feb 28 -> Mar 31, not Mar 28.
export function addBillingCycles(
  date: Date,
  cycle: BillingCycle,
  customDays: number | null,
  times = 1,
  billingDay = date.getDate(),
): Date {
  const result = new Date(date);
  switch (cycle) {
    case "weekly":
      result.setDate(result.getDate() + 7 * times);
      break;
    case "biweekly":
      result.setDate(result.getDate() + 14 * times);
      break;
    case "monthly":
      return addMonthsClamped(date, times, billingDay);
    case "yearly":
      return addMonthsClamped(date, 12 * times, billingDay);
    case "custom":
      result.setDate(result.getDate() + (customDays ?? 30) * times);
      break;
  }
  return result;
}

// Stored nextRenewalDate parsed as local midnight (older rows may carry a time)
function storedRenewalDate(sub: Subscription): Date {
  return parseIsoDate(sub.nextRenewalDate.slice(0, 10));
}

// The stored date's n-th cycle, on the subscription's billing day
function cycleAt(sub: Subscription, n: number): Date {
  const start = storedRenewalDate(sub);
  return addBillingCycles(
    start,
    sub.billingCycle,
    sub.customIntervalDays,
    n,
    sub.billingDay ?? start.getDate(),
  );
}

// How many cycles past the stored date the upcoming renewal is
function cyclesUntilUpcoming(sub: Subscription): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let n = 0;
  while (cycleAt(sub, n) < today) n++;
  return n;
}

// Given a subscription, returns its next renewal date rolled forward
// past today, if it's fallen behind (e.g. app wasn't opened for a while)
export function getUpcomingRenewalDate(sub: Subscription): Date {
  return cycleAt(sub, cyclesUntilUpcoming(sub));
}

// The date a subscription moves to when the user taps "Renew":
// one billing cycle after its current upcoming renewal.
export function getNextRenewalAfter(sub: Subscription): Date {
  return cycleAt(sub, cyclesUntilUpcoming(sub) + 1);
}

// Free trials end on their first charge: trialConvertsAt, saved by the form
// (1.4+). Older trials fall back to the stored renewal date, so a trial whose
// date has rolled past it stops counting as one.
export function isTrialRenewal(sub: Subscription, renewal: Date): boolean {
  if (!sub.isTrial) return false;
  const end = parseIsoDate(
    (sub.trialConvertsAt ?? sub.nextRenewalDate).slice(0, 10),
  );
  return renewal.getTime() <= end.getTime();
}

// Still in the free trial: the upcoming renewal is the trial's end
export function isTrialActive(sub: Subscription): boolean {
  return isTrialRenewal(sub, getUpcomingRenewalDate(sub));
}
// Converts a subscription's cost into a monthly-equivalent amount,
// used for the "Monthly total" figure on the Vault screen
export function toMonthlyAmount(sub: Subscription): number {
  switch (sub.billingCycle) {
    case "weekly":
      return sub.amount * 4.345;
    case "biweekly":
      return sub.amount * (4.345 / 2);
    case "monthly":
      return sub.amount;
    case "yearly":
      return sub.amount / 12;
    case "custom":
      return sub.amount * (30 / (sub.customIntervalDays ?? 30));
  }
}

// Projects a subscription's renewal cycle forward from its stored
// nextRenewalDate and returns every occurrence that falls within the
// given calendar month (month is 0-indexed, JS Date convention).
// Used by the Timeline screen to plot renewal dots on a month grid.
export function getRenewalOccurrencesInMonth(
  sub: Subscription,
  year: number,
  month: number,
): Date[] {
  const occurrences: Date[] = [];
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 1);

  const at = (n: number) => cycleAt(sub, n);

  // Fast-forward up to the start of the target month.
  // Capped iteration count as a safety net against bad data.
  let n = 0;
  while (at(n) < monthStart && n < 240) n++;

  let safety = 0;
  while (at(n) < monthEnd && safety < 60) {
    const cursor = at(n);
    if (cursor >= monthStart) occurrences.push(cursor);
    n++;
    safety++;
  }

  return occurrences;
}
