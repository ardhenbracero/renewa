import db from "./database";
import { photoKey } from "./memberPhotos";

// Saved paid/unpaid status of one member for one closed billing cycle.
export type PaymentRecord = {
  subscriptionId: number;
  subscriptionName: string;
  name: string;
  nameKey: string;
  cycleMonth: string; // YYYY-MM, what the history grid groups by
  cycleDate: string; // YYYY-MM-DD the cycle was closed for
  paid: boolean;
  shareAmount: number;
  currency: string;
};

type PaymentRow = {
  subscription_id: number;
  subscription_name: string;
  name: string;
  name_key: string;
  cycle_month: string;
  cycle_date: string;
  paid: number;
  share_amount: number;
  currency: string;
};

function toRecord(row: PaymentRow): PaymentRecord {
  return {
    subscriptionId: row.subscription_id,
    subscriptionName: row.subscription_name,
    name: row.name,
    nameKey: row.name_key,
    cycleMonth: row.cycle_month,
    cycleDate: row.cycle_date,
    paid: row.paid === 1,
    shareAmount: row.share_amount,
    currency: row.currency,
  };
}

// Save everyone's status for the cycle that is closing. If the same month is
// saved twice (e.g. "Reset for next cycle", then Renew a few days later),
// "paid" wins: the second save happens after the reset, when everyone shows
// unpaid again, and must not erase who had already paid.
export function recordCycle(
  subscriptionId: number,
  cycleDate: string,
  currency: string,
  entries: { name: string; paid: boolean; shareAmount: number }[],
) {
  const month = cycleDate.slice(0, 7);
  const now = new Date().toISOString();
  db.withTransactionSync(() => {
    for (const e of entries) {
      db.runSync(
        `INSERT INTO member_payments
           (subscription_id, name, name_key, cycle_month, cycle_date, paid,
            share_amount, currency, recorded_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (subscription_id, name_key, cycle_month) DO UPDATE SET
           paid = MAX(paid, excluded.paid),
           name = excluded.name,
           cycle_date = excluded.cycle_date,
           share_amount = excluded.share_amount,
           currency = excluded.currency,
           recorded_at = excluded.recorded_at`,
        [
          subscriptionId,
          e.name.trim(),
          photoKey(e.name),
          month,
          cycleDate,
          e.paid ? 1 : 0,
          e.shareAmount,
          currency,
          now,
        ],
      );
    }
  });
}

export function getPaymentsForYear(year: number): PaymentRecord[] {
  const rows = db.getAllSync<PaymentRow>(
    `SELECT p.*, s.name AS subscription_name
     FROM member_payments p JOIN subscriptions s ON s.id = p.subscription_id
     WHERE p.cycle_month LIKE ?
     ORDER BY p.cycle_month`,
    [`${year}-%`],
  );
  return rows.map(toRecord);
}

// Years that have at least one saved cycle, oldest first
export function getPaymentYears(): number[] {
  return db
    .getAllSync<{ year: string }>(
      "SELECT DISTINCT substr(cycle_month, 1, 4) AS year FROM member_payments ORDER BY year",
    )
    .map((r) => Number(r.year));
}

// Settings only shows the Payment History row when there is something to see
export function hasFamilyData(): boolean {
  const row = db.getFirstSync<{ n: number }>(
    `SELECT (SELECT COUNT(*) FROM members WHERE is_manager = 0)
          + (SELECT COUNT(*) FROM member_payments) AS n`,
  );
  return (row?.n ?? 0) > 0;
}

export function deletePaymentsForSubscription(subscriptionId: number) {
  db.runSync("DELETE FROM member_payments WHERE subscription_id = ?", [
    subscriptionId,
  ]);
}
