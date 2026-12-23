import { forwardRef, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { ArrowLeft, EyeIcon, EyeOffIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { BrandLogo } from "@/ReuseComponets/common/Brand";

const SIDE_IMAGE =
  "https://res.cloudinary.com/dupo7yv88/image/upload/v1732516475/21ce93c9945a1c7d9df9749b6a555d85373a616f_aix514.avif";

// Shared frame for login, signup and password pages: a photo panel on large
// screens and a centred form column.
// `above` sits over the title, e.g. a step indicator.
export default function AuthLayout({ title, subtitle, children, footer, above }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-neutral-900 lg:block">
        <img
          src={SIDE_IMAGE}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-top opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />
        <div className="relative flex h-full flex-col justify-between p-10 text-white xl:p-12">
          <Link to="/" aria-label="Cozway home" className="w-fit">
            <BrandLogo inverted />
          </Link>
          <div className="max-w-md">
            <p className="text-3xl font-semibold leading-tight tracking-tight">
              Men&apos;s shirts for every occasion.
            </p>
            <p className="mt-3 text-white/75">Free delivery on every order.</p>
          </div>
        </div>
      </aside>

      <main className="flex flex-col px-4 py-6 sm:px-6 lg:px-12">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="Cozway home" className="lg:invisible">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to store
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          {above && <div className="mb-8">{above}</div>}
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">{title}</h1>
          {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && (
            <p className="mt-8 text-center text-sm text-muted-foreground">{footer}</p>
          )}
        </div>
      </main>
    </div>
  );
}

export function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {children}
    </p>
  );
}

// Password field with a show/hide button.
export const PasswordInput = forwardRef(function PasswordInput({ className, ...props }, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        ref={ref}
        type={visible ? "text" : "password"}
        className={cn("h-11 pr-11", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {visible ? (
          <EyeOffIcon className="h-4 w-4" aria-hidden="true" />
        ) : (
          <EyeIcon className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
});

export function OrDivider({ children = "or" }) {
  return (
    <div className="relative my-6">
      <div className="absolute inset-0 flex items-center" aria-hidden="true">
        <span className="w-full border-t" />
      </div>
      <div className="relative flex justify-center">
        <span className="bg-white px-3 text-xs uppercase tracking-wide text-muted-foreground">
          {children}
        </span>
      </div>
    </div>
  );
}

// Google's button, sized to the form column.
export function GoogleButton({ text = "continue_with", onSuccess }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const measure = () => setWidth(Math.min(400, ref.current?.offsetWidth ?? 0));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div ref={ref} className="flex min-h-[44px] w-full justify-center">
      {width > 0 && (
        <GoogleLogin
          onSuccess={onSuccess}
          onError={() => {}}
          text={text}
          shape="pill"
          size="large"
          width={String(width)}
        />
      )}
    </div>
  );
}
