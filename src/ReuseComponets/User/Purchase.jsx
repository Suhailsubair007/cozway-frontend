/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ChevronRight,
  Heart,
  Home,
  Loader2,
  MessageSquare,
  PackageSearch,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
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
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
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
import { finalPrice, formatPrice } from "./shop/productDisplay";

const LOW_STOCK = 5;
const pageClass = "container mx-auto px-4 pb-12 pt-4 sm:px-6 sm:pt-6 lg:px-8";
const actionButton = "h-12 w-full sm:max-w-sm";

// Same layout as the loaded page (breadcrumb, gallery, info column), so
// nothing moves when the product arrives.
function ProductSkeleton() {
  return (
    <div className={pageClass} aria-busy="true" aria-label="Loading product">
      <Skeleton className="mb-6 h-5 w-48" />
      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
          <div className="flex gap-2 sm:flex-col">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="aspect-[3/4] w-16 rounded-md sm:w-20" />
            ))}
          </div>
          <Skeleton className="aspect-[3/4] min-w-0 flex-1 rounded-xl" />
        </div>
        <div className="space-y-5">
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-9 w-3/4" />
          </div>
          <Skeleton className="h-8 w-40" />
          <div className="space-y-3">
            <Skeleton className="h-5 w-24" />
            <div className="flex gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-12" />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className={actionButton} />
            ))}
          </div>
        </div>
      </div>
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
  const [isInCart, setIsInCart] = useState(false);
  const [inWishlist, setInWishlist] = useState(false);
  const [cartPending, setCartPending] = useState(false);
  const [wishlistPending, setWishlistPending] = useState(false);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [reviewContent, setReviewContent] = useState("");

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
      .then((response) => setIsInCart(Boolean(response.data.inCart)))
      .catch((error) => {
        if (!controller.signal.aborted) console.error("Failed to fetch cart details:", error);
      });
    return () => controller.abort();
  }, [userId, id, selectedSize]);

  useEffect(() => {
    if (!isZoomOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsZoomOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isZoomOpen]);

  const handleAddToCart = async () => {
    if (!selectedSize) {
      toast.warning("You must choose a size before adding to cart.");
      return;
    }
    const sizeInfo = product.sizes.find((sizeObj) => sizeObj.size === selectedSize);
    if (!sizeInfo) {
      toast.error("Selected size is not available.");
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
        setIsInCart(true);
        notifyCountsChanged();
        toast.success("The product has been added to your cart.");
      } else if (response.data.message === "Product is already in cart") {
        setIsInCart(true);
        toast.warning("This item is already in your cart.");
      }
    } catch (error) {
      console.error("Failed to add product to cart:", error);
      toast.error(error.response?.data?.message ?? "Couldn't add it to your cart. Please try again.");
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
        toast.success(adding ? "Item added to your wishlist!" : "Item removed from your wishlist!");
      }
    } catch (error) {
      console.error("Wishlist update failed:", error);
      toast.error(
        error.response?.data?.message ??
          error.response?.data?.error ??
          "Couldn't update your wishlist. Please try again."
      );
    } finally {
      setWishlistPending(false);
    }
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    setUserRating(0);
    setReviewContent("");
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

  // Shirt details for the Specifications list; older products may not have
  // colour, fabric, pattern or collar yet, so empty ones are left out.
  const specifications = [
    { label: "Category", value: category?.name },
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

  return (
    <>
      <div className={pageClass}>
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/">
                  <Home className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">Home</span>
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator>
              <ChevronRight className="h-4 w-4" />
            </BreadcrumbSeparator>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/shop">Shop</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator>
              <ChevronRight className="h-4 w-4" />
            </BreadcrumbSeparator>
            <BreadcrumbItem>
              <BreadcrumbPage className="line-clamp-1">{name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
          {/* Gallery: thumbnails beside the photo from small screens up, under it on phones */}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto sm:flex-col sm:overflow-visible">
                {images.map((img, index) => (
                  <button
                    key={`${index}-${img}`}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`Show photo ${index + 1}`}
                    aria-pressed={selectedImage === index}
                    className={cn(
                      "aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-md border-2 bg-muted transition-colors sm:w-20",
                      selectedImage === index
                        ? "border-foreground"
                        : "border-transparent hover:border-muted-foreground/40"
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
              onClick={() => setIsZoomOpen(true)}
              aria-label="Zoom in on the photo"
              className="relative aspect-[3/4] min-w-0 flex-1 cursor-zoom-in overflow-hidden rounded-xl bg-muted"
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
            </button>
          </div>

          <div className="space-y-5">
            <div>
              {category?.name && (
                <p className="text-sm text-muted-foreground">{category.name}</p>
              )}
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{name}</h1>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-2xl font-semibold">{formatPrice(final)}</p>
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

            {product.totalStock === 0 ? (
              <p className="font-semibold text-destructive">Out of stock</p>
            ) : (
              product.totalStock < LOW_STOCK && (
                <p className="font-semibold text-warning">Only {product.totalStock} left in stock</p>
              )
            )}

            <div>
              <p className="mb-3 font-semibold">Select size:</p>
              <div className="flex flex-wrap gap-1">
                {sizes.map((sizeObj) => (
                  <Button
                    key={sizeObj.size}
                    variant={selectedSize === sizeObj.size ? "default" : "outline"}
                    className="h-12 w-12"
                    onClick={() => setSelectedSize(sizeObj.size)}
                    disabled={sizeObj.stock === 0}
                    aria-pressed={selectedSize === sizeObj.size}
                  >
                    {sizeObj.size}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Button
                className={actionButton}
                onClick={handleAddToCart}
                disabled={product.totalStock === 0 || isInCart || cartPending}
              >
                {cartPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                Add to Cart
              </Button>
              <Button className={actionButton} onClick={() => navigate("/cart")} disabled={!isInCart}>
                Go to Cart
              </Button>
              <Button
                onClick={handleWishlistClick}
                variant="outline"
                className={actionButton}
                disabled={wishlistPending}
              >
                {wishlistPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Heart
                    className={cn("mr-2 h-4 w-4", inWishlist && "fill-red-500 text-red-500")}
                    aria-hidden="true"
                  />
                )}
                {inWishlist ? "Remove from Wishlist" : "Add to Wishlist"}
              </Button>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-4xl">
          <Tabs defaultValue="details" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="details">Product Details</TabsTrigger>
              <TabsTrigger value="reviews">Rating & Reviews</TabsTrigger>
            </TabsList>
            <TabsContent value="details">
              <Card>
                <CardContent className="space-y-8 p-6">
                  <section>
                    <h3 className="mb-3 text-2xl font-semibold">Description</h3>
                    <p className="text-gray-700">{description}</p>
                  </section>

                  {specifications.length > 0 && (
                    <section>
                      <h3 className="mb-4 text-xl font-semibold">Specifications</h3>
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                        {specifications.map(({ label, value, swatch }) => (
                          <div key={label} className="border-b pb-3">
                            <dt className="text-xs uppercase tracking-wide text-gray-500">{label}</dt>
                            <dd className="mt-1 flex items-center gap-2 font-medium text-gray-900">
                              {swatch && (
                                <span
                                  className="inline-block h-3.5 w-3.5 rounded-full border border-gray-300"
                                  style={{ background: swatch }}
                                  aria-hidden="true"
                                />
                              )}
                              {value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  )}

                  {product.care && (
                    <section>
                      <h3 className="mb-2 text-xl font-semibold">Care</h3>
                      <p className="text-gray-700">{product.care}</p>
                    </section>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="reviews">
              <Card>
                <CardContent className="p-6">
                  <h3 className="mb-4 text-2xl font-semibold">Customer Reviews</h3>
                  <p>No reviews yet.</p>
                  <div className="mt-8">
                    <h3 className="mb-4 text-2xl font-semibold">Write a Review</h3>
                    <form onSubmit={handleSubmitReview} className="space-y-4">
                      <div>
                        <p className="mb-1 block text-sm font-medium text-gray-700">Your Rating</p>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Button
                              key={star}
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label={`${star} star${star === 1 ? "" : "s"}`}
                              aria-pressed={userRating >= star}
                              className={cn("p-1", userRating >= star ? "text-yellow-400" : "text-gray-300")}
                              onClick={() => setUserRating(star)}
                            >
                              <Star className="h-5 w-5 fill-current" aria-hidden="true" />
                            </Button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label htmlFor="review" className="mb-1 block text-sm font-medium text-gray-700">
                          Your Review
                        </label>
                        <Textarea
                          id="review"
                          placeholder="Write your review here..."
                          value={reviewContent}
                          onChange={(e) => setReviewContent(e.target.value)}
                          rows={4}
                        />
                      </div>
                      <Button type="submit" disabled={userRating === 0 || reviewContent.trim() === ""}>
                        <MessageSquare className="mr-2 h-4 w-4" aria-hidden="true" />
                        Submit Review
                      </Button>
                    </form>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            onClick={() => setIsZoomOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative max-h-[90vh] w-full max-w-[min(90vw,36rem)] overflow-hidden rounded-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close"
                className="absolute right-2 top-2 z-10 text-white hover:bg-white/10 hover:text-gray-200"
                onClick={() => setIsZoomOpen(false)}
              >
                <X className="h-6 w-6" aria-hidden="true" />
              </Button>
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

      <RelatedProducts categoryId={category?._id} excludeId={id} />
    </>
  );
}

// A new product id mounts a fresh ProductDetail: the old product, chosen size,
// photo and review draft never carry over to the next one.
export default function ProductPage() {
  const { id } = useParams();
  return <ProductDetail key={id} id={id} />;
}
