"use client";

import { useState } from "react";
import { Button } from "@/components/common/Button";

type Props = {
  message: string;
  /** Rejects when the screen could not be brought up to date. */
  refresh: () => Promise<unknown>;
  onRefreshed: () => void;
  label?: string;
};

/** Shown after a change that may or may not have been made: nothing more is offered until a refresh succeeds. */
export function RefreshNotice({ message, refresh, onRefreshed, label = "Refresh" }: Props) {
  const [failed, setFailed] = useState(false);

  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between">
      <p>
        {message}
        {failed && " It could not be refreshed. Please try again."}
      </p>
      <Button
        size="none"
        className="h-11 shrink-0 rounded-lg px-4"
        onClick={() => {
          setFailed(false);
          refresh().then(onRefreshed, () => setFailed(true));
        }}
      >
        {label}
      </Button>
    </div>
  );
}
