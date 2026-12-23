import { formatCurrency } from "@/utils/format";

// Price after the product's offer: offerPrice is the selling price and the
// offer takes a % off it (same rule as the product page and cart).
export const finalPrice = (product) => {
  const base = Number(product.offerPrice) || 0;
  const percent = Number(product.offer?.offer_value) || 0;
  return percent ? base - (base * percent) / 100 : base;
};

// "₹1,299" for whole rupees, "₹1,869.15" otherwise.
export const formatPrice = (value) =>
  formatCurrency(value, {
    decimals: Number.isInteger(Math.round(value * 100) / 100) ? 0 : 2,
  });

// Products come as full documents (/users/latest, the shop search) or in a
// short form (/users/casual, /users/formal). This gives the card one shape.
export const normalizeProduct = (product) => ({
  id: product._id ?? product.id,
  name: product.name,
  image: product.image ?? product.images?.[0],
  hoverImage: product.images?.[1],
  category: product.category?.name,
  price: Number(product.price) || 0,
  offerPrice: product.offerPrice,
  offer: product.offer,
  totalStock: product.totalStock,
});
