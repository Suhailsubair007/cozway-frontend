/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { notify } from "@/lib/notify";
import { ImageIcon, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardFooter,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import ConfirmDialog from "@/ReuseComponets/Admin/common/ConfirmDialog";
import FormField from "@/ReuseComponets/Admin/common/FormField";
import ImageWithFallback from "@/ReuseComponets/Admin/common/ImageWithFallback";
import { EmptyState, ErrorState } from "@/ReuseComponets/Admin/common/States";
import { cn } from "@/lib/utils";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const EMPTY_FORM = { heading: "", subHeading: "", description: "" };

// Field ids, in screen order: the first invalid one gets focus on submit.
const FIELD_IDS = {
  image: "banner-image",
  heading: "banner-heading",
  subHeading: "banner-subheading",
  description: "banner-description",
};

const formatFileSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

// Problem with a chosen file, or null when it can be used.
const imageProblem = (file) => {
  if (!ACCEPTED_TYPES.includes(file.type)) return "Choose a JPG, PNG or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) {
    return `This image is ${formatFileSize(file.size)}. Choose one up to 5 MB.`;
  }
  return null;
};

const validateBanner = (image, form) => {
  const errors = {};
  if (!image) errors.image = "Choose an image for the banner.";
  if (!form.heading.trim()) errors.heading = "Heading is required";
  if (!form.subHeading.trim()) errors.subHeading = "Subheading is required";
  if (!form.description.trim()) errors.description = "Description is required";
  return errors;
};

const uploadImageToCloudinary = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", "cozway");

  const response = await axios.post(
    "https://api.cloudinary.com/v1_1/dupo7yv88/image/upload",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
      withCredentials: false,
    }
  );
  return response.data.secure_url;
};

