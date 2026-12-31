"use client";

import { Smartphone } from "lucide-react";
import { Button } from "@/components/common/Button";
import { TextInput, digitsOnly } from "@/components/form";
import { IconTile } from "@/components/icons";
import { DEFAULT_COUNTRY_CODE, OTP_CONFIG } from "@/config/auth";
import { useDriverLogin } from "../hooks/use-driver-login";
import DriverHeader from "./DriverHeader";

export default function DriverLogin() {
  const f = useDriverLogin();
  const { stage, mobile } = f;

  return (
    <>
      <DriverHeader title="Driver" />
      <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-card px-4 pt-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <IconTile icon={Smartphone} size="lg" className="mx-auto" />
        <h1 className="mt-5 text-center text-2xl font-extrabold tracking-tight">Driver sign in</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          {stage === "code" ? `Enter the ${OTP_CONFIG.length}-digit code sent to ${DEFAULT_COUNTRY_CODE} ${mobile}.` : "Enter your mobile number to get a one-time code."}
        </p>

        {stage === "number" ? (
          <form onSubmit={f.submitNumber} noValidate className="mt-6 space-y-4">
            <TextInput
              control={f.numberControl}
              name="mobile"
              label="Mobile number"
              type="tel"
              inputClassName="max-md:h-14 max-md:text-base"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={10}
              placeholder="9876543210"
              sanitize={digitsOnly}
              error={f.serverError}
              onValueChange={f.clearServerError}
            />
            <Button type="submit" size="cta" disabled={f.sending}>
              {f.sending ? "Sending..." : "Send code"}
            </Button>
          </form>
        ) : (
          <form onSubmit={f.submitCode} noValidate className="mt-6 space-y-4">
            <TextInput
              control={f.codeControl}
              name="code"
              label="One-time code"
              inputClassName="max-md:h-14 max-md:text-base"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={OTP_CONFIG.length}
              placeholder="123456"
              sanitize={digitsOnly}
              error={f.serverError}
              onValueChange={f.clearServerError}
            />
            <Button type="submit" size="cta" disabled={f.verifying}>
              {f.verifying ? "Checking..." : "Verify & continue"}
            </Button>

            {f.secondsLeft > 0 ? (
              <p className="text-center text-sm text-muted-foreground">Resend code in {f.secondsLeft}s</p>
            ) : (
              <Button size="none" className="h-11 w-full rounded-xl px-5" onClick={f.resend} disabled={f.sending}>
                Resend code
              </Button>
            )}
            <Button size="none" className="h-11 w-full rounded-xl bg-muted px-5 text-foreground hover:bg-muted/70" onClick={f.changeNumber}>
              Change number
            </Button>
          </form>
        )}
      </section>
    </>
  );
}
