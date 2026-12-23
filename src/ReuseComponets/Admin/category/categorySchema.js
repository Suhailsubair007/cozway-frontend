import * as Yup from "yup";
import { CATEGORY_LIMITS } from "@/utils/productOptions";

// The backend has no character rules for names; these keep names readable
// while allowing real ones like "Party Wear", "Men's Linen" or "Summer 2027".
export const NAME_PATTERN = /^[\p{L}\p{N}\s'’&,.()/%-]+$/u;
export const NAME_HINT = "Use letters, numbers, spaces and - ' & , . ( ) / % only";

export const CATEGORY_NAME_MAX = CATEGORY_LIMITS.nameMax;
export const CATEGORY_DESCRIPTION_MAX = CATEGORY_LIMITS.descriptionMax;

// image: null, an uploaded URL, or a cropped Blob waiting to be uploaded.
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
  image: Yup.mixed().nullable(),
});

export const EMPTY_CATEGORY = { name: "", description: "", image: null };

export const categoryToFormValues = (category) => ({
  name: category?.name ?? "",
  description: category?.description ?? "",
  image: category?.image || null,
});

// Server message from an axios error, or the fallback.
export const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.error || fallback;
