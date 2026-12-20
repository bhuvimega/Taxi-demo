"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { Check, MapPin } from "lucide-react";

type Props = Omit<Autocomplete.Input.Props, "value" | "defaultValue" | "onChange"> & {
  value: string;
  /** Called with the text after every keystroke and when a suggestion is picked. */
  onValueChange: (value: string) => void;
  suggestions: readonly string[];
  /** The row shown when nothing matches the text. */
  emptyText?: string;
};

/** A text box with our green suggestion list (Base UI Autocomplete). The text is free: a suggestion only fills it in. Same look as ThemedSelect. */
export function SuggestInput({ value, onValueChange, suggestions, emptyText = "No matches found", ...input }: Props) {
  return (
    <Autocomplete.Root items={suggestions} value={value} onValueChange={onValueChange} openOnInputClick>
      <Autocomplete.Input {...input} />
      <Autocomplete.Portal>
        <Autocomplete.Positioner
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          collisionAvoidance={{ fallbackAxisSide: "none" }}
          className="z-[70]"
        >
          <Autocomplete.Popup className="w-(--anchor-width) max-w-[calc(100vw-1rem)] rounded-xl border bg-popover text-popover-foreground shadow-lg outline-none">
            <Autocomplete.Empty>
              <p className="px-4 py-3 text-sm text-muted-foreground">{emptyText}</p>
            </Autocomplete.Empty>
            <Autocomplete.List className="max-h-[min(20rem,var(--available-height))] overflow-y-auto p-1 outline-none data-[empty]:p-0">
              {(city: string) => (
                <Autocomplete.Item
                  key={city}
                  value={city}
                  className={`flex min-h-11 cursor-default items-center gap-2 rounded-lg px-3 py-2 text-sm leading-snug outline-none select-none data-[highlighted]:bg-brand-light ${
                    city === value ? "font-semibold text-brand-text" : "text-foreground"
                  }`}
                >
                  <MapPin className="size-4 shrink-0 text-brand" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{city}</span>
                  {city === value && <Check className="size-4 shrink-0" aria-hidden="true" />}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
