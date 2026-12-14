import type { PaymentRecord } from "@db/memberPayments";
import { photoKey } from "@db/memberPhotos";

// What one month cell shows for a person:
// paid     every saved cycle that month was paid
// unpaid   none were paid
// partial  paid on some plans, not others
// pending  current month, not saved yet, still unpaid (live status)
// none     nothing to show (no cycle closed, or a future month)
export type MonthStatus = "paid" | "unpaid" | "partial" | "pending" | "none";

export type PersonHistory = {
  key: string; // photoKey(name)
  name: string;
  plans: string[]; // subscription names, for the subtitle
  months: MonthStatus[]; // 12 entries, Jan..Dec
  paidCount: number; // saved cycles only; the live month isn't counted
  recordedCount: number;
  missedMonths: number[]; // 0-based month indexes with an unpaid cycle
};

export type LiveMember = {
  name: string;
  paid: boolean;
  subscriptionId: number;
  subscriptionName: string;
};

// Month labels for the history strip: three letters when there is room,
// two on narrow phones (see PersonCard)
export const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
export const MONTH_TINY = [
  "Ja",
  "Fe",
  "Mr",
  "Ap",
  "My",
  "Jn",
  "Jl",
  "Au",
  "Se",
  "Oc",
  "No",
  "De",
];
export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Groups saved cycles (and, for the current month, live paid flags) by person.
// People are matched by name across subscriptions, like member photos.
export function buildPaymentHistory(
  year: number,
  records: PaymentRecord[],
  live: LiveMember[],
  today = new Date(),
): PersonHistory[] {
  type Entry = { paid: boolean; live: boolean };
  const people = new Map<
    string,
    {
      name: string;
      plans: Set<string>;
      months: Entry[][];
      paid: number;
      total: number;
      missed: Set<number>;
    }
  >();

  const person = (name: string) => {
    const key = photoKey(name);
    let p = people.get(key);
    if (!p) {
      p = {
        name: name.trim(),
        plans: new Set(),
        months: Array.from({ length: 12 }, () => []),
        paid: 0,
        total: 0,
        missed: new Set(),
      };
      people.set(key, p);
    }
    return p;
  };

  const saved = new Set<string>(); // subscription|name|month already saved
  for (const r of records) {
    const month = Number(r.cycleMonth.slice(5, 7)) - 1;
    const p = person(r.name);
    p.plans.add(r.subscriptionName);
    p.months[month].push({ paid: r.paid, live: false });
    p.total += 1;
    if (r.paid) p.paid += 1;
    else p.missed.add(month);
    saved.add(`${r.subscriptionId}|${r.nameKey}|${month}`);
  }

  // Current members: always listed this year, and the current month shows
  // their live status until the cycle is saved.
  if (year === today.getFullYear()) {
    const month = today.getMonth();
    for (const m of live) {
      const p = person(m.name);
      p.name = m.name.trim(); // prefer today's spelling
      p.plans.add(m.subscriptionName);
      if (!saved.has(`${m.subscriptionId}|${photoKey(m.name)}|${month}`)) {
        p.months[month].push({ paid: m.paid, live: true });
      }
    }
  }

  const statusOf = (entries: Entry[]): MonthStatus => {
    if (entries.length === 0) return "none";
    const paid = entries.filter((e) => e.paid).length;
    if (paid === entries.length) return "paid";
    if (paid > 0) return "partial";
    return entries.some((e) => e.live) ? "pending" : "unpaid";
  };

  return (
    [...people.entries()]
      .map(([key, p]) => ({
        key,
        name: p.name,
        plans: [...p.plans].sort(),
        months: p.months.map(statusOf),
        paidCount: p.paid,
        recordedCount: p.total,
        missedMonths: [...p.missed].sort((a, b) => a - b),
      }))
      // Most missed first, so the people to follow up with are on top
      .sort(
        (a, b) =>
          b.missedMonths.length - a.missedMonths.length ||
          a.name.localeCompare(b.name),
      )
  );
}
