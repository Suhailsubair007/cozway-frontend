import { useState } from "react";
import { Loader2 } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/ReuseComponets/User/auth/AuthLayout";
import AccountSection from "@/ReuseComponets/User/AccountSection";

const MIN_LENGTH = 6; // same rule as Reset password
const EMPTY = { current: "", next: "", confirm: "" };

const FIELDS = [
  { name: "current", label: "Current password", autoComplete: "current-password" },
  { name: "next", label: "New password", autoComplete: "new-password" },
  { name: "confirm", label: "Confirm new password", autoComplete: "new-password" },
];

const validate = ({ current, next, confirm }) => {
  if (!current) return "Enter your current password.";
  if (next.length < MIN_LENGTH) return `Use at least ${MIN_LENGTH} characters for the new password.`;
  if (next === current) return "Choose a new password that's different from the current one.";
  if (next !== confirm) return "The new passwords don't match.";
  return "";
};

export default function ChangePassword() {
  const [values, setValues] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validate(values);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      // The server changes the password of the logged-in account.
      await axiosInstance.post("/users/update_password", {
        currentPassword: values.current,
        newPassword: values.next,
      });
      setValues(EMPTY);
      notify.success("Password updated");
    } catch (err) {
      setError(err.response?.data?.message ?? "Couldn't update your password. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AccountSection
      title="Change password"
      description="You'll use the new password the next time you log in."
    >
      <form onSubmit={handleSubmit} noValidate className="max-w-md space-y-5">
        {FIELDS.map(({ name, label, autoComplete }) => (
          <div key={name} className="space-y-2">
            <Label htmlFor={`password-${name}`}>{label}</Label>
            <PasswordInput
              id={`password-${name}`}
              name={name}
              value={values[name]}
              onChange={handleChange}
              autoComplete={autoComplete}
              disabled={saving}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "password-error" : undefined}
            />
            {name === "next" && (
              <p className="text-xs text-muted-foreground">At least {MIN_LENGTH} characters.</p>
            )}
          </div>
        ))}

        {error && (
          <p id="password-error" role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" className="h-11 rounded-full px-6" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          {saving ? "Updating…" : "Update password"}
        </Button>
      </form>
    </AccountSection>
  );
}
