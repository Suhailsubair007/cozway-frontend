import { Link } from "react-router-dom";
import { ArrowRight, ChevronRight, Shirt, Sparkles, Tag, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";

const IMAGES = [
  {
    src: "https://res.cloudinary.com/dupo7yv88/image/upload/v1732515955/8ed0705c55574e61e2d81345c131c500458c7154_ghpoyc.avif",
    alt: "Model sitting in a dark overshirt",
  },
  {
    src: "https://res.cloudinary.com/dupo7yv88/image/upload/v1732516475/21ce93c9945a1c7d9df9749b6a555d85373a616f_aix514.avif",
    alt: "Model in a dark shirt and light trousers leaning against a wall",
  },
];

// "Free delivery" matches checkout (no shipping charge) and the order API
// (cash on delivery up to ₹1,200). Update it if those rules change.
const VALUES = [
  {
    icon: Shirt,
    title: "For every occasion",
    text: "Sharp formals, easy casuals and versatile classics, all in one place.",
  },
  {
    icon: Sparkles,
    title: "New styles, regularly",
    text: "We add new designs often, from timeless classics to the latest trends.",
  },
  {
    icon: Tag,
    title: "For every budget",
    text: "Quality shirts at prices that suit every wardrobe and every budget.",
  },
  {
    icon: Truck,
    title: "Free delivery",
    text: "On every order, with cash on delivery for orders up to ₹1,200.",
  },
];

export default function OurStory() {
  return (
    <>
      {/* Intro */}
      <section className="container mx-auto px-4 pb-16 pt-8 sm:px-6 sm:pb-20 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-8 sm:mb-12">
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
              Our story
            </li>
          </ol>
        </nav>

        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Our story
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl">
              Men&apos;s shirts that bring style and comfort together
            </h1>
            <div className="mt-6 space-y-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              <p>
                Cozway is a home for premium men&apos;s shirts. Since our launch,
                we&apos;ve focused on one thing: quality shirts that feel as good as
                they look.
              </p>
              <p>
                Our collection covers every occasion, style and budget. Whether
                you&apos;re after sharp formal wear, relaxed casual styles or
                versatile classics, you&apos;ll find a shirt that fits your day.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-11 rounded-full px-6">
                <Link to="/shop">
                  Shop the collection
                  <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-11 rounded-full px-6">
                <Link to="/contact">Contact us</Link>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            {IMAGES.map((image, i) => (
              <div
                key={image.src}
                className={`overflow-hidden rounded-2xl bg-muted ${i === 1 ? "mt-10 sm:mt-16" : ""}`}
              >
                <img
                  src={image.src}
                  alt={image.alt}
                  className="aspect-[3/4] h-full w-full object-cover"
                  loading={i === 0 ? "eager" : "lazy"}
                  // eslint-disable-next-line react/no-unknown-property -- React 18 passes only the lowercase attribute through
                  fetchpriority={i === 0 ? "high" : "auto"}
                  decoding="async"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What we stand for */}
      <section aria-labelledby="values-heading" className="bg-neutral-50 py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2
              id="values-heading"
              className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              What we stand for
            </h2>
            <p className="mt-2 text-muted-foreground sm:text-lg">
              A growing collection of men&apos;s shirts, made to suit the way you live.
            </p>
          </div>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-2xl border bg-white p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-neutral-900 text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Call to action */}
      <section className="container mx-auto px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-neutral-900 px-6 py-10 text-white sm:flex-row sm:items-center sm:px-10 sm:py-12">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Find your next favourite shirt
            </h2>
            <p className="mt-2 text-white/75">
              New styles are added regularly. Browse the full collection.
            </p>
          </div>
          <Button
            asChild
            size="lg"
            className="h-11 shrink-0 rounded-full bg-white px-6 text-neutral-900 hover:bg-white/90"
          >
            <Link to="/shop">
              Shop now
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
