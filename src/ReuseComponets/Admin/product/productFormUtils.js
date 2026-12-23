import {
  COLLAR_OPTIONS,
  COLOR_OPTIONS,
  FABRIC_OPTIONS,
  FIT_OPTIONS,
  PATTERN_OPTIONS,
  PRODUCT_LIMITS,
  SIZES,
  SLEEVE_OPTIONS,
} from "@/utils/productOptions";
import { uploadImage } from "@/ReuseComponets/Admin/common/uploadImage";

export const IMAGE_SLOTS = PRODUCT_LIMITS.imagesMax;
export const IMAGES_REQUIRED = PRODUCT_LIMITS.imagesMin;
export const NAME_MAX = PRODUCT_LIMITS.nameMax;
export const DESCRIPTION_MAX = PRODUCT_LIMITS.descriptionMax;
export const CARE_MAX = PRODUCT_LIMITS.careMax;
export const STANDARD_CARE = "Machine wash cold with similar colours. Do not bleach. Iron on medium.";

export const emptySizes = () =>
  Object.fromEntries(SIZES.map((size) => [size, ""]));

export const EMPTY_PRODUCT = {
  name: "",
  description: "",
  care: "",
  price: "",
  offerPrice: "",
  category: "",
  fit: "",
  sleeve: "",
  color: "",
  fabric: "",
  pattern: "",
  collar: "",
  sizes: emptySizes(),
  images: Array(IMAGE_SLOTS).fill(null),
};

// Shirt details picked from fixed lists, with the error shown when missing.
const CHOICE_FIELDS = [
  ["fabric", FABRIC_OPTIONS, "Choose a fabric"],
  ["color", COLOR_OPTIONS, "Choose a colour"],
  ["pattern", PATTERN_OPTIONS, "Choose a pattern"],
  ["collar", COLLAR_OPTIONS, "Choose a collar"],
  ["fit", FIT_OPTIONS, "Choose a fit"],
  ["sleeve", SLEEVE_OPTIONS, "Choose a sleeve type"],
];

