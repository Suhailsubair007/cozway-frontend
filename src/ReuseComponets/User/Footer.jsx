import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/ReuseComponets/common/Brand";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { to: "/shop", label: "All shirts" },
      { to: "/wishlist", label: "Wishlist" },
      { to: "/cart", label: "Cart" },
    ],
  },
  {
    title: "Account",
    links: [
      { to: "/profile", label: "My account" },
      { to: "/profile/orders", label: "My orders" },
      { to: "/profile/wallet", label: "Wallet" },
      { to: "/profile/coupons", label: "Coupons" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/story", label: "Our story" },
      { to: "/contact", label: "Contact us" },
    ],
  },
];

// The payment options checkout offers (cards and UPI go through Razorpay).
const PAYMENT_METHODS = ["UPI", "Cards", "Cash on delivery", "Wallet"];

const focusRing =
  "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950";

export default function Footer() {
  return (
    <footer className="bg-neutral-950 text-sm text-neutral-400">
      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <Link to="/" aria-label="Cozway home" className={`inline-block ${focusRing}`}>
              <BrandLogo inverted />
            </Link>
            <p className="mt-4 max-w-sm leading-relaxed">
              Men&apos;s shirts for every occasion, casual and formal, in every fit. Free
              delivery on every order.
            </p>
            <Link
              to="/contact"
              className={`group mt-5 inline-flex items-center gap-1.5 font-medium text-white ${focusRing}`}
            >
              Questions? Get in touch
              <ArrowRight
                className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            {COLUMNS.map((column) => (
              <nav key={column.title} aria-labelledby={`footer-${column.title}`}>
                <h2
                  id={`footer-${column.title}`}
                  className="text-xs font-semibold uppercase tracking-wider text-white"
                >
                  {column.title}
                </h2>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className={`transition-colors hover:text-white ${focusRing}`}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container mx-auto flex flex-col gap-4 px-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Cozway. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1">We accept</span>
            <ul className="flex flex-wrap gap-2" aria-label="Payment methods">
              {PAYMENT_METHODS.map((method) => (
                <li
                  key={method}
                  className="rounded-md border border-white/15 px-2 py-1 text-[11px] font-medium text-neutral-300"
                >
                  {method}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
