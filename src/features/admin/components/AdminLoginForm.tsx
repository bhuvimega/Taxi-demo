"use client";

import { CarFront } from "lucide-react";
import { useAdminLoginForm } from "../hooks/use-admin-forms";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { PasswordInput, TextInput } from "@/components/form";
import { Icon } from "@/components/icons";

export function AdminLoginForm() {
  const { control, busy, canSubmit, error, submit } = useAdminLoginForm();

  return (
    <form
      onSubmit={submit}
      noValidate
      className="panel m-auto w-full max-w-sm space-y-5 p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-brand text-on-brand">
          <Icon icon={CarFront} size={26} strokeWidth={2.2} />
        </span>
        <div>
          <h1 className="text-xl font-semibold">Admin login</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to manage bookings, pricing and cities.
          </p>
        </div>
      </div>
      <TextInput
        control={control}
        name="identifier"
        label="Email or mobile"
        autoComplete="username"
      />
      <PasswordInput
        control={control}
        name="password"
        label="Password"
        autoComplete="current-password"
      />
      <FormError>{error}</FormError>
      <Button
        type="submit"
        size="cta"
        loading={busy}
        loadingText="Signing in..."
        disabled={!canSubmit}
      >
        Sign in
      </Button>
    </form>
  );
}
