"use client";

import { useState, type ReactElement, type ReactNode } from "react";

import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/queries";

/** Asks first, then runs. Stays open if the action fails, so the reason can be read. */
export function ConfirmDialog({ open, onOpenChange, title, children, confirmLabel, run, success, onDone, destructive = true }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; children: ReactNode; confirmLabel: string;
  run: () => Promise<unknown>; success: string; onDone?: () => void; destructive?: boolean;
}) {
  const action = useAction(run, success);
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{children}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={action.isPending}>Go back</AlertDialogCancel>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={action.isPending}
            onClick={() =>
              action.mutate(undefined, {
                onSuccess: () => {
                  onOpenChange(false);
                  onDone?.();
                },
              })
            }
          >
            {action.isPending ? "Working…" : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ConfirmButton({ trigger, ...props }: {
  trigger: (open: () => void) => ReactElement;
} & Omit<Parameters<typeof ConfirmDialog>[0], "open" | "onOpenChange">) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {trigger(() => setOpen(true))}
      {open && <ConfirmDialog open onOpenChange={setOpen} {...props} />}
    </>
  );
}
