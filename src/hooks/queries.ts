"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, ApiError, type Params } from "@/lib/api";
import type {
  Account, AccountList, Breakdown, BudgetMonth, CardStatement, CashFlowSeries, Category, CategoryType, DashboardSummary, Friend,
  InvestmentDetail, LedgerCheck, Notification, Occurrence, Page, PeriodTotals, Portfolio, Recurring, RecurringDetail,
  RegisterRow, Report, ReportInfo, Session, Transaction, TransactionDetail,
} from "@/types";

function useGet<T>(path: string, params?: Params, options: { enabled?: boolean; keep?: boolean } = {}) {
  return useQuery({
    queryKey: [path, params ?? {}],
    queryFn: ({ signal }) => api.get<T>(path, params, signal),
    enabled: options.enabled,
    placeholderData: options.keep ? keepPreviousData : undefined,
  });
}

export const useAccounts = (params?: Params) => useGet<AccountList>("/accounts", params);
export const useAccount = (id: string) => useGet<Account>(`/accounts/${id}`);
export const useRegister = (id: string, params: Params) =>
  useGet<Page<RegisterRow>>(`/accounts/${id}/transactions`, params, { keep: true });
export const useStatements = (id: string) => useGet<CardStatement[]>(`/accounts/${id}/statements`);
export const useCategories = (type?: CategoryType) => useGet<Category[]>("/categories", { type });
export const useTransactions = (path: string, params: Params) => useGet<Page<Transaction>>(path, params, { keep: true });
export const useTransaction = (id: string) => useGet<TransactionDetail>(`/transactions/${id}`);
export const usePeriodTotals = (kind: "expenses" | "income") => useGet<PeriodTotals>(`/${kind}/summary`);
export const useFriends = () => useGet<Friend[]>("/friends");
export const useFriend = (id: string) => useGet<Friend>(`/friends/${id}`);
export const usePortfolio = () => useGet<Portfolio>("/investments");
export const useInvestment = (id: string) => useGet<InvestmentDetail>(`/investments/${id}`);
export const useRecurringList = () => useGet<Recurring[]>("/recurring");
export const useRecurring = (id: string) => useGet<RecurringDetail>(`/recurring/${id}`);
export const useDashboard = () => useGet<DashboardSummary>("/dashboard/summary");
export const useCashFlow = (params: Params, enabled = true) =>
  useGet<CashFlowSeries>("/dashboard/cash-flow", params, { keep: true, enabled });
export const useBreakdown = (params: Params, enabled = true) =>
  useGet<Breakdown>("/dashboard/expense-breakdown", params, { keep: true, enabled });
export const useRecent = () => useGet<Transaction[]>("/dashboard/recent-transactions");
export const useUpcoming = (days = 30) => useGet<Occurrence[]>("/dashboard/upcoming-payments", { days });
export const useNotifications = () => useGet<Notification[]>("/dashboard/notifications");
export const useBudgets = (month?: string) => useGet<BudgetMonth>("/budgets", { month }, { keep: true });
export const useReports = () => useGet<ReportInfo[]>("/reports");
export const useReport = (key: string, params: Params, enabled = true) =>
  useGet<Report>(`/reports/${key}`, params, { keep: true, enabled });
export const useSessions = () => useGet<Session[]>("/auth/sessions");
export const useLedgerCheck = (enabled: boolean) => useGet<LedgerCheck>("/settings/ledger-check", undefined, { enabled });

export const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again.");

/** Runs an action with toasts. Every cached figure is refreshed afterwards (see AppProviders). */
export function useAction<V = void, R = unknown>(fn: (v: V) => Promise<R>, success?: string) {
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      if (success) toast.success(success);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
}
