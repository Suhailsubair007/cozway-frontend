import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { notify } from "@/lib/notify";
import { Loader2 } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import AuthLayout, { FieldError, PasswordInput } from "@/ReuseComponets/User/auth/AuthLayout";

const validationSchema = Yup.object({
  newPassword: Yup.string()
    .required("Enter a new password")
    .min(6, "Use at least 6 characters"),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref("newPassword"), null], "Passwords don't match")
    .required("Confirm your new password"),
});

export default function ResetPassword() {
  const navigate = useNavigate();
  const email = useLocation().state?.email;

  // Only reachable after verifying the emailed code.
  useEffect(() => {
    if (!email) {
      notify.error("Please start the password reset again.");
      navigate("/forgotPassword", { replace: true });
    }
  }, [email, navigate]);

  const formik = useFormik({
    initialValues: { newPassword: "", confirmPassword: "" },
    validationSchema,
    onSubmit: async ({ newPassword }) => {
      try {
        await axiosInstance.post("/users/reset-password", { email, newPassword });
        notify.success("Password updated. Please log in.");
        navigate("/login");
      } catch (error) {
        console.error("Error resetting password:", error);
        notify.error(error.response?.data?.message ?? "Couldn't reset your password. Please try again.");
        // The 10-minute window after verifying the code has passed.
        if (error.response?.status === 401) navigate("/forgotPassword", { replace: true });
      }
    },
  });

  // Without an email the effect above sends the customer back; render nothing
  // meanwhile so the form doesn't flash up first.
  if (!email) return null;

  const errorFor = (name) => (formik.touched[name] && formik.errors[name]) || null;
  const fieldProps = (name) => ({
    id: name,
    name,
    value: formik.values[name],
    onChange: formik.handleChange,
    onBlur: formik.handleBlur,
    autoComplete: "new-password",
    "aria-invalid": Boolean(errorFor(name)),
    "aria-describedby": errorFor(name) ? `${name}-error` : undefined,
  });

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle={email ? <>For <span className="font-medium text-foreground">{email}</span></> : null}
      footer={
        <Link to="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
          Back to log in
        </Link>
      }
    >
      <form onSubmit={formik.handleSubmit} noValidate className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="newPassword">New password</Label>
          <PasswordInput {...fieldProps("newPassword")} />
          <FieldError id="newPassword-error">{errorFor("newPassword")}</FieldError>
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <PasswordInput {...fieldProps("confirmPassword")} />
          <FieldError id="confirmPassword-error">{errorFor("confirmPassword")}</FieldError>
        </div>
        <Button type="submit" disabled={formik.isSubmitting} className="h-11 w-full rounded-full">
          {formik.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          {formik.isSubmitting ? "Saving…" : "Reset password"}
        </Button>
      </form>
    </AuthLayout>
  );
}
