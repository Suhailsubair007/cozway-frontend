// Shirt details: the values must match the backend's lists
// (cozway-backend/utils/productOptions.js). Used by the admin product form,
// the shop filters and the product page.

export const SIZES = ["S", "M", "L", "XL", "XXL"];

export const FIT_OPTIONS = [
  { value: "Slim Fit", label: "Slim", hint: "Close to the body" },
  { value: "Regular Fit", label: "Regular", hint: "Classic, easy room" },
  { value: "Loose Fit", label: "Loose", hint: "Relaxed, roomy" },
];

export const SLEEVE_OPTIONS = [
  { value: "Full Sleeve", label: "Full sleeve" },
  { value: "Half Sleeve", label: "Half sleeve" },
  { value: "Elbow Sleeve", label: "Elbow sleeve" },
];

export const PATTERN_OPTIONS = [
  { value: "Solid", label: "Solid" },
  { value: "Striped", label: "Striped" },
  { value: "Checked", label: "Checked" },
  { value: "Printed", label: "Printed" },
  { value: "Textured", label: "Textured" },
];

export const COLLAR_OPTIONS = [
  { value: "Classic", label: "Classic" },
  { value: "Spread", label: "Spread" },
  { value: "Cutaway", label: "Cutaway" },
  { value: "Button-Down", label: "Button-down" },
  { value: "Mandarin", label: "Mandarin" },
  { value: "Cuban", label: "Cuban" },
];

export const FABRIC_OPTIONS = [
  { value: "Cotton", label: "Cotton" },
  { value: "Oxford", label: "Oxford cotton" },
  { value: "Poplin", label: "Poplin" },
  { value: "Twill", label: "Twill" },
  { value: "Linen", label: "Linen" },
  { value: "Cotton Linen", label: "Cotton linen" },
  { value: "Denim", label: "Denim" },
  { value: "Chambray", label: "Chambray" },
  { value: "Corduroy", label: "Corduroy" },
  { value: "Flannel", label: "Flannel" },
  { value: "Satin", label: "Satin" },
  { value: "Viscose", label: "Viscose" },
];

// `swatch` is any CSS background, for the colour dots.
export const COLOR_OPTIONS = [
  { value: "White", label: "White", swatch: "#ffffff" },
  { value: "Off-White", label: "Off-white", swatch: "#f3eee3" },
  { value: "Black", label: "Black", swatch: "#111111" },
  { value: "Charcoal", label: "Charcoal", swatch: "#3a4048" },
  { value: "Grey", label: "Grey", swatch: "#9ca3af" },
  { value: "Navy", label: "Navy", swatch: "#1f2a44" },
  { value: "Blue", label: "Blue", swatch: "#2f5da8" },
  { value: "Sky Blue", label: "Sky blue", swatch: "#93c5e8" },
  { value: "Olive", label: "Olive", swatch: "#6b7240" },
  { value: "Green", label: "Green", swatch: "#2f6b4f" },
  { value: "Sage", label: "Sage", swatch: "#a3b18a" },
  { value: "Beige", label: "Beige", swatch: "#d9c7a7" },
  { value: "Brown", label: "Brown", swatch: "#7b5338" },
  { value: "Maroon", label: "Maroon", swatch: "#6e1f2e" },
  { value: "Pink", label: "Pink", swatch: "#f2b8c6" },
  { value: "Lavender", label: "Lavender", swatch: "#b9a7d8" },
  { value: "Terracotta", label: "Terracotta", swatch: "#c46a45" },
  { value: "Yellow", label: "Yellow", swatch: "#e8c547" },
  {
    value: "Multicolour",
    label: "Multicolour",
    swatch:
      "conic-gradient(#e85d5d, #e8c547, #4caf7a, #3b82f6, #a855f7, #e85d5d)",
  },
];

export const PRODUCT_LIMITS = {
  nameMax: 100,
  descriptionMax: 500,
  careMax: 200,
  imagesMin: 3,
  imagesMax: 5,
};

export const CATEGORY_LIMITS = {
  nameMax: 50,
  descriptionMax: 300,
};

// The home page has a section for these two category names (case ignored).
export const HOME_SECTION_CATEGORIES = {
  casual: "Casual Collections",
  formal: "Formal Collections",
};

export const homeSectionFor = (categoryName) =>
  HOME_SECTION_CATEGORIES[String(categoryName ?? "").trim().toLowerCase()] ?? null;

export const optionLabel = (options, value) =>
  options.find((option) => option.value === value)?.label ?? value;

export const colorSwatch = (value) =>
  COLOR_OPTIONS.find((option) => option.value === value)?.swatch ?? null;
