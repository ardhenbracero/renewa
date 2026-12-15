export type Member = {
  id: number;
  subscriptionId: number;
  name: string;
  isManager: boolean;
  paid: boolean;
  createdAt: string;
};

// "biweekly" (every 2 weeks) was added in 1.4; the column is plain TEXT
export type BillingCycle =
  "weekly" | "biweekly" | "monthly" | "yearly" | "custom";

export type SubscriptionStatus = "active" | "cancelled" | "archived";

export type PaymentMethod = "debit" | "credit" | "cash";

export interface Subscription {
  id: number;
  name: string;
  amount: number;
  currency: string;
  billingCycle: BillingCycle;
  customIntervalDays: number | null;
  category: string;
  notes: string | null;
  isTrial: boolean;
  trialConvertsAt: string | null; // ISO date string
  autoPay: boolean;
  startDate: string; // ISO date string
  nextRenewalDate: string; // ISO date string
  status: SubscriptionStatus;
  createdAt: string;
  iconSlug: string | null;
  paymentMethod: PaymentMethod | null; // null for rows created before this field
  // Day of month (1-31) monthly/yearly plans renew on, so a clamped date
  // (Jan 31 -> Feb 28) can return to the 31st. Null on rows from before 1.4:
  // the stored date's day is used instead.
  billingDay: number | null;
}

// Shape used when creating a new subscription (no id/createdAt yet)
export type NewSubscription = Omit<Subscription, "id" | "createdAt">;
