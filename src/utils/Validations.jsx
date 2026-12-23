import * as Yup from "yup";
import { storeToday, toStoreDateInput } from "./storeDate";

export const addressValidationSchema = Yup.object().shape({
  name: Yup.string()
    .required("Name is required")
    .trim("Name cannot include spaces")
    .strict(true),
  phone: Yup.string()
    .matches(/^[0-9]+$/, "Must be only digits")
    .min(10, "Must be exactly 10 digits")
    .max(10, "Must be exactly 10 digits")
    .required("Phone number is required"),
  address: Yup.string()
    .required("Address is required")
    .trim("Address cannot include spaces"),
  district: Yup.string()
    .required("District is required")
    .trim("district cannot include spaces")
    .strict(true),
  state: Yup.string()
    .required("State is required")
    .trim("state cannot include spaces")
    .strict(true),
  city: Yup.string()
    .required("City is required")
    .trim("city cannot include spaces")
    .strict(true),
  pincode: Yup.string()
    .matches(/^[0-9]+$/, "Must be only digits")
    .length(6, "Must be exactly 6 digits")
    .required("Pincode is required"),
  alternatePhone: Yup.string()
    .matches(/^[0-9]+$/, "Must be only digits")
    .min(10, "Must be exactly 10 digits")
    .max(10, "Must be exactly 10 digits"),
  landmark: Yup.string()
  .required("Landmark is required"),
});

export const SignupValidation = Yup.object({
  name: Yup.string()
  .required("Full name is required")
  .matches(/^[A-Za-z]+(?: [A-Za-z]+)*$/, "Name can only contain letters")
  .min(2, "Full name must be at least 2 characters")
  .strict(true),

  email: Yup.string()
    .email("Invalid email address")
    .required("Email is required"),

  phone: Yup.string()
    .matches(/^\d{10}$/, "Phone number must be 10 digits")
    .required("Mobile Number is required"),

  password: Yup.string()
    .required("Password is required")
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
      "Password must be at least 8 characters, include one uppercase letter, one lowercase letter, one number, and one special character"
    )
    .test("no-spaces", "Password cannot include spaces", (value) => !/\s/.test(value)),

  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password"), null], "Passwords must match")
    .required("Confirm password is required")
    .test("no-spaces", "Password cannot include spaces", (value) => !/\s/.test(value)),
});


export const addOfferValidationSchema = Yup.object({
  name: Yup.string()
    .trim()
    .required("Offer name is required")
    .trim("Remove the spaces at the start or end of the name")
    .strict(true),
  value: Yup.number()
    .required("Offer value is required")
    .positive("Value must be positive")
    .max(80, "Offer value cannot be more than 80%"),
  endDate: Yup.date()
    .required("End date is required")
    .min(new Date(), "End date must be in the future"),
  targetId: Yup.string()
    .trim()
    .required("Choose a product or category"),
  targetName: Yup.string()
    .trim()
    .required("Choose a product or category")
    .trim("Remove the spaces at the start or end")
    .strict(true),
});

// Coupon form rules. The backend checks the same things (see
// controller/Admin/couponController.js).
const MAX_COUPON_PERCENT = 80;

const isBlank = (value) =>
  value === undefined || value === null || String(value).trim() === "";

// The number typed in a field, or NaN if it's blank or not a number.
const toNumber = (value) => (isBlank(value) ? NaN : Number(value));

