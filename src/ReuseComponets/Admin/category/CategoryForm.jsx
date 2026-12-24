/* eslint-disable react/prop-types */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import {
  BadgePercent,
  Eye,
  FileText,
  ImagePlus,
  Info,
  Layers,
  Loader2,
  RefreshCw,
  TriangleAlert,
  X,
} from "lucide-react";
import { notify } from "@/lib/notify";
import { getCroppedImg } from "@/config/cropImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import FormField, { FieldError } from "@/ReuseComponets/Admin/common/FormField";
import ConfirmDialog from "@/ReuseComponets/Admin/common/ConfirmDialog";
import IconButton from "@/ReuseComponets/Admin/common/IconButton";
import ImageCropDialog from "@/ReuseComponets/Admin/common/ImageCropDialog";
import ImageWithFallback from "@/ReuseComponets/Admin/common/ImageWithFallback";
import StatusBadge from "@/ReuseComponets/Admin/common/StatusBadge";
import {
  IMAGE_TYPES,
  droppedImageFile,
  imageFileError,
  uploadImage,
} from "@/ReuseComponets/Admin/common/uploadImage";
import { cn } from "@/lib/utils";
import { formatDate, formatNumber } from "@/utils/format";
import { homeSectionFor } from "@/utils/productOptions";
import {
  CATEGORY_DESCRIPTION_MAX,
  categorySchema,
  errorMessage,
} from "./categorySchema";

const COVER_ASPECT = 3 / 4;

const snapshot = (values) =>
  JSON.stringify({
    name: values.name,
    description: values.description,
    image: values.image && typeof values.image !== "string" ? "new-image" : values.image,
  });

