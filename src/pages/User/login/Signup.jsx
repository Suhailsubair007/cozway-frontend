import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useFormik } from "formik";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { notify } from "@/lib/notify";
import { ArrowLeft, Loader2 } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import { setUserDetails } from "../../../redux/UserSlice";
import { SignupValidation } from "../../../utils/Validations";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthLayout, {
  FieldError,
  GoogleButton,
  OrDivider,
  PasswordInput,
} from "@/ReuseComponets/User/auth/AuthLayout";
import { OtpForm } from "./OTPVerification";

const linkClass = "font-medium text-foreground underline-offset-4 hover:underline";

// One short screen per step. `fields` are validated before moving on.
const STEPS = [
  {
    label: "Email",
    title: "Create your account",
    subtitle: "Start with your email, or sign up with Google.",
    fields: ["email"],
  },
  {
    label: "Your details",
    title: "Tell us about you",
    subtitle: "Your name and mobile number.",
    fields: ["name", "phone"],
  },
  {
    label: "Password",
    title: "Create a password",
    subtitle: "You'll use it with your email to log in.",
    fields: ["password", "confirmPassword"],
  },
  { label: "Verify email", title: "Verify your email", fields: [] },
];
const PASSWORD_STEP = 2;
const VERIFY_STEP = 3;

function StepIndicator({ step }) {
  return (
    <div>
      <div className="flex gap-1.5" aria-hidden="true">
        {STEPS.map((s, i) => (
          <span
            key={s.label}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-300",
              i <= step ? "bg-foreground" : "bg-muted"
            )}
          />
        ))}
      </div>
      <p className="mt-3 text-xs font-medium text-muted-foreground">
        Step {step + 1} of {STEPS.length} · {STEPS[step].label}
      </p>
    </div>
  );
}

