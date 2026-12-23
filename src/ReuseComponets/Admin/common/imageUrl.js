// Product and banner images are full-size Cloudinary uploads (often 1500px+).
// For a thumbnail, ask Cloudinary for a copy at twice the displayed width, in
// the best format the browser supports. Other URLs are returned unchanged.
export function sizedImageUrl(src, width) {
  if (!src || typeof src !== "string") return "";
  if (!width || !src.includes("res.cloudinary.com") || !src.includes("/upload/")) {
    return src;
  }
  // Already transformed (e.g. "/upload/w_256,…/"): leave it alone.
  if (/\/upload\/[a-z]{1,2}_[^/]*\//.test(src)) return src;
  const pixels = Math.round(width * 2);
  return src.replace("/upload/", `/upload/w_${pixels},c_limit,f_auto,q_auto/`);
}