// Object URL for a cropped Blob, or the URL itself.
function useImageSrc(image) {
  const [blobUrl, setBlobUrl] = useState(null);
  const isBlob = image && typeof image !== "string";
  useEffect(() => {
    if (!isBlob) {
      setBlobUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(image);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image, isBlob]);
  return { src: isBlob ? blobUrl : image, isBlob };
}

function SectionCard({ icon: Icon, title, description, children }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start gap-3 space-y-0">
        {Icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
      </CardHeader>
      <CardContent className="space-y-5">{children}</CardContent>
    </Card>
  );
}

function CoverImage({ image, alt, width }) {
  const { src, isBlob } = useImageSrc(image);
  if (isBlob && !src) return <Skeleton className="h-full w-full rounded-none" />;
  return (
    <ImageWithFallback
      src={src}
      alt={alt}
      width={isBlob ? undefined : width}
      className="h-full w-full"
    />
  );
}

// The category as a 3:4 tile with its name over the image.
function CategoryTile({ values }) {
  const name = values.name.trim();
  const description = values.description.trim();
  return (
    <div className="rounded-lg bg-muted/50 p-4">
      <div className="relative mx-auto aspect-[3/4] w-full max-w-[220px] overflow-hidden rounded-lg border bg-muted shadow-sm">
        {values.image ? (
          <CoverImage image={values.image} alt="Cover image preview" width={220} />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Layers className="h-8 w-8" aria-hidden="true" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3 pt-10 text-white">
          <p className="font-display text-lg font-semibold leading-tight">
            {name || "Category name"}
          </p>
          {description && (
            <p className="mt-1 line-clamp-2 text-xs text-white/80">{description}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

// Add and Edit category share this form. onSave(payload) does the API call
// and throws the axios error on failure; the form uploads the cover image
// first and shows 400 messages on the right field.
export default function CategoryForm({
  mode = "add",
  initialValues,
  category,
  onSave,
  submitLabel,
}) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const savedRef = useRef(false);
  const submittingRef = useRef(false);
  const [status, setStatus] = useState(null); // null | "uploading" | "saving"
  const [cropSource, setCropSource] = useState(null);
  const [imageError, setImageError] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);

  const formik = useFormik({
    initialValues,
    validationSchema: categorySchema,
    onSubmit: async (values, { setFieldError }) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      try {
        let image = values.image;
        if (image && typeof image !== "string") {
          setStatus("uploading");
          try {
            image = await uploadImage(image);
          } catch (error) {
            console.error("Error uploading cover image:", error);
            notify.error("The cover image failed to upload. Please try again.");
            return;
          }
        }

        setStatus("saving");
        await onSave({
          name: values.name.trim(),
          description: values.description.trim(),
          image: image || null,
        });
        savedRef.current = true;
      } catch (error) {
        console.error("Error saving category:", error);
        const message = errorMessage(error, "Couldn't save the category. Please try again.");
        if (error.response?.status === 400 && /description/i.test(message)) {
          setFieldError("description", message);
        } else if (error.response?.status === 400 && !/image/i.test(message)) {
          setFieldError("name", message);
        } else {
          notify.error(message);
        }
      } finally {
        submittingRef.current = false;
        setStatus(null);
      }
    },
  });

  const { values } = formik;
  const isSubmitting = status !== null;
  const initialSnapshot = useMemo(() => snapshot(initialValues), [initialValues]);
  const isDirty = snapshot(values) !== initialSnapshot;

  const errorFor = (field) =>
    formik.touched[field] || formik.submitCount > 0 ? formik.errors[field] : undefined;

  // Warn before closing or reloading the tab with unsaved changes.
  useEffect(() => {
    if (!isDirty) return undefined;
    const warn = (event) => {
      if (savedRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  // After a submit that fails validation, focus the first field with an error.
  useEffect(() => {
    if (formik.isSubmitting || !formik.submitCount || formik.isValid) return;
    const field = ["name", "description"].find((key) => formik.errors[key]);
    if (field) document.getElementById(`category-${field}`)?.focus();
    // Only when a submit attempt ends, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formik.isSubmitting]);

  const openCropper = (file) => {
    const fileError = imageFileError(file);
    if (fileError) {
      setImageError(fileError);
      return;
    }
    setImageError(null);
    setCropSource(URL.createObjectURL(file));
  };

  const closeCropper = () => {
    if (cropSource) URL.revokeObjectURL(cropSource);
    setCropSource(null);
  };

  const applyCrop = async (areaPixels) => {
    try {
      const blob = await getCroppedImg(cropSource, areaPixels, { maxEdge: 1600 });
      formik.setFieldValue("image", blob);
      closeCropper();
    } catch (error) {
      console.error("Error cropping image:", error);
      notify.error("Couldn't crop the image. Please try again.");
    }
  };

  const handleCancel = () => {
    if (isDirty) setIsDiscardOpen(true);
    else navigate("/admin/categories");
  };

  const homeSection = homeSectionFor(values.name);
  const originalHomeSection = mode === "edit" ? homeSectionFor(initialValues.name) : null;
  const losesHomeSection = originalHomeSection && originalHomeSection !== homeSection;
  const stats = category?.stats;
  const offer = category?.offer;

  const submitText =
    status === "uploading" ? "Uploading image…" : status === "saving" ? "Saving…" : submitLabel;

  return (
    <form onSubmit={formik.handleSubmit} noValidate className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <SectionCard
            icon={FileText}
            title="Category details"
            description="Shown in the shop filters and on category tiles."
          >
            <FormField
              id="category-name"
              label="Name"
              required
              hint="Short and clear, e.g. Formal, Casual, Party or Resort."
              error={errorFor("name")}
            >
              <Input
                name="name"
                value={values.name}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="e.g. Formal"
                autoComplete="off"
              />
            </FormField>
            {homeSection && !losesHomeSection && (
              <p className="flex gap-2 rounded-md bg-info/10 px-3 py-2 text-sm text-info">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                The first 4 shirts in this category fill the home page&apos;s{" "}
                {homeSection} section.
              </p>
            )}
            {losesHomeSection && (
              <p className="flex gap-2 rounded-md bg-warning/10 px-3 py-2 text-sm text-warning">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                The home page&apos;s {originalHomeSection} section only shows a category
                named &quot;{initialValues.name}&quot;. Renaming it leaves that section
                empty.
              </p>
            )}
            <div className="space-y-1">
              <FormField
                id="category-description"
                label="Description"
                required
                hint="One sentence on what kind of shirts belong here."
                error={errorFor("description")}
              >
                <Textarea
                  name="description"
                  value={values.description}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="e.g. Office and occasion shirts in poplin, twill and dobby weaves."
                  rows={3}
                  maxLength={CATEGORY_DESCRIPTION_MAX}
                />
              </FormField>
              <p className="text-right text-xs tabular-nums text-muted-foreground" aria-live="polite">
                {values.description.length}/{CATEGORY_DESCRIPTION_MAX}
              </p>
            </div>
          </SectionCard>

          <SectionCard
            icon={ImagePlus}
            title="Cover image"
            description="Optional. A 3:4 portrait photo that represents the collection. JPG, PNG or WebP, up to 10 MB."
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsDragOver(false);
                  const file = droppedImageFile(event);
                  if (file) openCropper(file);
                }}
                className={cn(
                  "relative aspect-[3/4] w-40 shrink-0 overflow-hidden rounded-lg border bg-muted/30 transition-colors",
                  !values.image && "border-dashed",
                  isDragOver && "border-primary bg-primary/5 ring-2 ring-primary/30"
                )}
              >
                {values.image ? (
                  <>
                    <CoverImage image={values.image} alt="Category cover" width={160} />
                    <div className="absolute right-1.5 top-1.5 flex flex-col gap-1">
                      <IconButton
                        label="Replace cover image"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-7 w-7 bg-background/90 shadow-sm hover:bg-background"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label="Remove cover image"
                        tone="danger"
                        onClick={() => formik.setFieldValue("image", null)}
                        className="h-7 w-7 bg-background/90 shadow-sm hover:bg-background"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </IconButton>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-full w-full flex-col items-center justify-center gap-1.5 p-3 text-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <ImagePlus className="h-6 w-6" aria-hidden="true" />
                    <span className="text-sm font-medium">Add cover</span>
                    <span className="text-xs">or drop an image here</span>
                  </button>
                )}
              </div>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li>Use a model wearing a shirt from this collection.</li>
                <li>Keep the face and shirt in the upper two-thirds; the name sits at the bottom.</li>
                <li>Plain or softly blurred backgrounds read best.</li>
              </ul>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept={IMAGE_TYPES.join(",")}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) openCropper(file);
              }}
              className="hidden"
              tabIndex={-1}
              aria-hidden="true"
            />
            <FieldError>{imageError}</FieldError>
          </SectionCard>
        </div>

        <div className="space-y-6 lg:sticky lg:top-20">
          <SectionCard icon={Eye} title="Preview" description="How the category tile looks.">
            <CategoryTile values={values} />
          </SectionCard>

          {mode === "edit" && category && (
            <SectionCard icon={Layers} title="At a glance">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Status</span>
                <StatusBadge status={category.is_active ? "listed" : "unlisted"} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Stat
                  label="Products"
                  value={formatNumber(stats?.products ?? 0)}
                  sub={`${formatNumber(stats?.listedProducts ?? 0)} listed`}
                />
                <Stat
                  label="Units in stock"
                  value={formatNumber(stats?.totalStock ?? 0)}
                />
              </div>
              <div className="rounded-md border p-3">
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <BadgePercent className="h-3.5 w-3.5" aria-hidden="true" />
                  Category offer
                </p>
                {offer ? (
                  <>
                    <p className="mt-1 font-medium">
                      {offer.name}{" "}
                      <span className="text-success">· {offer.offer_value}% off</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Ends {formatDate(offer.end_date)}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-sm">
                    No offer.{" "}
                    <Link to="/admin/offers" className="font-medium text-primary underline-offset-4 hover:underline">
                      Add one
                    </Link>
                  </p>
                )}
              </div>
              {category.createdAt && (
                <p className="text-xs text-muted-foreground">
                  Created {formatDate(category.createdAt)}
                </p>
              )}
            </SectionCard>
          )}
        </div>
      </div>

      <Card className="sticky bottom-4 z-20 shadow-lg">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            {isDirty ? (
              <>
                <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
                Unsaved changes
              </>
            ) : (
              <>
                Fields marked <span className="text-destructive">*</span> are required.
              </>
            )}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button type="button" variant="outline" onClick={handleCancel} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="min-w-[9rem]">
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitText}
            </Button>
          </div>
        </CardContent>
      </Card>

      <ImageCropDialog
        source={cropSource}
        aspect={COVER_ASPECT}
        title="Crop cover image"
        description="Drag to position the photo. Category tiles are shown at 3:4."
        onCancel={closeCropper}
        onConfirm={applyCrop}
      />

      <ConfirmDialog
        open={isDiscardOpen}
        onOpenChange={setIsDiscardOpen}
        title="Discard unsaved changes?"
        description={
          mode === "add"
            ? "This category hasn't been added yet. Your changes will be lost."
            : "Your changes to this category won't be saved."
        }
        confirmLabel="Discard changes"
        destructive
        onConfirm={() => {
          setIsDiscardOpen(false);
          navigate("/admin/categories");
        }}
      />
    </form>
  );
}
