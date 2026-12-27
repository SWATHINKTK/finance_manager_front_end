import type { AccountType, FriendTxnType, TransactionType } from "@/types";

export const TRANSACTION_LABELS: Record<TransactionType, string> = {
  expense: "Expense",
  income: "Income",
  investment: "Investment",
  investment_redemption: "Redemption",
  investment_valuation: "Valuation",
  transfer: "Transfer",
  lending: "Money given",
  friend_repayment: "Money received back",
  borrowing: "Money borrowed",
  borrowing_repayment: "Money repaid",
  loan_disbursement: "Loan received",
  loan_repayment: "Loan repayment",
  credit_card_purchase: "Card purchase",
  credit_card_payment: "Card payment",
  refund: "Refund",
  opening_balance: "Opening balance",
};

export const ACCOUNT_LABELS: Record<AccountType, string> = {
  savings: "Savings account",
  current: "Current account",
  cash: "Cash",
  credit_card: "Credit card",
  loan: "Loan",
  other: "Other",
};

export const FRIEND_TYPES: Record<FriendTxnType, { label: string; help: string }> = {
  money_given: { label: "Money given", help: "You lend. They owe you more." },
  money_received: { label: "Money received back", help: "They repay you." },
  money_borrowed: { label: "Money borrowed", help: "They lend to you. You owe more." },
  money_repaid: { label: "Money repaid", help: "You repay them." },
};

export const PAYMENT_TYPES = {
  emi: "EMI",
  sip: "SIP investment",
  rent: "Rent",
  insurance: "Insurance",
  subscription: "Subscription",
  utility: "Utility bill",
  loan_repayment: "Loan repayment",
  recurring_deposit: "Recurring deposit",
  other: "Other",
} as const;

export const FREQUENCIES = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  half_yearly: "Half-yearly",
  yearly: "Yearly",
  custom_days: "Custom interval",
} as const;

export const PRESETS = {
  this_month: "This month",
  last_month: "Last month",
  last_3_months: "Last 3 months",
  last_6_months: "Last 6 months",
  last_12_months: "Last 12 months",
  this_year: "This year",
  last_year: "Last year",
  last_5_years: "Last 5 years",
  custom: "Custom range",
} as const;

export type Preset = keyof typeof PRESETS;

export const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replaceAll("_", " ");
