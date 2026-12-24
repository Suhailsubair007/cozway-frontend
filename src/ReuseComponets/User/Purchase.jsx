/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Banknote,
  Heart,
  Loader2,
  PackageSearch,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { notifyCountsChanged } from "@/utils/storeEvents";
import {
  COLLAR_OPTIONS,
  COLOR_OPTIONS,
  FABRIC_OPTIONS,
  colorSwatch,
  optionLabel,
} from "@/utils/productOptions";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import EmptyState from "./EmptyState";
import RelatedProducts from "./RelatedProduct";
import ProductReviews, { Stars } from "./ProductReviews";
import { useProductReviews } from "./useProductReviews";
import { finalPrice, formatPrice } from "./shop/productDisplay";

const LOW_STOCK = 5;
// The backend refuses cash on delivery above this total (orderController).
const COD_LIMIT = 1200;
const pageClass = "container mx-auto px-4 pb-16 pt-4 sm:px-6 sm:pt-6 lg:px-8";
const gridClass =
  "grid gap-8 md:grid-cols-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const PERKS = [
  { icon: Truck, text: "Free delivery on every order" },
  { icon: Banknote, text: `Cash on delivery on orders up to ${formatPrice(COD_LIMIT)}` },
  { icon: ShieldCheck, text: "Secure payment with UPI, cards and net banking" },
];

