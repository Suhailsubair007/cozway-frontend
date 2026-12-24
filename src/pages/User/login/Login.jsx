import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { notify } from "@/lib/notify";
import { Loader2 } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import { setUserDetails } from "../../../redux/UserSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthLayout, {
  FieldError,
  GoogleButton,
  OrDivider,
  PasswordInput,
} from "@/ReuseComponets/User/auth/AuthLayout";

const linkClass = "font-medium text-foreground underline-offset-4 hover:underline";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  // The page UserPrivate sent the customer here from, if any.
  const from = useLocation().state?.from ?? "/";

  const handleGoogleLogin = async (credentialResponse) => {
    try {
      const response = await axiosInstance.post(
        "/users/auth/google-login",
        { credential: credentialResponse.credential },
        { headers: { "Content-Type": "application/json" } }
      );
      dispatch(setUserDetails(response.data.user));
      notify.success("Welcome back!");
      navigate(from, { replace: true });
    } catch (err) {
      notify.error(
        err.response?.data?.message ?? "Google sign-in failed. Please try again."
      );
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const response = await axiosInstance.post(
        "/users/login",
        { email: email.trim(), password },
        { withCredentials: true }
      );
      if (response.status === 200) {
        dispatch(setUserDetails(response.data.user));
        navigate(from, { replace: true });
        notify.success(response.data.message || "Welcome back!");
      }
    } catch (err) {
      const status = err.response?.status;
      const message = err.response?.data?.message;
      if (status === 401) setError(message || "Incorrect email or password.");
      else if (status === 403) setError(message || "Your account is blocked. Please contact support.");
      else if (status === 400) setError(message || "Enter your email and password.");
      else setError(message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to see your cart, wishlist and orders."
      footer={
        <>
          New to Cozway?{" "}
          <Link to="/signup" className={linkClass}>
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} noValidate className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-11"
            aria-describedby={error ? "login-error" : undefined}
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgotPassword" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby={error ? "login-error" : undefined}
          />
        </div>

        {error && (
          <div role="alert" className="rounded-md bg-destructive/10 px-3 py-2">
            <FieldError id="login-error">{error}</FieldError>
          </div>
        )}

        <Button type="submit" disabled={loading} className="h-11 w-full rounded-full">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          Log in
        </Button>
      </form>

      <OrDivider />
      <GoogleButton text="signin_with" onSuccess={handleGoogleLogin} />
    </AuthLayout>
  );
}
