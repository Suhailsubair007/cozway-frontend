/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const OTP_LENGTH = 5;
const RESEND_SECONDS = 120;

const formatTime = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// The code boxes, Verify button and resend timer. Used inline (signup's last
// step) and inside the dialog below (forgot password). Mount it fresh for
// each new code: its boxes and timer start over when it mounts.
// The resend countdown is worked out from a deadline, so it stays right in a
// background tab (where browsers slow timers down). One interval runs while
// it counts and stops at zero.
const resendDeadline = () => Date.now() + RESEND_SECONDS * 1000;

export function OtpForm({ onVerify, resendOtp, loading = false, submitLabel = "Verify" }) {
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [resendAt, setResendAt] = useState(resendDeadline);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState("");
  const inputs = useRef([]);

  const timer = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const counting = timer > 0;
  useEffect(() => {
    if (!counting) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [counting, resendAt]);

  const focus = (index) => inputs.current[index]?.focus();

  const setDigit = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);
    setError("");
    if (digit && index < OTP_LENGTH - 1) focus(index + 1);
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) focus(index - 1);
    if (e.key === "ArrowLeft" && index > 0) focus(index - 1);
    if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) focus(index + 1);
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    setDigits(Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] ?? ""));
    setError("");
    focus(Math.min(pasted.length, OTP_LENGTH - 1));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const code = digits.join("");
    if (code.length !== OTP_LENGTH) {
      setError(`Enter all ${OTP_LENGTH} digits of the code.`);
      return;
    }
    onVerify(code);
  };

  const handleResend = () => {
    setResendAt(resendDeadline());
    setNow(Date.now());
    setDigits(Array(OTP_LENGTH).fill(""));
    setError("");
    resendOtp();
    focus(0);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex justify-center gap-2 sm:gap-3" onPaste={handlePaste}>
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => (inputs.current[index] = el)}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            autoFocus={index === 0}
            maxLength={1}
            value={digit}
            aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
            aria-invalid={Boolean(error)}
            onChange={(e) => setDigit(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onFocus={(e) => e.target.select()}
            className="h-14 w-12 rounded-lg border border-input bg-background text-center text-xl font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-14"
          />
        ))}
      </div>

      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" disabled={loading} className="h-11 w-full rounded-full">
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        {submitLabel}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {timer > 0 ? (
          <>Didn&apos;t get it? You can resend in {formatTime(timer)}</>
        ) : (
          <>
            Didn&apos;t get it?{" "}
            <button
              type="button"
              onClick={handleResend}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Resend code
            </button>
          </>
        )}
      </p>
    </form>
  );
}

export function OTPVerification({ isOpen, onClose, onVerify, email, resendOtp, loading = false }) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader className="text-center sm:text-center">
          <DialogTitle className="text-xl">Check your email</DialogTitle>
          <DialogDescription>
            Enter the {OTP_LENGTH}-digit code we sent to{" "}
            <span className="font-medium text-foreground">{email}</span>
          </DialogDescription>
        </DialogHeader>
        {isOpen && (
          <div className="mt-2">
            <OtpForm onVerify={onVerify} resendOtp={resendOtp} loading={loading} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