export const validateCouponForm = (formData) => {
  const errors = {};
  const code = String(formData.code ?? "").trim();
  const isPercentage = formData.discount_type === "percentage";

  if (!code) {
    errors.code = "Coupon code is required";
  } else if (!/^[A-Z0-9]+$/.test(code)) {
    errors.code = "Coupon code must be in capital letters and numbers only";
  }

  if (isBlank(formData.description)) {
    errors.description = "Description is required";
  }

  const discountValue = toNumber(formData.discount_value);
  if (isBlank(formData.discount_value)) {
    errors.discount_value = "Discount value is required";
  } else if (!Number.isFinite(discountValue) || discountValue <= 0) {
    errors.discount_value = "Discount value must be more than 0";
  } else if (isPercentage && discountValue > MAX_COUPON_PERCENT) {
    errors.discount_value = `Percentage cannot be more than ${MAX_COUPON_PERCENT}`;
  }

  const minPurchase = toNumber(formData.min_purchase_amount);
  if (isBlank(formData.min_purchase_amount)) {
    errors.min_purchase_amount = "Minimum purchase amount is required";
  } else if (!Number.isFinite(minPurchase) || minPurchase <= 0) {
    errors.min_purchase_amount = "Minimum purchase amount must be more than 0";
  } else if (
    !isPercentage &&
    !errors.discount_value &&
    discountValue >= minPurchase
  ) {
    // Keeps the order total above zero.
    errors.discount_value =
      "A fixed discount must be less than the minimum purchase amount";
  }

  // The cap matters for percentage coupons; a fixed coupon may leave it empty.
  // It may be more than the minimum purchase: 50% off a 2000 cart is 1000.
  const maxDiscount = toNumber(formData.max_discount_amount);
  if (isBlank(formData.max_discount_amount)) {
    if (isPercentage) {
      errors.max_discount_amount = "Maximum discount amount is required";
    }
  } else if (!Number.isFinite(maxDiscount) || maxDiscount <= 0) {
    errors.max_discount_amount = "Maximum discount amount must be more than 0";
  }

  // The coupon works until the end of this day in India, so today is allowed.
  const expiration = toStoreDateInput(formData.expiration_date);
  if (isBlank(formData.expiration_date)) {
    errors.expiration_date = "Expiration date is required";
  } else if (!expiration) {
    errors.expiration_date = "Enter a valid date";
  } else if (expiration < storeToday()) {
    errors.expiration_date = "Expiration date cannot be in the past";
  }

  const usageLimit = toNumber(formData.usage_limit);
  if (isBlank(formData.usage_limit)) {
    errors.usage_limit = "Usage limit is required";
  } else if (!Number.isInteger(usageLimit) || usageLimit < 1) {
    errors.usage_limit = "Usage limit must be a whole number of at least 1";
  }

  return errors;
};



// export const validateCouponForm = (formData) => {
//   const errors = {};
  
//   // Validate coupon code (uppercase letters and numbers only)
//   if (!formData.code?.trim()) {
//     errors.code = "Coupon code is required";
//   } else if (!/^[A-Z0-9]+$/.test(formData.code)) {
//     errors.code = "Coupon code must be in capital letters and numbers only";
//   }
  
//   // Validate description
//   if (!formData.description?.trim()) {
//     errors.description = "Description is required";
//   }
  
//   // Validate discount value
//   const discountValue = Number(formData.discount_value);
//   if (!discountValue && discountValue !== 0) {
//     errors.discount_value = "Discount value is required";
//   } else if (
//     formData.discount_type === "percentage" &&
//     (discountValue < 0 || discountValue > 80)
//   ) {
//     errors.discount_value = "Percentage must be between 0 and 80";
//   } else if (discountValue < 0) {
//     errors.discount_value = "Discount value cannot be negative";
//   }
  
//   // Validate minimum purchase amount
//   const minPurchaseAmount = Number(formData.min_purchase_amount);
//   if (!minPurchaseAmount && minPurchaseAmount !== 0) {
//     errors.min_purchase_amount = "Minimum purchase amount is required";
//   } else if (minPurchaseAmount <= 0) {
//     errors.min_purchase_amount = "Minimum purchase amount must be greater than zero";
//   }
  
//   // Validate maximum discount amount
//   const maxDiscountAmount = Number(formData.max_discount_amount);
//   if (!maxDiscountAmount && maxDiscountAmount !== 0) {
//     errors.max_discount_amount = "Maximum discount amount is required";
//   } else if (maxDiscountAmount <= 0) {
//     errors.max_discount_amount = "Maximum discount amount must be greater than zero";
//   } else if (maxDiscountAmount > minPurchaseAmount) {
//     errors.max_discount_amount = "Maximum discount amount cannot exceed minimum purchase amount";
//   }
  
//   // Validate expiration date
//   if (!formData.expiration_date) {
//     errors.expiration_date = "Expiration date is required";
//   } else {
//     const expirationDate = new Date(formData.expiration_date);
//     const currentDate = new Date();
//     currentDate.setHours(0, 0, 0, 0); // Reset time to start of day for fair comparison
//     if (expirationDate < currentDate) {
//       errors.expiration_date = "Expiration date must be in the future";
//     }
//   }
  
//   // Validate usage limit
//   const usageLimit = Number(formData.usage_limit);
//   if (!usageLimit && usageLimit !== 0) {
//     errors.usage_limit = "Usage limit is required";
//   } else if (usageLimit <= 0) {
//     errors.usage_limit = "Usage limit must be greater than zero";
//   }
  
//   return errors;
// };
