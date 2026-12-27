/** Short names for the types generated from the API's OpenAPI schema (npm run gen:types). */
import type { components } from "./api";

type S = components["schemas"];

export type Account = S["AccountOut"];
export type AccountList = S["AccountList"];
export type AccountType = S["AccountType"];
export type CardStatement = S["CardStatement"];
export type Category = S["CategoryOut"];
export type CategoryType = S["CategoryType"];
export type CategoryRef = S["CategoryRef"];
export type BudgetMonth = S["BudgetMonth"];
export type BudgetFigures = S["BudgetFigures"];
export type CategoryBudget = S["CategoryBudget"];
export type CustomBudget = S["CustomBudgetOut"];
export type Transaction = S["TransactionOut"];
export type TransactionType = S["TransactionType"];
export type TransactionDetail = S["TransactionDetail"];
export type RegisterRow = S["RegisterRow"];
export type PeriodTotals = S["PeriodTotals"];
export type Friend = S["FriendOut"];
export type FriendTxnType = S["FriendTxnType"];
export type Investment = S["InvestmentOut"];
export type Deposit = S["DepositOut"];
export type InterestMethod = S["InterestMethod"];
export type InvestmentDetail = S["InvestmentDetail"];
export type Portfolio = S["Portfolio"];
export type Recurring = S["RecurringOut"];
export type RecurringDetail = S["RecurringDetail"];
export type Occurrence = S["OccurrenceOut"];
export type DashboardSummary = S["DashboardSummary"];
export type CashFlowSeries = S["CashFlowSeries"];
export type Breakdown = S["Breakdown"];
export type Notification = S["Notification"];
export type ReportInfo = S["ReportInfo"];
export type Report = S["ReportOut"];
export type LedgerCheck = S["LedgerCheck"];
export type Settings = S["SettingsOut"];
export type User = S["UserOut"];
export type Session = S["SessionOut"];
export type SetupStatus = S["SetupStatus"];

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}
