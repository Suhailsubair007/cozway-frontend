import axios from "axios";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;

// Error message for a picked image file, or null if it can be used.
export function imageFileError(file) {
  if (!IMAGE_TYPES.includes(file.type)) return "Use a JPG, PNG or WebP image";
  if (file.size > IMAGE_MAX_BYTES) return "Use an image of 10 MB or less";
  return null;
}

// First image file in a drop event, or null.
export const droppedImageFile = (event) =>
  Array.from(event.dataTransfer?.files ?? []).find((file) =>
    file.type.startsWith("image/")
  ) ?? null;

// Uploads one image (Blob/File) to Cloudinary and resolves with its URL.
export async function uploadImage(image) {
  const formData = new FormData();
  formData.append("file", image);
  formData.append("upload_preset", "cozway");
  const response = await axios.post(
    "https://api.cloudinary.com/v1_1/dupo7yv88/image/upload",
    formData
  );
  return response.data.secure_url;
}
