import { useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Package,
  TicketPercent,
  Wallet,
} from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const TOPICS = [
  "Order or delivery",
  "Return or refund",
  "Payment",
  "Product or sizing",
  "Account",
  "Something else",
];

const MESSAGE_MAX = 2000;

const HELP_LINKS = [
  {
    to: "/profile/orders",
    icon: Package,
    title: "Orders and returns",
    text: "Track an order or request a return from My orders.",
  },
  {
    to: "/profile/wallet",
    icon: Wallet,
    title: "Wallet",
    text: "See your wallet balance and transaction history.",
  },
  {
    to: "/profile/coupons",
    icon: TicketPercent,
    title: "Coupons",
    text: "Find the coupons you can use at checkout.",
  },
];

const schema = Yup.object({
  name: Yup.string().trim().required("Please enter your name").max(80, "Use 80 characters or fewer"),
  email: Yup.string().trim().email("Enter a valid email address").required("Please enter your email"),
  subject: Yup.string().required("Choose a topic"),
  message: Yup.string()
    .trim()
    .min(10, "Tell us a little more (at least 10 characters)")
    .max(MESSAGE_MAX, `Use ${MESSAGE_MAX} characters or fewer`)
    .required("Please write a message"),
});

function FieldError({ formik, name }) {
  if (!formik.touched[name] || !formik.errors[name]) return null;
  return (
    <p id={`${name}-error`} className="text-sm text-destructive">
      {formik.errors[name]}
    </p>
  );
}

export default function ContactUs() {
  const user = useSelector((state) => state.user.userInfo);
  const [sentTo, setSentTo] = useState(null);
  const [serverError, setServerError] = useState("");

  const formik = useFormik({
    initialValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      subject: "",
      message: "",
    },
    validationSchema: schema,
    onSubmit: async (values, { resetForm }) => {
      setServerError("");
      try {
        await axiosInstance.post("/users/contact", values);
        setSentTo(values.email.trim());
        resetForm({ values: { ...values, subject: "", message: "" } });
      } catch (error) {
        setServerError(
          error.response?.data?.message ??
            "We couldn't send your message. Please try again later."
        );
      }
    },
  });

  const invalid = (name) => Boolean(formik.touched[name] && formik.errors[name]);
  const fieldProps = (name) => ({
    id: name,
    name,
    value: formik.values[name],
    onChange: formik.handleChange,
    onBlur: formik.handleBlur,
    "aria-invalid": invalid(name),
    "aria-describedby": invalid(name) ? `${name}-error` : undefined,
  });

  return (
    <div className="container mx-auto px-4 pb-16 pt-8 sm:px-6 sm:pb-20 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-8 sm:mb-10">
        <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link to="/" className="rounded-sm transition-colors hover:text-foreground">
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li aria-current="page" className="font-medium text-foreground">
            Contact us
          </li>
        </ol>
      </nav>

      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Help and support
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Contact us
        </h1>
        <p className="mt-4 text-base text-muted-foreground sm:text-lg">
          Questions about an order, sizing or anything else? Send us a message and
          we&apos;ll reply by email.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:mt-12 lg:grid-cols-5 lg:gap-12">
        {/* Quick help */}
        <aside className="lg:col-span-2">
          <h2 className="text-sm font-semibold text-foreground">Find answers faster</h2>
          <ul className="mt-4 space-y-3">
            {HELP_LINKS.map(({ to, icon: Icon, title, text }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="group flex items-start gap-4 rounded-2xl border bg-white p-5 transition-colors hover:border-foreground/20 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-foreground">{title}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{text}</span>
                  </span>
                  <ArrowRight
                    className="mt-2.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        {/* Message form */}
        <section
          aria-labelledby="contact-form-heading"
          className="rounded-2xl border bg-white p-6 sm:p-8 lg:col-span-3"
        >
          {sentTo ? (
            <div className="flex flex-col items-center py-10 text-center" role="status">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-success">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </span>
              <h2 id="contact-form-heading" className="mt-5 text-xl font-semibold">
                Message sent
              </h2>
              <p className="mt-2 max-w-sm text-muted-foreground">
                Thanks for getting in touch. We&apos;ll reply to{" "}
                <span className="font-medium text-foreground">{sentTo}</span>.
              </p>
              <Button
                variant="outline"
                className="mt-6 rounded-full px-6"
                onClick={() => setSentTo(null)}
              >
                Send another message
              </Button>
            </div>
          ) : (
            <>
              <h2 id="contact-form-heading" className="text-xl font-semibold">
                Send us a message
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">All fields are required.</p>

              <form onSubmit={formik.handleSubmit} noValidate className="mt-6 space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input {...fieldProps("name")} autoComplete="name" className="h-11" />
                    <FieldError formik={formik} name="name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      {...fieldProps("email")}
                      type="email"
                      autoComplete="email"
                      className="h-11"
                    />
                    <FieldError formik={formik} name="email" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject">Topic</Label>
                  <select
                    {...fieldProps("subject")}
                    className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
                  >
                    <option value="" disabled>
                      Choose a topic
                    </option>
                    {TOPICS.map((topic) => (
                      <option key={topic} value={topic}>
                        {topic}
                      </option>
                    ))}
                  </select>
                  <FieldError formik={formik} name="subject" />
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <Label htmlFor="message">Message</Label>
                    <span className="text-xs text-muted-foreground" aria-live="polite">
                      {formik.values.message.length}/{MESSAGE_MAX}
                    </span>
                  </div>
                  <Textarea
                    {...fieldProps("message")}
                    rows={6}
                    maxLength={MESSAGE_MAX}
                    placeholder="Include your order number if your question is about an order."
                    className="min-h-[150px] resize-y"
                  />
                  <FieldError formik={formik} name="message" />
                </div>

                {serverError && (
                  <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {serverError}
                  </p>
                )}

                <Button
                  type="submit"
                  size="lg"
                  disabled={formik.isSubmitting}
                  className="h-11 w-full rounded-full sm:w-auto sm:px-8"
                >
                  {formik.isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      Sending…
                    </>
                  ) : (
                    "Send message"
                  )}
                </Button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
