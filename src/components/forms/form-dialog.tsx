"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useId, useRef, type ReactNode } from "react";
import { FormProvider, useForm, type DefaultValues, type FieldValues, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { Keypad } from "@/components/forms/amount-pad";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { errorMessage } from "@/hooks/queries";
import { useIsPhone } from "@/hooks/use-media";
import { ApiError } from "@/lib/api";
import { newId } from "@/lib/id";

type FormSchema = z.ZodType<FieldValues, FieldValues>;

interface FormProps<S extends FormSchema> {
  schema: S;
  defaultValues: z.input<S>;
  /** The key stays the same while the same values are retried, so a retry never posts twice. */
  onSubmit: (values: z.output<S>, key: string) => Promise<unknown>;
  success: string;
  submitLabel: string;
  onDone?: () => void;
  onCancel?: () => void;
  children: ReactNode;
  footer?: (buttons: ReactNode) => ReactNode;
}

export function EntityForm<S extends FormSchema>({
  schema, defaultValues, onSubmit, success, submitLabel, onDone, onCancel, children, footer,
}: FormProps<S>) {
  const form = useForm<z.input<S>, unknown, z.output<S>>({
    resolver: zodResolver(schema) as unknown as Resolver<z.input<S>, unknown, z.output<S>>,
    defaultValues: defaultValues as DefaultValues<z.input<S>>,
  });
  const attempt = useRef({ body: "", key: "" });
  const save = useMutation({
    mutationFn: (values: z.output<S>) => {
      const body = JSON.stringify(values);
      if (attempt.current.body !== body) attempt.current = { body, key: newId() };
      return onSubmit(values, attempt.current.key);
    },
    onSuccess: () => {
      toast.success(success);
      onDone?.();
    },
    onError: (error) => {
      const fields = error instanceof ApiError ? error.fields : {};
      const known = Object.entries(fields).filter(([name]) => name in (form.getValues() as FieldValues));
      for (const [name, message] of known) form.setError(name as never, { message }, { shouldFocus: true });
      if (known.length === 0) form.setError("root", { message: errorMessage(error) });
      toast.error(errorMessage(error));
    },
  });
  const root = form.formState.errors.root?.message;
  const buttons = (
    <>
      {onCancel && (
        <Button type="button" variant="outline" size="lg" className="max-sm:hidden" onClick={onCancel}>
          Cancel
        </Button>
      )}
      <Button type="submit" size="lg" className="max-sm:h-12 max-sm:w-full max-sm:text-base" disabled={save.isPending}>
        {save.isPending ? "Saving…" : submitLabel}
      </Button>
    </>
  );
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
        {children}
        {root && (
          <p role="alert" className="rounded-lg bg-expense/10 px-3 py-2 text-sm text-expense">
            {root}
          </p>
        )}
        {footer ? footer(buttons) : <div className="flex justify-end gap-2">{buttons}</div>}
      </form>
    </FormProvider>
  );
}

export interface DialogState {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FormDialog<S extends FormSchema>({ open, onOpenChange, title, description, header, pad, children, ...form }:
  Omit<FormProps<S>, "onCancel" | "footer"> & DialogState & {
    title: string; description?: ReactNode;
    /** Shown in place of the title on phones. */
    header?: ReactNode;
    /** Adds the keypad on phones. The form needs a MainAmount. */
    pad?: boolean;
  }) {
  const id = useId();
  const phone = useIsPhone();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[94dvh] flex-col gap-0 p-0 sm:max-w-lg" aria-describedby={description ? id : undefined}>
        <span className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-foreground/20 sm:hidden" aria-hidden />
        <DialogHeader className="shrink-0 gap-1 px-5 pb-3 max-sm:min-h-14 max-sm:items-center max-sm:justify-center max-sm:px-16 max-sm:pt-1 max-sm:text-center sm:pt-5 sm:pr-14">
          <DialogTitle className={phone && header ? "sr-only" : "text-lg leading-tight font-bold"}>{title}</DialogTitle>
          {phone && header}
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-1 sm:px-5">
          {description && <DialogDescription id={id} className={pad ? "mb-4 max-sm:sr-only" : "mb-4 max-sm:text-center"}>{description}</DialogDescription>}
        <EntityForm
          {...form}
          onCancel={() => onOpenChange(false)}
          onDone={() => {
            onOpenChange(false);
            form.onDone?.();
          }}
          footer={(buttons) => (
            <DialogFooter className="sticky bottom-0 z-10 -mx-4 mt-4 mb-0 block rounded-none border-0 bg-background px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:-mx-5 sm:flex sm:px-5 sm:pb-5">
              {phone && pad && <Keypad />}
              {buttons}
            </DialogFooter>
          )}
        >
          {children}
        </EntityForm>
        </div>
      </DialogContent>
    </Dialog>
  );
}
