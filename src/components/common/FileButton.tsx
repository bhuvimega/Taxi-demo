"use client";

import { useState } from "react";
import { Button, type ButtonVariant } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { errorMessage } from "@/shared/api/api-error";

type Props = {
  label: string;
  /** Opens or saves the file (see shared/utils/open-file.ts). */
  run: () => Promise<unknown>;
  variant?: ButtonVariant;
  className?: string;
};

/** A button that fetches a file, with its own busy state and error message. */
export function FileButton({ label, run, variant, className }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Button
        size="none"
        variant={variant}
        className={className}
        loading={busy}
        loadingText="Opening..."
        onClick={() => {
          setBusy(true);
          setError("");
          run()
            .catch((e: unknown) => setError(errorMessage(e)))
            .finally(() => setBusy(false));
        }}
      >
        {label}
      </Button>
      <FormError>{error}</FormError>
    </div>
  );
}