function AddBannerDialog({ open, onOpenChange, onBannerAdded }) {
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const fileInputRef = useRef(null);

  // A fresh, empty form every time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setImage(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setSubmitted(false);
    setIsDragging(false);
  }, [open]);

  // Local preview of the chosen file; the object URL is released when the
  // file changes or the dialog unmounts.
  useEffect(() => {
    if (!image) {
      setPreviewUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const revalidate = (nextImage, nextForm) => {
    if (submitted) setErrors(validateBanner(nextImage, nextForm));
  };

  const chooseFile = (file) => {
    if (!file) return;
    const problem = imageProblem(file);
    if (problem) {
      setErrors((previous) => ({ ...previous, image: problem }));
      return;
    }
    setImage(file);
    setErrors((previous) => ({ ...previous, image: undefined }));
    revalidate(file, form);
  };

  const handleFileInput = (event) => {
    chooseFile(event.target.files?.[0]);
    // Lets the same file be picked again after "Remove".
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    chooseFile(event.dataTransfer.files?.[0]);
  };

  const removeImage = () => {
    setImage(null);
    revalidate(null, form);
  };

  const handleChange = (event) => {
    const next = { ...form, [event.target.name]: event.target.value };
    setForm(next);
    revalidate(image, next);
  };

  const handleOpenChange = (next) => {
    if (submittingRef.current) return;
    onOpenChange(next);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const validationErrors = validateBanner(image, form);
    setErrors(validationErrors);
    setSubmitted(true);

    const firstInvalid = Object.keys(FIELD_IDS).find((field) => validationErrors[field]);
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      let imageUrl;
      try {
        imageUrl = await uploadImageToCloudinary(image);
      } catch (error) {
        console.error("Error uploading image:", error);
        notify.error("Couldn't upload the image. Check your connection and try again.");
        return;
      }

      await axiosInstance.post("/admin/banner", {
        heading: form.heading.trim(),
        subHeading: form.subHeading.trim(),
        description: form.description.trim(),
        image: imageUrl,
      });
      notify.success("Banner added");
      onBannerAdded();
      onOpenChange(false);
    } catch (error) {
      console.error("Error adding banner:", error);
      notify.error(error.response?.data?.message || "Couldn't add the banner. Try again.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add banner</DialogTitle>
          <DialogDescription>Shown in the hero slider on the store&apos;s home page.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <fieldset className="space-y-4" disabled={isSubmitting}>
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_TYPES.join(",")}
              onChange={handleFileInput}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
            />
            <FormField
              id={FIELD_IDS.image}
              label="Image"
              required
              hint="JPG, PNG or WebP, up to 5 MB. Recommended 1600 × 900 (16:9)."
              error={errors.image}
            >
              {image ? (
                <div className="space-y-3 rounded-md border p-3" tabIndex={-1}>
                  <ImageWithFallback
                    src={previewUrl}
                    alt="Preview of the chosen banner image"
                    className="aspect-[16/9] w-full rounded-md"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium" title={image.name}>
                        {image.name}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {formatFileSize(image.size)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Replace
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive transition-colors hover:bg-destructive/10 hover:text-destructive"
                        onClick={removeImage}
                      >
                        <X className="mr-1 h-4 w-4" aria-hidden="true" />
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={cn(
                    "flex w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed px-4 py-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    isDragging ? "border-primary bg-accent" : "hover:bg-accent/50"
                  )}
                >
                  <Upload className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                  <span className="text-sm">
                    <span className="font-medium">Click to choose</span> or drag an image here
                  </span>
                </button>
              )}
            </FormField>

            <FormField
              id={FIELD_IDS.heading}
              label="Heading"
              required
              error={errors.heading}
            >
              <Input
                name="heading"
                value={form.heading}
                onChange={handleChange}
                placeholder="New winter collection"
              />
            </FormField>

            <FormField
              id={FIELD_IDS.subHeading}
              label="Subheading"
              required
              error={errors.subHeading}
            >
              <Input
                name="subHeading"
                value={form.subHeading}
                onChange={handleChange}
                placeholder="Up to 40% off"
              />
            </FormField>

            <FormField
              id={FIELD_IDS.description}
              label="Description"
              required
              error={errors.description}
            >
              <Textarea
                name="description"
                rows={3}
                value={form.description}
                onChange={handleChange}
                placeholder="A short line under the heading"
              />
            </FormField>
          </fieldset>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {isSubmitting ? "Adding…" : "Add banner"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BannerCardSkeleton() {
  return (
    <Card className="overflow-hidden" aria-hidden="true">
      <Skeleton className="aspect-[16/9] w-full rounded-none" />
      <CardContent className="space-y-2 p-4">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-full" />
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Skeleton className="h-9 w-24" />
      </CardFooter>
    </Card>
  );
}

export default function Banner() {
  const [banners, setBanners] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | error | ready
  const [isAddOpen, setIsAddOpen] = useState(false);
  // The banner stays set while the dialog closes, so its name doesn't blank out.
  const [bannerToDelete, setBannerToDelete] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // `silent` refreshes after a change without swapping the grid for skeletons.
  const fetchBanners = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setStatus("loading");
    try {
      const response = await axiosInstance.get("/admin/banner");
      setBanners(response.data.data ?? []);
      setStatus("ready");
    } catch (error) {
      console.error("Error fetching banners:", error);
      if (silent) {
        notify.error(error.response?.data?.message || "Couldn't refresh the banners.");
      } else {
        setStatus("error");
      }
    }
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const openDelete = (banner) => {
    setBannerToDelete(banner);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!bannerToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await axiosInstance.delete(`/admin/banner/${bannerToDelete._id}`);
      notify.success("Banner deleted");
      setIsDeleteOpen(false);
      fetchBanners({ silent: true });
    } catch (error) {
      console.error("Error deleting banner:", error);
      notify.error(error.response?.data?.message || "Couldn't delete the banner. Try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const addButton = (
    <Button onClick={() => setIsAddOpen(true)}>
      <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
      Add banner
    </Button>
  );

  const renderContent = () => {
    if (status === "loading") {
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading banners">
          {Array.from({ length: 3 }, (_, index) => (
            <BannerCardSkeleton key={index} />
          ))}
        </div>
      );
    }

    if (status === "error") {
      return (
        <Card>
          <ErrorState
            className="border-0"
            title="Couldn't load banners"
            onRetry={() => fetchBanners()}
          />
        </Card>
      );
    }

    if (banners.length === 0) {
      return (
        <Card>
          <EmptyState
            className="border-0"
            icon={ImageIcon}
            title="No banners yet"
            description="Banners appear in the hero slider on the store's home page."
            action={addButton}
          />
        </Card>
      );
    }

    return (
      <div className="grid gap-4 animate-in fade-in-0 duration-300 motion-reduce:animate-none sm:grid-cols-2 lg:grid-cols-3">
        {banners.map((banner) => (
          <Card key={banner._id} className="flex flex-col overflow-hidden">
            <ImageWithFallback
              src={banner.image}
              alt={banner.heading}
              width={400}
              className="aspect-[16/9] w-full"
              fallbackLabel="No image"
            />
            <CardContent className="flex-1 space-y-1 p-4">
              <CardTitle className="line-clamp-1 text-base font-semibold" title={banner.heading}>
                {banner.heading}
              </CardTitle>
              <p className="line-clamp-1 text-sm text-muted-foreground" title={banner.subHeading}>
                {banner.subHeading}
              </p>
              <p className="line-clamp-2 text-sm text-muted-foreground">{banner.description}</p>
            </CardContent>
            <CardFooter className="p-4 pt-0">
              <Button
                variant="outline"
                size="sm"
                className="text-destructive transition-colors hover:bg-destructive/10 hover:text-destructive"
                onClick={() => openDelete(banner)}
              >
                <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                Delete
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Banners"
        description="Slides shown in the hero section of the store's home page."
        actions={addButton}
      />

      {renderContent()}

      <AddBannerDialog
        open={isAddOpen}
        onOpenChange={setIsAddOpen}
        onBannerAdded={() => fetchBanners({ silent: true })}
      />

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title={`Delete banner "${bannerToDelete?.heading ?? ""}"?`}
        description="It will be removed from the store's home page. This can't be undone."
        confirmLabel={isDeleting ? "Deleting…" : "Delete banner"}
        destructive
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
