import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CashEntryDialog } from "@/components/forms/cash-entry";
import { TransferDialog } from "@/components/forms/transfers";
import { ApiError, api } from "@/lib/api";

vi.mock("@/providers/session-provider", async () => {
  const { createFormatters, DEFAULT_PREFS } = await import("@/lib/format");
  const format = createFormatters(DEFAULT_PREFS);
  return { useFormat: () => format, useSession: () => ({ format, settings: { today: "2026-12-24" } }) };
});

const account = (id: string, name: string) => ({
  id, name, type: "savings", status: "active", balance: "5000.00", is_liability: false, masked_number: null, card: null,
});
const category = { id: "c1", name: "Groceries", type: "expense", parent_id: null, status: "active", icon: "tag", color: "#111111", in_use: true };

function show(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  vi.spyOn(api, "get").mockImplementation(async (path: string) =>
    (path.startsWith("/categories") ? [category] : { items: [account("a1", "Savings"), account("a2", "Wallet")], total_balance: "10000.00", total_owed: "0.00" }) as never);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("expense form", () => {
  const fill = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.type(screen.getByLabelText("Amount"), "1,250.50");
    await screen.findByRole("option", { name: /Groceries/ });
    await user.selectOptions(screen.getByLabelText("Category"), "c1");
    await screen.findByRole("option", { name: /Savings/ });
    await user.selectOptions(screen.getByLabelText("Paid from"), "a1");
  };

  it("explains what is missing and sends nothing", async () => {
    const post = vi.spyOn(api, "post");
    show(<CashEntryDialog kind="expense" open onOpenChange={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Add expense" }));
    expect(await screen.findByText("Enter an amount")).toBeInTheDocument();
    expect(screen.getByText("Choose a category", { selector: "p" })).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("sends the exact amount as a string, then closes", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ id: "t1" } as never);
    const close = vi.fn();
    const user = userEvent.setup();
    show(<CashEntryDialog kind="expense" open onOpenChange={close} />);
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Add expense" }));
    await waitFor(() => expect(close).toHaveBeenCalledWith(false));
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][0]).toBe("/expenses");
    expect(post.mock.calls[0][1]).toMatchObject({ amount: "1250.50", category_id: "c1", account_id: "a1" });
  });

  it("reuses the idempotency key when the same save is retried", async () => {
    const post = vi.spyOn(api, "post").mockRejectedValueOnce(new ApiError("Try again", 503, "unavailable")).mockResolvedValue({ id: "t1" } as never);
    const close = vi.fn();
    const user = userEvent.setup();
    show(<CashEntryDialog kind="expense" open onOpenChange={close} />);
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Add expense" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again");
    await user.click(screen.getByRole("button", { name: "Add expense" }));
    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(post.mock.calls[0][2]).toBeTruthy();
    expect(post.mock.calls[1][2]).toBe(post.mock.calls[0][2]);
  });
});

it("refuses a transfer to the same account", async () => {
  const post = vi.spyOn(api, "post");
  const user = userEvent.setup();
  show(<TransferDialog open onOpenChange={() => {}} />);
  await user.type(screen.getByLabelText("Amount"), "100");
  await screen.findAllByRole("option", { name: /Savings/ });
  const [from, to] = [screen.getByLabelText("From"), screen.getByLabelText("To")] as HTMLSelectElement[];
  await user.selectOptions(from, "a1");
  if ([...to.options].some((o) => o.value === "a1")) await user.selectOptions(to, "a1");
  await user.click(screen.getByRole("button", { name: /transfer/i }));
  await waitFor(() => expect(to).toHaveAttribute("aria-invalid", "true"));
  expect(post).not.toHaveBeenCalled();
});
