import * as SQLite from "expo-sqlite";

const db = SQLite.openDatabaseSync("renewa.db");

export function initDatabase() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      billingCycle TEXT NOT NULL,
      customIntervalDays INTEGER,
      category TEXT NOT NULL DEFAULT 'Other',
      notes TEXT,
      isTrial INTEGER NOT NULL DEFAULT 0,
      trialConvertsAt TEXT,
      autoPay INTEGER NOT NULL DEFAULT 1,
      startDate TEXT NOT NULL,
      nextRenewalDate TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subscription_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    is_manager INTEGER NOT NULL DEFAULT 0,
    paid INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_members_subscription ON members(subscription_id);

  -- One photo per member NAME, shared by every subscription that has a
  -- member with that name. file is a name inside documents/member-photos/.
  CREATE TABLE IF NOT EXISTS member_photos (
    name_key TEXT PRIMARY KEY,
    file TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  -- Payment history (1.3): when a cycle closes (Renew or "Reset for next
  -- cycle"), each member's paid status is saved here before it is reset.
  -- One row per subscription + member name + month; matched by name like
  -- member_photos, so history survives removing and re-adding a member.
  CREATE TABLE IF NOT EXISTS member_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subscription_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    name_key TEXT NOT NULL,
    cycle_month TEXT NOT NULL,
    cycle_date TEXT NOT NULL,
    paid INTEGER NOT NULL,
    share_amount REAL NOT NULL,
    currency TEXT NOT NULL,
    recorded_at TEXT NOT NULL,
    UNIQUE (subscription_id, name_key, cycle_month)
  );
  CREATE INDEX IF NOT EXISTS idx_member_payments_month ON member_payments(cycle_month);
  `);

  migrateAddIconSlugColumn();
  migrateAddPaymentMethodColumn();
  migrateAddBillingDayColumn();
}

function migrateAddIconSlugColumn() {
  const columns = db.getAllSync<{ name: string }>(
    "PRAGMA table_info(subscriptions);",
  );
  const hasIconSlug = columns.some((col) => col.name === "iconSlug");
  if (!hasIconSlug) {
    db.execSync("ALTER TABLE subscriptions ADD COLUMN iconSlug TEXT;");
  }
}

function migrateAddPaymentMethodColumn() {
  const columns = db.getAllSync<{ name: string }>(
    "PRAGMA table_info(subscriptions);",
  );
  const hasPaymentMethod = columns.some((col) => col.name === "paymentMethod");
  if (!hasPaymentMethod) {
    db.execSync("ALTER TABLE subscriptions ADD COLUMN paymentMethod TEXT;");
  }
}

// 1.4: remembers the billing day of month (see Subscription.billingDay).
// Left null on existing rows; the stored renewal date's day is the fallback.
function migrateAddBillingDayColumn() {
  const columns = db.getAllSync<{ name: string }>(
    "PRAGMA table_info(subscriptions);",
  );
  if (!columns.some((col) => col.name === "billingDay")) {
    db.execSync("ALTER TABLE subscriptions ADD COLUMN billingDay INTEGER;");
  }
}

export default db;
