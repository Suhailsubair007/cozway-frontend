import axios from "axios";

// Values must match the Product model's enums.
export const FIT_OPTIONS = [
  { value: "Regular Fit", label: "Regular fit" },
  { value: "Slim Fit", label: "Slim fit" },
  { value: "Loose Fit", label: "Loose fit" },
];

export const SLEEVE_OPTIONS = [
  { value: "Full Sleeve", label: "Full sleeve" },
  { value: "Half Sleeve", label: "Half sleeve" },
  { value: "Elbow Sleeve", label: "Elbow sleeve" },
];

export const SIZES = ["S", "M", "L", "XL", "XXL"];
export const IMAGE_SLOTS = 5;
export const NAME_MAX = 100;
export const DESCRIPTION_MAX = 500;

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;

export const emptySizes = () =>
  Object.fromEntries(SIZES.map((size) => [size, ""]));

export const EMPTY_PRODUCT = {
  name: "",
  description: "",
  price: "",
  offerPrice: "",
  category: "",
  fit: "",
  sleeve: "",
  sizes: emptySizes(),
  images: Array(IMAGE_SLOTS).fill(null),
};

// The backend has no character rules for names; this keeps them readable
// while allowing real ones like "Polo T-Shirt 2" or "Men's Linen (Slim)".
const NAME_PATTERN = /^[\p{L}\p{N}\s'’&,.()/%-]+$/u;
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;
const STOCK_PATTERN = /^\d+$/;

// All errors for the form, keyed by field ("name", "sizes.M", "images"…).
// Price rules match the backend: both above 0, offer price not above price.
// `requireStock`: new products need stock in at least one size; an existing
// product may be out of stock.
export function validateProduct(values, { requireStock = false } = {}) {
  const errors = {};
  const name = values.name.trim();
  const description = values.description.trim();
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

  if (!AMOUNT_PATTERN.test(price) || Number(price) <= 0)
    errors.price = "Enter a price above ₹0, e.g. 1399 or 1399.50";

  if (!AMOUNT_PATTERN.test(offerPrice) || Number(offerPrice) <= 0)
    errors.offerPrice = "Enter an offer price above ₹0";
  else if (!errors.price && Number(offerPrice) > Number(price))
    errors.offerPrice = "Offer price can't be more than the price";

  if (!values.category) errors.category = "Choose a category";
  if (!values.fit) errors.fit = "Choose a fit";
  if (!values.sleeve) errors.sleeve = "Choose a sleeve type";

  let totalStock = 0;
  SIZES.forEach((size) => {
    const stock = String(values.sizes[size] ?? "").trim();
    if (stock !== "" && !STOCK_PATTERN.test(stock)) {
      errors[`sizes.${size}`] = "Use a whole number, 0 or more";
    } else {
      totalStock += Number(stock) || 0;
    }
  });
  if (requireStock && totalStock === 0 && !SIZES.some((s) => errors[`sizes.${s}`])) {
    errors.sizes = "Add stock for at least one size";
  }

  if (!values.images.some(Boolean)) errors.images = "Add at least one image";

  return errors;
}

// Error message for a picked image file, or null if it can be used.
export function imageFileError(file) {
  if (!IMAGE_TYPES.includes(file.type)) return "Use a JPG, PNG or WebP image";
  if (file.size > IMAGE_MAX_BYTES) return "Use an image of 10 MB or less";
  return null;
}

// Uploads newly cropped images (Blobs) to Cloudinary in slot order; existing
// images are already URLs and are kept as they are. Throws if any upload
// fails, so a product is never saved with an image silently missing.
export async function uploadProductImages(images) {
  const uploads = images.filter(Boolean).map(async (image) => {
    if (typeof image === "string") return image;

    const formData = new FormData();
    formData.append("file", image);
    formData.append("upload_preset", "cozway");
    const response = await axios.post(
      "https://api.cloudinary.com/v1_1/dupo7yv88/image/upload",
      formData
    );
    return response.data.secure_url;
  });

  return Promise.all(uploads);
}

// Request body for add_product / update_product.
export function buildProductPayload(values, images) {
  return {
    name: values.name.trim(),
    description: values.description.trim(),
    price: Number(values.price),
    offerPrice: Number(values.offerPrice),
    category: values.category,
    fit: values.fit,
    sleeve: values.sleeve,
    sizes: SIZES.map((size) => ({
      size,
      stock: Number(String(values.sizes[size] ?? "").trim()) || 0,
    })),
    images,
  };
}

// Form values for an existing product from GET /admin/product/edit/:id.
export function productToFormValues(product) {
  const sizes = emptySizes();
  (product.sizes || []).forEach(({ size, stock }) => {
    if (size in sizes) sizes[size] = String(stock ?? "");
  });
  return {
    name: product.name || "",
    description: product.description || "",
    price: product.price ? String(product.price) : "",
    offerPrice: product.offerPrice ? String(product.offerPrice) : "",
    // The category dropdown and the backend both use the category id.
    category: product.category?._id || product.category || "",
    fit: product.fit || "",
    sleeve: product.sleeve || "",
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
