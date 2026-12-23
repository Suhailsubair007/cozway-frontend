import { Link } from "react-router-dom";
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

const PAYMENT_LOGOS = [
  {
    src: "https://res.cloudinary.com/dupo7yv88/image/upload/v1732212638/pngwing.com_2_n6yqyc.png",
    alt: "Visa",
  },
  {
    src: "https://res.cloudinary.com/dupo7yv88/image/upload/v1732212638/pngwing.com_1_awyny7.png",
    alt: "Mastercard",
  },
  {
    src: "https://res.cloudinary.com/dupo7yv88/image/upload/v1732212639/pngwing.com_3_ibvv3n.png",
    alt: "Razorpay",
  },
];

export default function Footer() {
  return (
    <footer className="border-t bg-neutral-50 text-sm">
      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
          <div className="col-span-2">
            <Link to="/" aria-label="Cozway home" className="inline-block">
              <BrandLogo />
            </Link>
            <p className="mt-4 max-w-xs text-muted-foreground">
              Men&apos;s shirts for every occasion, with free delivery on every order.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="text-sm font-semibold text-foreground">{column.title}</h2>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col-reverse items-start justify-between gap-4 border-t pt-6 sm:flex-row sm:items-center">
          <p className="text-muted-foreground">
            © {new Date().getFullYear()} Cozway. All rights reserved.
          </p>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">We accept</span>
            {PAYMENT_LOGOS.map((logo) => (
              <img key={logo.alt} src={logo.src} alt={logo.alt} className="h-6 w-auto" />
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
