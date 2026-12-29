"use client";

import { useState } from "react";
import { AdminModal } from "@/features/admin/components/AdminModal";
import { EntityForm } from "@/features/admin/components/EntityForm";
import { useAdminSave } from "../hooks/use-admin";
import { Button } from "@/components/common/Button";
import type { FieldSpec } from "@/features/admin/schemas/form";

// Filled buttons only; the colours match the Cancel buttons used elsewhere.
const LOOKS = {
  go: "bg-brand-dark text-white hover:bg-brand-hover",
  neutral: "bg-muted text-foreground hover:bg-muted/70",
  stop: "bg-destructive text-background hover:bg-destructive/90",
};

export type RecordAction = { key: string; label: string; tone: keyof typeof LOOKS; spec: FieldSpec[] };

type Props = {
  actions: RecordAction[];
  path: string; // the record, e.g. "admin/drivers/123"; an action is POSTed to path/<key>
  name: string; // shown in the dialog title
};

/** The status buttons of one record (approve, suspend ...), each asking for its fields first. */
export function RecordActions({ actions, path, name }: Props) {
  const save = useAdminSave();
  const [action, setAction] = useState<RecordAction | null>(null);

  return (
    <div className="panel p-4 sm:p-6">
      <h2 className="mb-1 font-semibold">Actions</h2>
      <p className="mb-4 text-sm text-muted-foreground">The API decides which moves are allowed and will explain if one is refused.</p>
      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        {actions.map((a) => (
          <Button key={a.key} variant="light" size="none" className={`h-11 rounded-xl px-5 ${LOOKS[a.tone]}`} onClick={() => setAction(a)}>
            {a.label}
          </Button>
        ))}
      </div>

      {action && (
        <AdminModal title={`${action.label}: ${name}`} onClose={() => setAction(null)}>
          <EntityForm
            key={action.key}
            spec={action.spec}
            submitLabel={action.label}
            onSubmit={(payload) => save.mutateAsync({ method: "POST", path: `${path}/${action.key}`, body: payload })}
            onDone={() => setAction(null)}
            onCancel={() => setAction(null)}
          />
        </AdminModal>
      )}
    </div>
  );
}