// The backend has no character rules for names; this keeps them readable
// while allowing real ones like "White & Blue Stripe Shirt" or "Men's Linen (Slim)".
const NAME_PATTERN = /^[\p{L}\p{N}\s'’&,.()/%-]+$/u;
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;
const STOCK_PATTERN = /^\d+$/;

export const countImages = (images) => images.filter(Boolean).length;

// Discount from price to offer price, or null when there is none.
export function discountOf(price, offerPrice) {
  const mrp = Number(price);
  const selling = Number(offerPrice);
  if (!(mrp > 0) || !(selling > 0) || selling >= mrp) return null;
  return {
    percent: Math.round(((mrp - selling) / mrp) * 100),
    saving: mrp - selling,
  };
}

// All errors for the form, keyed by field ("name", "sizes.M", "images"…).
// Price rules match the backend: both above 0, offer price not above price.
// `requireStock`: new products need stock in at least one size; an existing
// product may be out of stock.
export function validateProduct(values, { requireStock = false } = {}) {
  const errors = {};
  const name = values.name.trim();
  const description = values.description.trim();
  const care = values.care.trim();
  const price = String(values.price).trim();
  const offerPrice = String(values.offerPrice).trim();

  if (!name) errors.name = "Enter a product name";
  else if (name.length < 2) errors.name = "Use at least 2 characters";
  else if (name.length > NAME_MAX) errors.name = `Use ${NAME_MAX} characters or fewer`;
  else if (!NAME_PATTERN.test(name))
    errors.name = "Use letters, numbers, spaces and - ' & , . ( ) / % only";

  if (!description) errors.description = "Enter a description";
  else if (description.length > DESCRIPTION_MAX)
    errors.description = `Use ${DESCRIPTION_MAX} characters or fewer`;

  if (care.length > CARE_MAX) errors.care = `Use ${CARE_MAX} characters or fewer`;

  if (!AMOUNT_PATTERN.test(price) || Number(price) <= 0)
    errors.price = "Enter an MRP above ₹0, e.g. 1799";

  if (!AMOUNT_PATTERN.test(offerPrice) || Number(offerPrice) <= 0)
    errors.offerPrice = "Enter a selling price above ₹0";
  else if (!errors.price && Number(offerPrice) > Number(price))
    errors.offerPrice = "Selling price can't be more than the MRP";

  if (!values.category) errors.category = "Choose a category";

  CHOICE_FIELDS.forEach(([field, options, message]) => {
    if (!options.some((option) => option.value === values[field])) {
      errors[field] = message;
    }
  });

  let totalStock = 0;
  SIZES.forEach((size) => {
    const stock = String(values.sizes[size] ?? "").trim();
    if (stock !== "" && !STOCK_PATTERN.test(stock)) {
      errors[`sizes.${size}`] = "Whole number";
    } else {
      totalStock += Number(stock) || 0;
    }
  });
  if (requireStock && totalStock === 0 && !SIZES.some((s) => errors[`sizes.${s}`])) {
    errors.sizes = "Add stock for at least one size";
  }

  const imageCount = countImages(values.images);
  if (imageCount < IMAGES_REQUIRED) {
    errors.images =
      imageCount === 0
        ? `Add at least ${IMAGES_REQUIRED} photos`
        : `Add ${IMAGES_REQUIRED - imageCount} more photo${
            IMAGES_REQUIRED - imageCount === 1 ? "" : "s"
          } (${IMAGES_REQUIRED} needed)`;
  } else if (!values.images[0]) {
    errors.images = "Add a cover photo in the first slot";
  }

  return errors;
}

// Uploads newly cropped images (Blobs) to Cloudinary in slot order; existing
// images are already URLs and are kept as they are. Calls onProgress(done,
// total) as new uploads finish. Throws if any upload fails, so a product is
// never saved with an image silently missing.
export async function uploadProductImages(images, onProgress) {
  const filled = images.filter(Boolean);
  const total = filled.filter((image) => typeof image !== "string").length;
  let done = 0;
  onProgress?.(0, total);

  return Promise.all(
    filled.map(async (image) => {
      if (typeof image === "string") return image;
      const url = await uploadImage(image);
      done += 1;
      onProgress?.(done, total);
      return url;
    })
  );
}

// Request body for add_product / update_product.
export function buildProductPayload(values, images) {
  return {
    name: values.name.trim(),
    description: values.description.trim(),
    care: values.care.trim(),
    price: Number(values.price),
    offerPrice: Number(values.offerPrice),
    category: values.category,
    fit: values.fit,
    sleeve: values.sleeve,
    color: values.color,
    fabric: values.fabric,
    pattern: values.pattern,
    collar: values.collar,
    sizes: SIZES.map((size) => ({
      size,
      stock: Number(String(values.sizes[size] ?? "").trim()) || 0,
    })),
    images,
  };
}

// Form values for an existing product from GET /admin/product/edit/:id.
// Products saved before colour, fabric, pattern and collar existed load with
// those empty, so the admin is asked to fill them in on save.
export function productToFormValues(product) {
  const sizes = emptySizes();
  (product.sizes || []).forEach(({ size, stock }) => {
    if (size in sizes) sizes[size] = String(stock ?? "");
  });
  return {
    name: product.name || "",
    description: product.description || "",
    care: product.care || "",
    price: product.price ? String(product.price) : "",
    offerPrice: product.offerPrice ? String(product.offerPrice) : "",
    // The category dropdown and the backend both use the category id.
    category: product.category?._id || product.category || "",
    fit: product.fit || "",
    sleeve: product.sleeve || "",
    color: product.color || "",
    fabric: product.fabric || "",
    pattern: product.pattern || "",
    collar: product.collar || "",
    sizes,
    // Always 5 slots, so a new image can go in any empty one.
    images: [...(product.images || []), ...Array(IMAGE_SLOTS).fill(null)].slice(
      0,
      IMAGE_SLOTS
    ),
  };
}

// Comparable snapshot of form values, for "has the admin changed anything?".
export function snapshot(values) {
  return JSON.stringify({
    ...values,
    images: values.images.map((image) =>
      image === null ? null : typeof image === "string" ? image : "new-image"
    ),
  });
}

// Server message from an axios error, or the fallback.
export const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.error || fallback;