export default function SignUp() {
  const [step, setStep] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [emailTaken, setEmailTaken] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const reduceMotion = useReducedMotion();

  const formik = useFormik({
    initialValues: { name: "", email: "", phone: "", password: "", confirmPassword: "" },
    validationSchema: SignupValidation,
    onSubmit: () => {},
  });
  const { values } = formik;
  const accountData = () => ({
    name: values.name,
    email: values.email.trim(),
    phone: values.phone,
    password: values.password,
  });

  // Send the email code; an email that's already registered goes back to step 1.
  const sendCode = async () => {
    setSending(true);
    try {
      await axiosInstance.post("/users/send-otp", accountData());
      setStep(VERIFY_STEP);
      notify.success("We've sent a code to your email.");
    } catch (error) {
      if (error.response?.status === 409) {
        setEmailTaken(true);
        setStep(0);
      } else {
        console.error("Error sending OTP:", error);
        notify.error(error.response?.data?.message ?? "Couldn't send the code. Please try again.");
      }
    } finally {
      setSending(false);
    }
  };

  const handleContinue = async (e) => {
    e.preventDefault();
    const { fields } = STEPS[step];
    const errors = await formik.validateForm();
    formik.setTouched(
      { ...formik.touched, ...Object.fromEntries(fields.map((f) => [f, true])) },
      false
    );
    if (fields.some((f) => errors[f]) || (step === 0 && emailTaken)) return;
    if (step === PASSWORD_STEP) await sendCode();
    else setStep(step + 1);
  };

  const handleVerify = async (otp) => {
    setVerifying(true);
    try {
      const response = await axiosInstance.post(
        "/users/signup",
        { ...accountData(), otp },
        { withCredentials: true }
      );
      if (response.status === 201) {
        dispatch(setUserDetails(response.data.user));
        notify.success("Welcome to Cozway!");
        navigate("/");
      }
    } catch (error) {
      console.error("Error verifying OTP:", error);
      notify.error(error.response?.data?.message ?? "That code didn't work. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  const resendCode = async () => {
    try {
      await axiosInstance.post("/users/send-otp", accountData());
      notify.success("We've sent a new code.");
    } catch (error) {
      console.error("Error resending OTP:", error);
      notify.error(error.response?.data?.message ?? "Couldn't resend the code. Please try again.");
    }
  };

  const handleGoogleSignup = async (credentialResponse) => {
    try {
      const response = await axiosInstance.post(
        "/users/auth/google-signup",
        { credential: credentialResponse.credential },
        { headers: { "Content-Type": "application/json" } }
      );
      dispatch(setUserDetails(response.data.user));
      notify.success("Welcome to Cozway!");
      navigate("/");
    } catch (error) {
      console.error("Error signing up with Google:", error);
      notify.error(error.response?.data?.message ?? "Google sign-up failed. Please try again.");
    }
  };

  const errorFor = (name) => (formik.touched[name] && formik.errors[name]) || null;
  const fieldProps = (name) => ({
    id: name,
    name,
    value: values[name],
    onChange: formik.handleChange,
    onBlur: formik.handleBlur,
    "aria-invalid": Boolean(errorFor(name)),
    "aria-describedby": errorFor(name) ? `${name}-error` : undefined,
  });

  const current = STEPS[step];
  const subtitle =
    step === VERIFY_STEP ? (
      <>
        Enter the 5-digit code we sent to{" "}
        <span className="font-medium text-foreground">{values.email.trim()}</span>.
      </>
    ) : (
      current.subtitle
    );

  const navButtons = (label) => (
    <div className="flex gap-3 pt-2">
      {step > 0 && (
        <Button
          type="button"
          variant="outline"
          onClick={() => setStep(step - 1)}
          disabled={sending}
          className="h-11 rounded-full px-5"
        >
          <ArrowLeft className="mr-1 h-4 w-4" aria-hidden="true" />
          Back
        </Button>
      )}
      <Button type="submit" disabled={sending} className="h-11 flex-1 rounded-full">
        {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        {sending ? "Sending code…" : label}
      </Button>
    </div>
  );

  return (
    <AuthLayout
      above={<StepIndicator step={step} />}
      title={current.title}
      subtitle={subtitle}
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className={linkClass}>
            Log in
          </Link>
        </>
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0, x: reduceMotion ? 0 : 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: reduceMotion ? 0 : -16 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {step === 0 && (
            <>
              <GoogleButton text="signup_with" onSuccess={handleGoogleSignup} />
              <OrDivider>or continue with email</OrDivider>
              <form onSubmit={handleContinue} noValidate className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    {...fieldProps("email")}
                    onChange={(e) => {
                      setEmailTaken(false);
                      formik.handleChange(e);
                    }}
                    aria-invalid={Boolean(errorFor("email")) || emailTaken}
                    type="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="you@example.com"
                    className="h-11"
                  />
                  <FieldError id="email-error">
                    {emailTaken ? (
                      <>
                        An account with this email already exists.{" "}
                        <Link to="/login" className="font-medium underline underline-offset-4">
                          Log in instead
                        </Link>
                      </>
                    ) : (
                      errorFor("email")
                    )}
                  </FieldError>
                </div>
                {navButtons("Continue")}
              </form>
            </>
          )}

          {step === 1 && (
            <form onSubmit={handleContinue} noValidate className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input {...fieldProps("name")} autoComplete="name" autoFocus className="h-11" />
                <FieldError id="name-error">{errorFor("name")}</FieldError>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Mobile number</Label>
                <Input
                  {...fieldProps("phone")}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  className="h-11"
                  onChange={(e) => formik.setFieldValue("phone", e.target.value.replace(/\D/g, ""))}
                />
                <FieldError id="phone-error">{errorFor("phone")}</FieldError>
              </div>
              {navButtons("Continue")}
            </form>
          )}

          {step === PASSWORD_STEP && (
            <form onSubmit={handleContinue} noValidate className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <PasswordInput {...fieldProps("password")} autoComplete="new-password" autoFocus />
                {errorFor("password") ? (
                  <FieldError id="password-error">{errorFor("password")}</FieldError>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    At least 8 characters, with upper and lower case letters, a number and a
                    symbol (@$!%*?&).
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <PasswordInput {...fieldProps("confirmPassword")} autoComplete="new-password" />
                <FieldError id="confirmPassword-error">{errorFor("confirmPassword")}</FieldError>
              </div>
              {navButtons("Create account")}
            </form>
          )}

          {step === VERIFY_STEP && (
            <div className="space-y-4">
              <OtpForm
                onVerify={handleVerify}
                resendOtp={resendCode}
                loading={verifying}
                submitLabel="Verify and finish"
              />
              <p className="text-center text-sm text-muted-foreground">
                Wrong email?{" "}
                <button type="button" onClick={() => setStep(0)} className={linkClass}>
                  Change it
                </button>
              </p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </AuthLayout>
  );
}
