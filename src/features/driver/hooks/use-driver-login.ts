"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { OTP_CONFIG } from "@/config/auth";
import { toApiMobile } from "@/features/auth/api/auth.service";
import { useResendTimer, useSendOtp } from "@/features/auth/hooks/use-otp-login";
import { codeSchema, mobileSchema, type CodeValues, type MobileValues } from "@/features/auth/schemas/login.schema";
import { isApiError } from "@/shared/api/api-error";
import { driverMutations } from "../api/driver.queries";

/** The driver OTP login: step 1 sends a code to the number, step 2 verifies it and checks it is a driver. */
export function useDriverLogin() {
  const [stage, setStage] = useState<"number" | "code">("number");
  const [mobile, setMobile] = useState("");
  const [serverError, setServerError] = useState("");

  const timer = useResendTimer();
  const send = useSendOtp();
  const verify = useMutation(driverMutations.verifyOtp());

  const numberForm = useForm<MobileValues>({ resolver: zodResolver(mobileSchema), defaultValues: { mobile: "" } });
  const codeForm = useForm<CodeValues>({ resolver: zodResolver(codeSchema), defaultValues: { code: "" } });

  async function sendCode(number: string) {
    setServerError("");
    try {
      await send.mutateAsync(number);
      setMobile(number);
      setStage("code");
      codeForm.reset({ code: "" });
      timer.start(OTP_CONFIG.resendSeconds);
    } catch (e) {
      if (isApiError(e) && e.status === 429) timer.start(e.retryAfter || OTP_CONFIG.resendSeconds);
      setServerError(
        isApiError(e)
          ? e.status === 429 && e.retryAfter
            ? `Too many requests. Try again in ${e.retryAfter} seconds.`
            : e.message
          : "We could not send the code. Please try again.",
      );
    }
  }

  async function verifyCode(values: CodeValues) {
    setServerError("");
    try {
      await verify.mutateAsync({ mobile: toApiMobile(mobile), code: values.code });
    } catch (e) {
      setServerError(
        isApiError(e) && e.status === 401
          ? "That code is wrong or has expired. Request a new one."
          : isApiError(e)
            ? e.message
            : "Could not verify the code.",
      );
    }
  }

  const changeNumber = () => {
    setStage("number");
    setServerError("");
    timer.stop();
  };

  const clearServerError = () => setServerError("");

  return {
    stage,
    mobile,
    secondsLeft: timer.secondsLeft,
    sending: send.isPending,
    verifying: verify.isPending,
    numberControl: numberForm.control,
    codeControl: codeForm.control,
    serverError,
    clearServerError,
    submitNumber: numberForm.handleSubmit((v) => sendCode(v.mobile)),
    submitCode: (e: React.BaseSyntheticEvent) => codeForm.handleSubmit(verifyCode)(e),
    resend: () => void sendCode(mobile),
    changeNumber,
  };
}
