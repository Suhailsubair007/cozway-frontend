import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/config/axiosConfig";
import RefferalPopUp from "./RefferalPopUp";

const SLIDE_MS = 6000;
// Set once the referral prompt has been answered or dismissed, so the store
// asks /users/seen at most once per visit instead of on every home page view.
const referralAskedKey = (userId) => `cozway:referral-asked:${userId}`;
const SWIPE_PX = 50;
// Tall enough to feel like a hero, short enough that the next section shows
// above the fold on laptops and phones.
const HERO_SIZE = "h-[68svh] min-h-[420px] max-h-[640px]";

function ShopNowButton() {
  return (
    <Button
      asChild
      size="lg"
      className="h-11 rounded-full bg-white px-6 text-neutral-900 hover:bg-white/90"
    >
      <Link to="/shop">
        Shop now
        <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
      </Link>
    </Button>
  );
}

// Shown when there are no banners (or they fail to load).
function FallbackHero() {
  return (
    <section className={`relative flex w-full items-center bg-neutral-900 ${HERO_SIZE}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-xl text-white">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
            Men&apos;s shirts
          </p>
          <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Shirts for every occasion
          </h2>
          <p className="mt-4 text-sm text-white/80 sm:text-lg">
            Formal, casual and everything in between.
          </p>
          <div className="mt-6">
            <ShopNowButton />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HeroSection() {
  const [banners, setBanners] = useState([]);
  const [status, setStatus] = useState("loading");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [seen, setSeen] = useState(true);
  const [showReferralPopup, setShowReferralPopup] = useState(false);
  const touchStartX = useRef(null);
  const reduceMotion = useReducedMotion();
  const userId = useSelector((state) => state.user?.userInfo?.id);

  useEffect(() => {
    let cancelled = false;
    axiosInstance
      .get("/users/banners")
      .then((response) => {
        if (cancelled) return;
        setBanners(response.data?.data ?? []);
        setStatus("ready");
      })
      .catch((error) => {
        console.error("Error fetching banners:", error);
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Referral prompt: only for logged-in users who haven't answered it yet,
  // and at most once per visit.
  useEffect(() => {
    if (!userId || sessionStorage.getItem(referralAskedKey(userId))) return undefined;
    let cancelled = false;
    axiosInstance
      .get(`/users/seen/${userId}`)
      .then((response) => {
        if (cancelled) return;
        if (response.data.hasSeen) {
          sessionStorage.setItem(referralAskedKey(userId), "1");
          return;
        }
        setSeen(false);
        setShowReferralPopup(true);
      })
      .catch((error) => console.error("Error fetching seen status:", error));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const closeReferralPopup = () => {
    setShowReferralPopup(false);
    setSeen(true);
    if (userId) sessionStorage.setItem(referralAskedKey(userId), "1");
  };

  // Rendered next to the hero, not inside the carousel: events from the
  // dialog (a portal) would otherwise reach the carousel's swipe and focus
  // handlers. It also works when there are no banners.
  const referralPopup = (
    <RefferalPopUp isOpen={showReferralPopup} seen={seen} onClose={closeReferralPopup} />
  );

  const count = banners.length;
  const goTo = useCallback(
    (next) => setIndex(((next % count) + count) % count),
    [count]
  );

  // Autoplay pauses while the pointer or focus is on the slider, when the
  // user presses pause, and for people who prefer reduced motion. Changing
  // slide by hand restarts the timer.
  const autoplay = count > 1 && !paused && !interacting && !reduceMotion;
  useEffect(() => {
    if (!autoplay) return undefined;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [autoplay, index, count]);

  // Same box in every state, so nothing below moves when banners arrive.
  if (status === "loading") {
    return (
      <>
        <div
          className={`w-full animate-pulse bg-neutral-200 ${HERO_SIZE}`}
          aria-busy="true"
          aria-label="Loading"
        />
        {referralPopup}
      </>
    );
  }
  if (count === 0) {
    return (
      <>
        <FallbackHero />
        {referralPopup}
      </>
    );
  }

  const slide = banners[index] ?? banners[0];

  return (
    <>
      <section
        aria-roledescription="carousel"
        aria-label="Featured collections"
        className={`relative w-full overflow-hidden bg-neutral-900 ${HERO_SIZE}`}
        onMouseEnter={() => setInteracting(true)}
        onMouseLeave={() => setInteracting(false)}
        onFocus={() => setInteracting(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setInteracting(false);
        }}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(dx) > SWIPE_PX) goTo(index + (dx < 0 ? 1 : -1));
        }}
      >
        {/* All images stay mounted and crossfade, so a slide change never flashes. */}
        {banners.map((banner, i) => (
          <img
            key={banner._id ?? i}
            src={banner.image}
            alt=""
            aria-hidden="true"
            draggable={false}
            // The first slide is the page's main image: fetch it first.
            loading={i === 0 ? "eager" : "lazy"}
            // eslint-disable-next-line react/no-unknown-property -- React 18 passes only the lowercase attribute through
            fetchpriority={i === 0 ? "high" : "low"}
            decoding="async"
            className={`absolute inset-0 h-full w-full select-none object-cover object-center transition-opacity duration-700 ease-out ${
              i === index ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}

        {/* Keeps white text readable on any photo. */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10 sm:bg-gradient-to-r sm:from-black/70 sm:via-black/35 sm:to-transparent" />

        <div className="container relative z-10 mx-auto flex h-full items-end px-4 pb-16 sm:items-center sm:px-6 sm:pb-0 lg:px-8">
          <div aria-live={autoplay ? "off" : "polite"} className="w-full">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={index}
                initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="max-w-xl text-white"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${count}`}
              >
                {slide.subHeading && (
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
                    {slide.subHeading}
                  </p>
                )}
                <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
                  {slide.heading}
                </h2>
                {slide.description && (
                  <p className="mt-3 line-clamp-3 text-sm text-white/85 sm:mt-4 sm:text-lg">
                    {slide.description}
                  </p>
                )}
                <div className="mt-6">
                  <ShopNowButton />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Previous slide"
              className="absolute left-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:flex"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label="Next slide"
              className="absolute right-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:flex"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="absolute inset-x-0 bottom-3 z-20 flex justify-center">
              {banners.map((banner, i) => (
                <button
                  key={banner._id ?? i}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Go to slide ${i + 1} of ${count}`}
                  aria-current={i === index ? "true" : undefined}
                  className="group flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      i === index ? "w-6 bg-white" : "w-1.5 bg-white/50 group-hover:bg-white/80"
                    }`}
                  />
                </button>
              ))}
            </div>

            {!reduceMotion && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "Play slideshow" : "Pause slideshow"}
                className="absolute bottom-3 right-4 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-white ring-1 ring-white/20 transition hover:bg-black/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </>
        )}
      </section>
      {referralPopup}
    </>
  );
}