// Same layout as the loaded page (breadcrumb, gallery, info column), so
// nothing moves when the product arrives.
function ProductSkeleton() {
  return (
    <div className={pageClass} aria-busy="true" aria-label="Loading product">
      <Skeleton className="mb-6 h-4 w-56" />
      <div className={gridClass}>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
          <div className="flex gap-2 sm:flex-col sm:gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="aspect-[3/4] w-16 rounded-lg sm:w-20" />
            ))}
          </div>
          <Skeleton className="aspect-[3/4] min-w-0 flex-1 rounded-2xl" />
        </div>
        <div>
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-2 h-8 w-3/4" />
          <Skeleton className="mt-4 h-7 w-44" />
          <Skeleton className="mt-8 h-4 w-16" />
          <div className="mt-3 flex gap-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-11 w-14 rounded-full" />
            ))}
          </div>
          <div className="mt-8 flex gap-3">
            <Skeleton className="h-12 flex-1 rounded-full" />
            <Skeleton className="h-12 w-12 rounded-full" />
          </div>
          <Skeleton className="mt-6 h-[116px] rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function Gallery({ name, images, selected, onSelect, onZoom }) {
  const mainImage = images[selected] ?? images[0];
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto sm:flex-col sm:gap-3 sm:overflow-visible">
          {images.map((img, index) => (
            <button
              key={`${index}-${img}`}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={selected === index}
              className={cn(
                "aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-lg bg-muted transition sm:w-20",
                selected === index
                  ? "ring-2 ring-foreground ring-offset-2"
                  : "opacity-70 hover:opacity-100",
                focusRing
              )}
            >
              <img
                src={img}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={onZoom}
        aria-label="Zoom in on the photo"
        className={cn(
          "group relative aspect-[3/4] min-w-0 flex-1 cursor-zoom-in overflow-hidden rounded-2xl bg-muted",
          focusRing
        )}
      >
        {mainImage && (
          <img
            src={mainImage}
            alt={name}
            // React 18 only passes the lowercase spelling through to the <img>.
            // eslint-disable-next-line react/no-unknown-property
            fetchpriority="high"
            decoding="async"
            className="h-full w-full object-cover"
          />
        )}
        <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm transition-opacity group-hover:opacity-100 sm:opacity-0">
          <ZoomIn className="h-4 w-4" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}

function SizePicker({ sizes, selected, onSelect, showError }) {
  const selectedStock = sizes.find((s) => s.size === selected)?.stock;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <p id="size-label" className="text-sm font-medium text-foreground">
          Size
          {selected && <span className="font-normal text-muted-foreground">: {selected}</span>}
        </p>
      </div>
      <div role="group" aria-labelledby="size-label" className="mt-3 flex flex-wrap gap-2">
        {sizes.map(({ size, stock }) => {
          const soldOut = stock === 0;
          const isSelected = selected === size;
          return (
            <button
              key={size}
              type="button"
              onClick={() => onSelect(size)}
              disabled={soldOut}
              aria-pressed={isSelected}
              aria-label={soldOut ? `${size}, out of stock` : `Size ${size}`}
              className={cn(
                "h-11 min-w-[3.25rem] rounded-full border px-4 text-sm font-medium transition-colors",
                isSelected
                  ? "border-foreground bg-foreground text-background"
                  : "border-input text-foreground hover:border-foreground",
                "disabled:pointer-events-none disabled:text-muted-foreground disabled:line-through disabled:opacity-50",
                showError && !selected && "border-destructive/60",
                focusRing
              )}
            >
              {size}
            </button>
          );
        })}
      </div>
      {showError && !selected ? (
        <p className="mt-2.5 text-xs font-medium text-destructive" role="alert">
          Select a size to add this shirt to your cart.
        </p>
      ) : (
        selectedStock > 0 &&
        selectedStock <= LOW_STOCK && (
          <p className="mt-2.5 text-xs font-medium text-warning">
            Only {selectedStock} left in this size
          </p>
        )
      )}
    </div>
  );
}

function ProductDetail({ id }) {
  const userId = useSelector((state) => state.user.userInfo?.id);
  const navigate = useNavigate();
  const [{ status, product }, setResult] = useState({ status: "loading", product: null });
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState(null);
  const [sizeError, setSizeError] = useState(false);
  // Sizes of this shirt known to be in the cart, so switching sizes never
  // shows another size's "Go to cart".
  const [cartSizes, setCartSizes] = useState([]);
  const [inWishlist, setInWishlist] = useState(false);
  const [cartPending, setCartPending] = useState(false);
  const [wishlistPending, setWishlistPending] = useState(false);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const reviews = useProductReviews(id);

  // This component is mounted afresh for each product (see ProductPage), so
  // every request here belongs to one product; leaving cancels it.
  useEffect(() => {
    const controller = new AbortController();
    axiosInstance
      .get(`/users/product/${id}`, { signal: controller.signal })
      .then((response) => setResult({ status: "ready", product: response.data }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error("Failed to fetch product details:", error);
        setResult({
          status: error.response?.status === 404 ? "notfound" : "error",
          product: null,
        });
      });
    return () => controller.abort();
  }, [id, reloadKey]);

  useEffect(() => {
    if (!userId) return undefined;
    const controller = new AbortController();
    axiosInstance
      .get("/users/inwishlist", { params: { userId, id }, signal: controller.signal })
      .then((response) => setInWishlist(Boolean(response.data.isInWishlist)))
      .catch((error) => {
        if (!controller.signal.aborted) console.error("Failed to fetch wishlist status:", error);
      });
    return () => controller.abort();
  }, [userId, id]);

  const markInCart = useCallback(
    (size, inCart) =>
      setCartSizes((current) =>
        inCart ? [...new Set([...current, size])] : current.filter((s) => s !== size)
      ),
    []
  );
  const isInCart = Boolean(selectedSize) && cartSizes.includes(selectedSize);

  // Whether the chosen size is already in the cart: one request per size,
  // and only once a size is chosen.
  useEffect(() => {
    if (!userId || !selectedSize) return undefined;
    const controller = new AbortController();
    axiosInstance
      .get("/users/get-cart-details", {
        params: { userId, productId: id, size: selectedSize },
        signal: controller.signal,
      })
      .then((response) => markInCart(selectedSize, Boolean(response.data.inCart)))
      .catch((error) => {
        if (!controller.signal.aborted) console.error("Failed to fetch cart details:", error);
      });
    return () => controller.abort();
  }, [userId, id, selectedSize, markInCart]);

  useEffect(() => {
    if (!isZoomOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsZoomOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isZoomOpen]);

  const selectSize = (size) => {
    setSelectedSize(size);
    setSizeError(false);
  };

  const handleAddToCart = async () => {
    if (!selectedSize) {
      setSizeError(true);
      return;
    }
    const sizeInfo = product.sizes.find((sizeObj) => sizeObj.size === selectedSize);
    if (!sizeInfo) {
      notify.error("Selected size is not available.");
      return;
    }

    setCartPending(true);
    try {
      const response = await axiosInstance.post("/users/add-to-cart", {
        userId,
        product: {
          productId: id,
          price: product.price,
          offerPrice: product.offerPrice,
          quantity: 1,
          stock: sizeInfo.stock,
          size: selectedSize,
        },
      });

      if (response.status === 200) {
        markInCart(selectedSize, true);
        notifyCountsChanged();
        notify.success("Added to your cart", {
          item: {
            image: product.images?.[0],
            name: product.name,
            meta: `Size ${selectedSize} · ${formatPrice(finalPrice(product))}`,
          },
          dismissLabel: "Continue shopping",
          action: { label: "View cart", onClick: () => navigate("/cart") },
        });
      } else if (response.data.message === "Product is already in cart") {
        markInCart(selectedSize, true);
        notify.warning("This size is already in your cart.");
      }
    } catch (error) {
      console.error("Failed to add product to cart:", error);
      notify.error(error.response?.data?.message ?? "Couldn't add it to your cart. Please try again.");
    } finally {
      setCartPending(false);
    }
  };

  const handleWishlistClick = async () => {
    const adding = !inWishlist;
    setWishlistPending(true);
    try {
      const response = await axiosInstance.post(
        adding ? "/users/wishlist/add" : "/users/wishlist/remove",
        { userId, id }
      );
      if (response.status === 200) {
        setInWishlist(adding);
        notifyCountsChanged();
        notify.success(adding ? "Added to your wishlist" : "Removed from your wishlist");
      }
    } catch (error) {
      console.error("Wishlist update failed:", error);
      notify.error(
        error.response?.data?.message ??
          error.response?.data?.error ??
          "Couldn't update your wishlist. Please try again."
      );
    } finally {
      setWishlistPending(false);
    }
  };

  if (status === "loading") return <ProductSkeleton />;

  if (status !== "ready" || !product) {
    const notFound = status === "notfound";
    return (
      <div className={pageClass}>
        <EmptyState
          icon={notFound ? PackageSearch : AlertCircle}
          title={notFound ? "Product not found" : "We couldn't load this product"}
          actions={
            notFound ? (
              <Button asChild className="h-10 rounded-full px-5">
                <Link to="/shop">Back to the shop</Link>
              </Button>
            ) : (
              <Button
                variant="outline"
                className="h-10 rounded-full px-5"
                onClick={() => {
                  setResult({ status: "loading", product: null });
                  setReloadKey((key) => key + 1);
                }}
              >
                Try again
              </Button>
            )
          }
        >
          {notFound
            ? "It may have been removed or is no longer in the shop."
            : "Check your connection and try again."}
        </EmptyState>
      </div>
    );
  }

  const { name, price, images = [], sizes = [], description, category } = product;
  const final = finalPrice(product);
  const listPrice = Math.max(Number(price) || 0, final);
  const discount = listPrice > final ? Math.round(((listPrice - final) / listPrice) * 100) : 0;
  const mainImage = images[selectedImage] ?? images[0];
  const soldOut = product.totalStock === 0;

  // Shirt details for the Specifications list; older products may not have
  // colour, fabric, pattern or collar yet, so empty ones are left out.
  const specifications = [
    { label: "Fabric", value: product.fabric && optionLabel(FABRIC_OPTIONS, product.fabric) },
    {
      label: "Colour",
      value: product.color && optionLabel(COLOR_OPTIONS, product.color),
      swatch: colorSwatch(product.color),
    },
    { label: "Pattern", value: product.pattern },
    { label: "Collar", value: product.collar && optionLabel(COLLAR_OPTIONS, product.collar) },
    { label: "Fit", value: product.fit },
    { label: "Sleeve", value: product.sleeve },
  ].filter((item) => item.value);

  let cartButton;
  if (soldOut) {
    cartButton = (
      <Button className="h-12 flex-1 rounded-full text-[15px]" disabled>
        Out of stock
      </Button>
    );
  } else if (isInCart) {
    cartButton = (
      <Button className="h-12 flex-1 rounded-full text-[15px]" onClick={() => navigate("/cart")}>
        <ShoppingBag className="mr-2 h-4 w-4" aria-hidden="true" />
        Go to cart
      </Button>
    );
  } else {
    cartButton = (
      <Button
        className="h-12 flex-1 rounded-full text-[15px]"
        onClick={handleAddToCart}
        disabled={cartPending}
      >
        {cartPending ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <ShoppingBag className="mr-2 h-4 w-4" aria-hidden="true" />
        )}
        Add to cart
      </Button>
    );
  }

  return (
    <>
      <div className={pageClass}>
        <Breadcrumb className="mb-5 sm:mb-6">
          <BreadcrumbList className="text-xs sm:text-sm">
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/">Home</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/shop">Shop</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {category?.name && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to={`/shop?categories=${category._id}`}>{category.name}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </>
            )}
            <BreadcrumbSeparator className="hidden sm:block" />
            <BreadcrumbItem className="hidden min-w-0 sm:inline-flex">
              <BreadcrumbPage className="line-clamp-1">{name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className={gridClass}>
          <Gallery
            name={name}
            images={images}
            selected={selectedImage}
            onSelect={setSelectedImage}
            onZoom={() => setIsZoomOpen(true)}
          />

          <div className="min-w-0">
            {category?.name && (
              <p className="text-sm text-muted-foreground">{category.name}</p>
            )}
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-[28px] sm:leading-tight">
              {name}
            </h1>
            {reviews.summary?.count > 0 && (
              <button
                type="button"
                onClick={() =>
                  document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth" })
                }
                className={cn("mt-2 inline-flex items-center gap-2 rounded text-sm", focusRing)}
              >
                <Stars value={reviews.summary.average} size="h-3.5 w-3.5" />
                <span className="font-medium text-foreground">
                  {reviews.summary.average.toFixed(1)}
                </span>
                <span className="text-muted-foreground underline underline-offset-4">
                  {reviews.summary.count} {reviews.summary.count === 1 ? "review" : "reviews"}
                </span>
              </button>
            )}

            <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-2xl font-semibold text-foreground">{formatPrice(final)}</p>
              {discount > 0 && (
                <>
                  <span className="text-base text-muted-foreground line-through">
                    <span className="sr-only">Was </span>
                    {formatPrice(listPrice)}
                  </span>
                  <span className="text-sm font-medium text-success">{discount}% off</span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Inclusive of all taxes</p>

            <div className="mt-8">
              {soldOut ? (
                <p className="text-sm font-medium text-destructive">
                  This shirt is out of stock in every size.
                </p>
              ) : (
                <SizePicker
                  sizes={sizes}
                  selected={selectedSize}
                  onSelect={selectSize}
                  showError={sizeError}
                />
              )}
            </div>

            <div className="mt-6 flex gap-3">
              {cartButton}
              <Button
                variant="outline"
                size="icon"
                onClick={handleWishlistClick}
                disabled={wishlistPending}
                aria-pressed={inWishlist}
                aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                className="h-12 w-12 shrink-0 rounded-full"
              >
                {wishlistPending ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Heart
                    className={cn("h-5 w-5", inWishlist && "fill-red-500 text-red-500")}
                    aria-hidden="true"
                  />
                )}
              </Button>
            </div>

            <ul className="mt-6 space-y-3 rounded-xl bg-neutral-50 p-4 text-sm text-foreground/80">
              {PERKS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0 text-foreground/70" aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>

            <Accordion type="multiple" defaultValue={["details"]} className="mt-6 border-t">
              <AccordionItem value="details">
                <AccordionTrigger className="text-sm font-semibold hover:no-underline">
                  Product details
                </AccordionTrigger>
                <AccordionContent>
                  {description && (
                    <p className="leading-relaxed text-muted-foreground">{description}</p>
                  )}
                  {specifications.length > 0 && (
                    <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
                      {specifications.map(({ label, value, swatch }) => (
                        <div key={label}>
                          <dt className="text-xs text-muted-foreground">{label}</dt>
                          <dd className="mt-0.5 flex items-center gap-2 font-medium text-foreground">
                            {swatch && (
                              <span
                                className="inline-block h-3 w-3 rounded-full border border-black/10"
                                style={{ background: swatch }}
                                aria-hidden="true"
                              />
                            )}
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </AccordionContent>
              </AccordionItem>
              {product.care && (
                <AccordionItem value="care">
                  <AccordionTrigger className="text-sm font-semibold hover:no-underline">
                    Care
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="leading-relaxed text-muted-foreground">{product.care}</p>
                  </AccordionContent>
                </AccordionItem>
              )}
              <AccordionItem value="delivery">
                <AccordionTrigger className="text-sm font-semibold hover:no-underline">
                  Delivery &amp; returns
                </AccordionTrigger>
                <AccordionContent>
                  <p className="leading-relaxed text-muted-foreground">
                    Delivery is free on every order. Cash on delivery is available on orders up to{" "}
                    {formatPrice(COD_LIMIT)}. Once your order is delivered, you can request a
                    return from its order details.
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isZoomOpen && mainImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${name}, enlarged photo`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            onClick={() => setIsZoomOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative max-h-[90vh] w-full max-w-[min(90vw,36rem)] overflow-hidden rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Close"
                className={cn(
                  "absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm hover:bg-white",
                  focusRing
                )}
                onClick={() => setIsZoomOpen(false)}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              {/* Hover zooms with a CSS transform: no re-render on mouse move. */}
              <img
                src={mainImage}
                alt=""
                className="max-h-[90vh] w-full object-contain transition-transform duration-300 hover:scale-150"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ProductReviews productId={id} productName={name} reviews={reviews} />
      <RelatedProducts categoryId={category?._id} excludeId={id} />
    </>
  );
}

// A new product id mounts a fresh ProductDetail: the old product, chosen size
// and photo never carry over to the next one.
export default function ProductPage() {
  const { id } = useParams();
  return <ProductDetail key={id} id={id} />;
}
