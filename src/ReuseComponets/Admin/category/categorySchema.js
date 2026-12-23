import * as Yup from "yup";

// The backend has no character rules for names; these keep names readable
// while allowing real ones like "T-Shirts", "Men's Wear" or "Summer Sale 2025".
export const NAME_PATTERN = /^[\p{L}\p{N}\s'’&,.()/%-]+$/u;
export const NAME_HINT = "Use letters, numbers, spaces and - ' & , . ( ) / % only";

export const CATEGORY_NAME_MAX = 50;
export const CATEGORY_DESCRIPTION_MAX = 500;

export const categorySchema = Yup.object().shape({
  name: Yup.string()
    .trim()
    .required("Enter a category name")
    .min(2, "Use at least 2 characters")
    .max(CATEGORY_NAME_MAX, `Use ${CATEGORY_NAME_MAX} characters or fewer`)
    .matches(NAME_PATTERN, NAME_HINT),
  description: Yup.string()
    .trim()
    .required("Enter a description")
    .max(
      CATEGORY_DESCRIPTION_MAX,
      `Use ${CATEGORY_DESCRIPTION_MAX} characters or fewer`
    ),
});

// Server message from an axios error, or the fallback.
export const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.error || fallback;
