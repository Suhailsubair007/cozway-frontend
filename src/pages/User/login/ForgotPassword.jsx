import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { notify } from "@/lib/notify";
import { Loader2 } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthLayout, { FieldError } from "@/ReuseComponets/User/auth/AuthLayout";
import { OTPVerification } from "./OTPVerification";

const validationSchema = Yup.object({
  email: Yup.string().trim().email("Enter a valid email address").required("Enter your email"),
});

export default function ForgotPassword() {
  const [isOTPDialogOpen, setIsOTPDialogOpen] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const navigate = useNavigate();

  const sendCode = (email) => axiosInstance.post("/users/reset", { email });

  const formik = useFormik({
    initialValues: { email: "" },
    validationSchema,
    onSubmit: async ({ email }) => {
      try {
        await sendCode(email.trim());
        setIsOTPDialogOpen(true);
        notify.success("We've sent a code to your email.");
      } catch (error) {
        console.error("Error sending OTP:", error);
        formik.setFieldError(
          "email",
          error.response?.data?.message ?? "Couldn't send the code. Please try again."
        );
      }
    },
  });

  const handleOTPVerify = async (otp) => {
    const email = formik.values.email.trim();
    setVerifying(true);
    try {
      await axiosInstance.post("/users/verify", { email, otp });
      setIsOTPDialogOpen(false);
      navigate("/reset-password", { state: { email } });
      notify.success("Code verified. Choose a new password.");
    } catch (error) {
      console.error("Error verifying OTP:", error);
      notify.error(error.response?.data?.message ?? "That code didn't work. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  const resendOtp = async () => {
    try {
      await sendCode(formik.values.email.trim());
      notify.success("We've sent a new code.");
    } catch (error) {
      console.error("Error resending OTP:", error);
      notify.error("Couldn't resend the code. Please try again.");
    }
  };

  const error = formik.touched.email && formik.errors.email;

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter the email you signed up with and we'll send you a code to reset it."
      footer={
        <Link to="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
          Back to log in
        </Link>
      }
    >
      <form onSubmit={formik.handleSubmit} noValidate className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="h-11"
            value={formik.values.email}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "email-error" : undefined}
          />
          <FieldError id="email-error">{error}</FieldError>
        </div>
        <Button type="submit" disabled={formik.isSubmitting} className="h-11 w-full rounded-full">
          {formik.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          {formik.isSubmitting ? "Sending code…" : "Send code"}
        </Button>
      </form>

      <OTPVerification
        isOpen={isOTPDialogOpen}
        onClose={() => setIsOTPDialogOpen(false)}
        onVerify={handleOTPVerify}
        email={formik.values.email}
        resendOtp={resendOtp}
        loading={verifying}
      />
    </AuthLayout>
  );
}
