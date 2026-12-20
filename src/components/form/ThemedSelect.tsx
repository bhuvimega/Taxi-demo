"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { Check } from "lucide-react";
import type { SelectOption } from "./Select";

type Props = Omit<BaseSelect.Trigger.Props, "value" | "onChange" | "children"> & {
  value: string;
  onValueChange: (value: string) => void;
  /** Runs when the list closes (the form field's onBlur). */
  onClose?: () => void;
  options: readonly SelectOption[];
  /** Shown while the value is "". With `clearable` it is also the first row, to go back to "". */
  placeholder?: string;
  clearable?: boolean;
  /** The name of the open list for screen readers (the field label). */
  listLabel?: string;
};

/** Our green dropdown (Base UI Select): the closed box + the list. The caller adds the display, the left padding and the border colour in `className`. */
export function ThemedSelect({ value, onValueChange, onClose, options, placeholder, clearable, listLabel, className, ...trigger }: Props) {
  const items = [...(clearable && placeholder !== undefined ? [{ value: null, label: placeholder, disabled: false }] : []), ...options];

  return (
    <BaseSelect.Root
      items={items}
      value={value || null}
      onValueChange={(v) => onValueChange(v ?? "")}
      onOpenChange={(open) => {
        if (!open) onClose?.();
      }}
    >
      <BaseSelect.Trigger
        {...trigger}
        className={`h-12 w-full min-w-0 items-center rounded-xl border bg-card pr-9 text-left text-sm text-body outline-none focus:border-brand data-[popup-open]:border-brand ${className ?? ""}`}
      >
        <BaseSelect.Value placeholder={placeholder} className="truncate data-[placeholder]:text-subtle" />
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          alignItemWithTrigger={false}
          collisionAvoidance={{ fallbackAxisSide: "none" }}
          className="z-[70]"
        >
          <BaseSelect.Popup className="max-h-[min(20rem,var(--available-height))] w-(--anchor-width) max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg outline-none">
            <BaseSelect.List aria-label={listLabel}>
              {items.map((o) => (
                <BaseSelect.Item
                  key={o.value ?? ""}
                  value={o.value}
                  disabled={o.disabled}
                  className="flex min-h-11 cursor-default items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm leading-snug text-foreground outline-none select-none data-[highlighted]:bg-brand-light data-[selected]:font-semibold data-[selected]:text-brand-text data-[disabled]:opacity-50"
                >
                  <BaseSelect.ItemText>{o.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator>
                    <Check className="size-4" aria-hidden="true" />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
