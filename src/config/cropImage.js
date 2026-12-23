const createImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", () =>
      reject(new Error("Could not load the image"))
    );
    image.setAttribute("crossOrigin", "anonymous");
    image.src = url;
  });

// Cuts the crop area (in pixels, from react-easy-crop's onCropComplete) out of
// the image and resolves with it as a JPEG Blob. Rejects instead of resolving
// with nothing, so callers can tell the admin the crop failed. The longer side
// is scaled down to `maxEdge` so phone photos upload quickly.
export const getCroppedImg = async (
  imageSrc,
  crop,
  { maxEdge = 2000, quality = 0.9 } = {}
) => {
  if (!crop || !(crop.width > 0) || !(crop.height > 0)) {
    throw new Error("No crop area selected");
  }

  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas is not supported");
  }

  const scale = Math.min(1, maxEdge / Math.max(crop.width, crop.height));
  canvas.width = Math.round(crop.width * scale);
  canvas.height = Math.round(crop.height * scale);
  ctx.imageSmoothingQuality = "high";

  ctx.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    canvas.width,
    canvas.height
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Could not create the cropped image"));
      }
    }, "image/jpeg", quality);
  });
};
