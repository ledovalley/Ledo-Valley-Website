"use client";

/*
 * Step 2 of "Forgot password": the code from the email, then a new password.
 * Used by the login pop-up and the /auth/login page.
 *
 * Each part is labelled (1. code, 2. new password), the new-password box
 * starts empty (it used to show the password typed on the login screen, or
 * one the browser filled in), the code can be sent again, and after a
 * successful reset the customer is logged in straight away.
 */
import { useEffect, useRef, useState } from "react";
import { AxiosError } from "axios";
import { Eye, EyeOff, Lock } from "lucide-react";
import api from "@/lib/api";

const CODE_LENGTH = 6;
const MIN_PASSWORD = 8;
const RESEND_AFTER_S = 30;

export default function ResetPasswordForm({
  email,
  idPrefix,
  onLoggedIn,
  onBack,
}: {
  email: string;
  idPrefix: string; // unique id prefix for the code boxes
  onLoggedIn: (token: string, customer: unknown) => void;
  onBack: () => void;
}) {
  const [code, setCode] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [newPassword, setNewPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendIn, setResendIn] = useState(RESEND_AFTER_S);
  const [resending, setResending] = useState(false);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    boxes.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const setDigit = (value: string, i: number) => {
    const digits = value.replace(/\D/g, "");
    if (digits.length > 1) return fill(digits); // pasted / auto-filled code
    const next = [...code];
    next[i] = digits;
    setCode(next);
    if (digits && i < CODE_LENGTH - 1) boxes.current[i + 1]?.focus();
  };
  const fill = (digits: string) => {
    const next = digits.slice(0, CODE_LENGTH).split("");
    while (next.length < CODE_LENGTH) next.push("");
    setCode(next);
    boxes.current[Math.min(digits.length, CODE_LENGTH) - 1]?.focus();
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, i: number) => {
    if (e.key === "Backspace" && !code[i] && i > 0) boxes.current[i - 1]?.focus();
  };

  const codeComplete = code.every((d) => d !== "");
  const passwordOk = newPassword.length >= MIN_PASSWORD;

  const resend = async () => {
    try {
      setResending(true);
      setError("");
      await api.post("/auth/customer/forgot-password", { email });
      setCode(Array(CODE_LENGTH).fill(""));
      setResendIn(RESEND_AFTER_S);
      boxes.current[0]?.focus();
    } catch (err) {
      setError((err as AxiosError<{ message?: string }>).response?.data?.message || "Couldn't send a new code. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeComplete) return setError("Please enter the 6-digit code from the email.");
    if (!passwordOk) return setError(`Your new password needs at least ${MIN_PASSWORD} characters.`);
    try {
      setLoading(true);
      setError("");
      await api.post("/auth/customer/reset-password", { email, otp: code.join(""), newPassword });
      // Log straight in with the new password.
      const res = await api.post("/auth/customer/login", { email, password: newPassword });
      onLoggedIn(res.data.token, res.data.customer);
    } catch (err) {
      setError((err as AxiosError<{ message?: string }>).response?.data?.message || "Couldn't reset the password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5" autoComplete="off">
      {/* 1. CODE */}
      <fieldset>
        <legend className="mb-1 text-sm font-medium text-text-primary">1. Enter the 6-digit code</legend>
        <p className="mb-3 text-xs text-text-secondary">We emailed it to {email}. Check your spam folder if you can&apos;t see it.</p>
        <div className="flex justify-center gap-2">
          {code.map((digit, i) => (
            <input
              key={i}
              id={`${idPrefix}-code-${i}`}
              ref={(el) => {
                boxes.current[i] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={i === 0 ? CODE_LENGTH : 1}
              aria-label={`Code digit ${i + 1}`}
              value={digit}
              onChange={(e) => setDigit(e.target.value, i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              onPaste={(e) => {
                e.preventDefault();
                fill(e.clipboardData.getData("text").replace(/\D/g, ""));
              }}
              className="h-11 w-10 rounded-lg border text-center text-lg font-medium focus:outline-none focus:ring-2 focus:ring-(--color-brand-primary)/30"
            />
          ))}
        </div>
        <p className="mt-2 text-center text-xs text-text-secondary">
          {resendIn > 0 ? (
            `Didn't get it? You can ask for a new code in ${resendIn}s.`
          ) : (
            <button type="button" onClick={resend} disabled={resending} className="cursor-pointer py-1 text-(--color-brand-primary) hover:underline disabled:opacity-50">
              {resending ? "Sending…" : "Didn't get it? Send a new code"}
            </button>
          )}
        </p>
      </fieldset>

      {/* 2. NEW PASSWORD */}
      <div>
        <label htmlFor={`${idPrefix}-new-password`} className="mb-1 block text-sm font-medium text-text-primary">
          2. Choose a new password
        </label>
        <div className="relative">
          <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            id={`${idPrefix}-new-password`}
            name="new-password"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            placeholder={`At least ${MIN_PASSWORD} characters`}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-full border py-3 pl-11 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-(--color-brand-primary)/30"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1.5 text-text-secondary hover:bg-black/5"
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {newPassword && !passwordOk && (
          <p className="ml-4 mt-1 text-xs text-text-secondary">{MIN_PASSWORD - newPassword.length} more character{MIN_PASSWORD - newPassword.length === 1 ? "" : "s"} needed</p>
        )}
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-center text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading || !codeComplete || !passwordOk}
        className="w-full cursor-pointer rounded-full bg-(--color-brand-primary) py-3 text-sm font-medium text-(--color-text-on-dark) transition hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Saving…" : "Save new password and log in"}
      </button>
      <p className="text-center text-xs">
        <button type="button" onClick={onBack} className="cursor-pointer text-(--color-brand-primary) hover:underline">
          Back to Login
        </button>
      </p>
    </form>
  );
}
