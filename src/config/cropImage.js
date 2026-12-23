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
// with nothing, so callers can tell the admin the crop failed.
export const getCroppedImg = async (imageSrc, crop) => {
  if (!crop || !(crop.width > 0) || !(crop.height > 0)) {
    throw new Error("No crop area selected");
  }

  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas is not supported");
  }

  canvas.width = crop.width;
  canvas.height = crop.height;

  ctx.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    crop.width,
    crop.height
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Could not create the cropped image"));
      }
    }, "image/jpeg");
  });
};
