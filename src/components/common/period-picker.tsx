"use client";

import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Params } from "@/lib/api";
import { PRESETS, type Preset } from "@/lib/labels";

export interface Period {
  preset: Preset;
  start?: string;
  end?: string;
}

/** A custom range is only sent once both ends are chosen and in order. */
export const periodReady = (p: Period) => p.preset !== "custom" || !!(p.start && p.end && p.start <= p.end);
export const periodParams = (p: Period): Params =>
  p.preset === "custom" ? { preset: p.preset, start_date: p.start, end_date: p.end } : { preset: p.preset };

export function PeriodPicker({ value, onChange, presets, label = "Period" }: {
  value: Period; onChange: (p: Period) => void; presets: Preset[]; label?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <NativeSelect aria-label={label} value={value.preset} onChange={(e) => onChange({ ...value, preset: e.target.value as Preset })}>
        {presets.map((p) => (
          <NativeSelectOption key={p} value={p}>
            {PRESETS[p]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {value.preset === "custom" && (
        <>
          <Input type="date" aria-label="From" className="w-36" value={value.start ?? ""} max={value.end}
                 onChange={(e) => onChange({ ...value, start: e.target.value })} />
          <Input type="date" aria-label="To" className="w-36" value={value.end ?? ""} min={value.start}
                 onChange={(e) => onChange({ ...value, end: e.target.value })} />
        </>
      )}
    </div>
  );
}
