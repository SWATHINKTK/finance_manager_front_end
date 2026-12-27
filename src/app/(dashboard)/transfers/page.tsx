"use client";

import { ArrowLeftRight } from "lucide-react";
import { useState } from "react";

import { PageHeader } from "@/components/common/page";
import { TransferDialog } from "@/components/forms/transfers";
import { TransactionList } from "@/components/transactions/transaction-list";
import { Button } from "@/components/ui/button";

export default function TransfersPage() {
  const [open, setOpen] = useState(false);
  const add = <Button size="lg" onClick={() => setOpen(true)}><ArrowLeftRight /> New transfer</Button>;
  return (
    <>
      <PageHeader title="Transfers" description="Money moved between your own bank and cash accounts." actions={add} />
      <TransactionList path="/transfers" showCategory={false} emptyAction={add} emptyText="Move money between two of your accounts." />
      {open && <TransferDialog open onOpenChange={setOpen} />}
    </>
  );
}
