import db from "./database";
import type { Member } from "./schema";

type MemberRow = {
  id: number;
  subscription_id: number;
  name: string;
  is_manager: number;
  paid: number;
  created_at: string;
};

// SQLite stores booleans as 0/1 and uses snake_case columns,
// so convert each row into the Member shape the app uses.
function toMember(row: MemberRow): Member {
  return {
    id: row.id,
    subscriptionId: row.subscription_id,
    name: row.name,
    isManager: row.is_manager === 1,
    paid: row.paid === 1,
    createdAt: row.created_at,
  };
}

export function getMembers(subscriptionId: number): Member[] {
  const rows = db.getAllSync<MemberRow>(
    "SELECT * FROM members WHERE subscription_id = ? ORDER BY id",
    [subscriptionId],
  );
  return rows.map(toMember);
}

export function addMember(
  subscriptionId: number,
  name: string,
  isManager = false,
) {
  db.runSync(
    `INSERT INTO members (subscription_id, name, is_manager, paid, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [
      subscriptionId,
      name,
      isManager ? 1 : 0,
      isManager ? 1 : 0, // the manager already pays the provider
      new Date().toISOString(),
    ],
  );
}

// Every non-manager member with their subscription's name (Payment History)
export function getAllSharedMembers(): (Member & {
  subscriptionName: string;
})[] {
  const rows = db.getAllSync<MemberRow & { subscription_name: string }>(
    `SELECT m.*, s.name AS subscription_name
     FROM members m JOIN subscriptions s ON s.id = m.subscription_id
     WHERE m.is_manager = 0
     ORDER BY m.id`,
  );
  return rows.map((r) => ({
    ...toMember(r),
    subscriptionName: r.subscription_name,
  }));
}

// Members still marked unpaid on active subscriptions (month-end reminder)
export function getUnpaidSharedMembers(): {
  name: string;
  subscriptionName: string;
}[] {
  return db
    .getAllSync<{ name: string; subscription_name: string }>(
      `SELECT m.name, s.name AS subscription_name
     FROM members m JOIN subscriptions s ON s.id = m.subscription_id
     WHERE m.is_manager = 0 AND m.paid = 0 AND s.status = 'active'
     ORDER BY m.id`,
    )
    .map((r) => ({ name: r.name, subscriptionName: r.subscription_name }));
}

// Names saved on your own (manager) rows, oldest first
export function getManagerNames(): string[] {
  return db
    .getAllSync<{ name: string }>(
      "SELECT name FROM members WHERE is_manager = 1 GROUP BY name ORDER BY MIN(id)",
    )
    .map((r) => r.name);
}

// Every distinct member name, across all subscriptions
export function getAllMemberNames(): string[] {
  return db
    .getAllSync<{ name: string }>("SELECT DISTINCT name FROM members")
    .map((r) => r.name);
}

export function setMemberPaid(id: number, paid: boolean) {
  db.runSync("UPDATE members SET paid = ? WHERE id = ?", [paid ? 1 : 0, id]);
}

export function deleteMember(id: number) {
  db.runSync("DELETE FROM members WHERE id = ?", [id]);
}

export function deleteMembersForSubscription(subscriptionId: number) {
  db.runSync("DELETE FROM members WHERE subscription_id = ?", [subscriptionId]);
}

// New billing cycle: everyone except the manager goes back to unpaid
export function resetPaidForSubscription(subscriptionId: number) {
  db.runSync(
    "UPDATE members SET paid = 0 WHERE subscription_id = ? AND is_manager = 0",
    [subscriptionId],
  );
}
