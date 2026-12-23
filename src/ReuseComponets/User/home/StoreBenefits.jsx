import { Banknote, RotateCcw, ShieldCheck, Truck } from "lucide-react";

// Store rules these lines describe: checkout charges no shipping, the order
// API refuses cash on delivery above ₹1,200, returns are requested from
// My orders, and online payment goes through Razorpay. Update the text here
// if any of those rules change.
const BENEFITS = [
  { icon: Truck, title: "Free delivery", text: "On every order" },
  { icon: Banknote, title: "Cash on delivery", text: "On orders up to ₹1,200" },
  { icon: RotateCcw, title: "Easy returns", text: "Request from My orders" },
  { icon: ShieldCheck, title: "Secure payments", text: "Razorpay or Cozway wallet" },
];

export default function StoreBenefits() {
  return (
    <section aria-label="Why shop with Cozway" className="border-b bg-white">
      <ul className="container mx-auto grid grid-cols-2 gap-x-4 gap-y-5 px-4 py-6 sm:px-6 lg:grid-cols-4 lg:px-8">
        {BENEFITS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">{title}</span>
              <span className="block text-xs text-muted-foreground">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
