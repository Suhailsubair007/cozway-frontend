/* eslint-disable react/prop-types */
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Cropper from "react-easy-crop";
import { ImagePlus, Loader2, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import axiosInstance from "@/config/axiosConfig";
import { getCroppedImg } from "@/config/cropImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import FormField, { FieldError } from "@/ReuseComponets/Admin/common/FormField";
import ConfirmDialog from "@/ReuseComponets/Admin/common/ConfirmDialog";
import IconButton from "@/ReuseComponets/Admin/common/IconButton";
import ImageWithFallback from "@/ReuseComponets/Admin/common/ImageWithFallback";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/utils/format";
import {
  DESCRIPTION_MAX,
  FIT_OPTIONS,
  IMAGE_SLOTS,
  IMAGE_TYPES,
  SIZES,
  SLEEVE_OPTIONS,
  imageFileError,
  snapshot,
  validateProduct,
} from "./productFormUtils";

const CROP_ASPECT = 2 / 3;
// Mount the cropper after the dialog's open animation (200ms): react-easy-crop
// measures its box once, and a box that is still scaling gives a wrong crop area.
const CROPPER_DELAY_MS = 220;
// Displayed width of an image tile, for the resized Cloudinary copy.
const TILE_WIDTH = 120;

const slotLabel = (index) => (index === 0 ? "main image" : `image ${index + 1}`);

// Input with a ₹ prefix. Takes the props FormField adds (id, aria-*), so the
// label still points at the real input.
const MoneyInput = forwardRef(function MoneyInput({ className, ...props }, ref) {
  return (
    <div className="relative">
      <span
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground"
        aria-hidden="true"
      >
        ₹
      </span>
      <Input
        ref={ref}
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        className={cn("pl-7 tabular-nums", className)}
        {...props}
      />
    </div>
  );
});

// A Select whose trigger is the FormField control: FormField passes id,
// aria-invalid and aria-describedby, which go on the trigger button so the
// label and error point at it.
const SelectField = forwardRef(function SelectField(
  { value, onValueChange, options, placeholder, disabled, ...triggerProps },
  ref
) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger ref={ref} {...triggerProps}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
});

// Preview for an image slot: an uploaded URL (resized by Cloudinary), or a
// cropped Blob that hasn't been uploaded yet.
function ImagePreview({ image, alt }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const isBlob = image && typeof image !== "string";

  useEffect(() => {
    if (!isBlob) {
      setBlobUrl(null);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(image);
    setBlobUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [image, isBlob]);

  if (isBlob && !blobUrl) return <Skeleton className="h-full w-full rounded-none" />;
  return (
    <ImageWithFallback
      src={isBlob ? blobUrl : image}
      alt={alt}
      width={isBlob ? undefined : TILE_WIDTH}
      className="h-full w-full"
      fallbackLabel="Can't load"
    />
  );
}

function ImageSlot({ index, image, invalid, onPick, onRemove }) {
  const label = slotLabel(index);
  return (
    <div className="space-y-1.5">
      <div
        className={cn(
          "relative aspect-[2/3] overflow-hidden rounded-md border",
          !image && "border-dashed",
          invalid && !image && "border-destructive"
        )}
      >
        {image ? (
          <>
            <ImagePreview image={image} alt={`Product ${label}`} />
            <div className="absolute right-1.5 top-1.5 flex gap-1">
              <IconButton
                label={`Replace ${label}`}
                onClick={onPick}
                className="h-8 w-8 bg-background/90 shadow-sm hover:bg-background"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              </IconButton>
              <IconButton
                label={`Remove ${label}`}
                tone="danger"
                onClick={onRemove}
                className="h-8 w-8 bg-background/90 shadow-sm hover:bg-background"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={onPick}
            aria-label={`Add ${label}`}
            data-invalid={invalid ? "true" : undefined}
            className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-medium">Add</span>
          </button>
        )}
      </div>
      <p
        className={cn(
          "text-center text-xs",
          index === 0 ? "font-medium text-foreground" : "text-muted-foreground"
        )}
      >
        {index === 0 ? "Main image" : `Image ${index + 1}`}
      </p>
    </div>
  );
}

// Crop step for a picked image, in a real dialog (Esc, focus trap, ✕ inside).
function CropDialog({ source, onCancel, onConfirm }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [areaPixels, setAreaPixels] = useState(null);
  const [ready, setReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Every new image starts centred and unzoomed.
  useEffect(() => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setAreaPixels(null);
    setReady(false);
    if (!source) return undefined;
    const timer = setTimeout(() => setReady(true), CROPPER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [source]);

  const handleCropComplete = useCallback((_area, pixels) => {
    setAreaPixels(pixels);
  }, []);

  const handleConfirm = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await onConfirm(areaPixels);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={Boolean(source)}
      onOpenChange={(open) => {
        if (!open && !isSaving) onCancel();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Crop image</DialogTitle>
          <DialogDescription>
            Drag to position the image. Products are shown at 2:3.
          </DialogDescription>
        </DialogHeader>
        <div className="relative h-72 w-full overflow-hidden rounded-md bg-muted sm:h-96">
          {source && ready ? (
            <Cropper
              image={source}
              crop={crop}
              zoom={zoom}
              aspect={CROP_ASPECT}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={handleCropComplete}
            />
          ) : (
            <Skeleton className="h-full w-full" />
          )}
        </div>
        <div className="space-y-3">
          <Label htmlFor="product-crop-zoom">Zoom</Label>
          <Slider
            id="product-crop-zoom"
            min={1}
            max={3}
            step={0.1}
            value={[zoom]}
            onValueChange={(value) => setZoom(value[0])}
          />
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={isSaving || !areaPixels}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            Use image
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SectionCard({ title, description, children }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

// The one product form used by Add product and Edit product, so both pages
// look and behave the same. Validates, crops images and tracks unsaved
// changes; the page does the upload and the API call in onSubmit, which
// gets the values plus setStatus("uploading" | "saving") and returns true
// once the product is saved.
export default function ProductForm({
  mode = "add",
  initialValues,
  onSubmit,
  submitLabel,
}) {
  const navigate = useNavigate();
  const formRef = useRef(null);
  const fileInputRef = useRef(null);
  const pickSlotRef = useRef(null);
  const submittingRef = useRef(false);
  const savedRef = useRef(false);

  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null); // null | "uploading" | "saving"
  const [submitAttempt, setSubmitAttempt] = useState(0);
  const [cropSource, setCropSource] = useState(null);
  const [cropSlot, setCropSlot] = useState(null);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);

  const [categories, setCategories] = useState([]);
  const [categoriesStatus, setCategoriesStatus] = useState("loading");

  const requireStock = mode === "add";
  const isSubmitting = status !== null;
  const initialSnapshot = useMemo(() => snapshot(initialValues), [initialValues]);
  const isDirty = snapshot(values) !== initialSnapshot;

  const fetchCategories = useCallback(async () => {
    setCategoriesStatus("loading");
    try {
      const response = await axiosInstance.get("/admin/categories");
      setCategories(Array.isArray(response.data) ? response.data : []);
      setCategoriesStatus("ready");
    } catch (error) {
      console.error("Error fetching categories:", error);
      setCategoriesStatus("error");
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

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

  // After a failed submit, move focus to the first field with an error.
  useEffect(() => {
    if (!submitAttempt) return;
    const firstInvalid = formRef.current?.querySelector(
      '[aria-invalid="true"], [data-invalid="true"]'
    );
    if (firstInvalid) {
      firstInvalid.scrollIntoView({ block: "center", behavior: "smooth" });
      firstInvalid.focus({ preventScroll: true });
    }
  }, [submitAttempt]);

  // Unlisted categories are hidden, except the one this product already uses.
  const categoryOptions = categories
    .filter(
      (category) =>
        category.is_active !== false || category._id === initialValues.category
    )
    .map((category) => ({
      value: category._id,
      label:
        category.is_active === false ? `${category.name} (unlisted)` : category.name,
    }));

  const clearErrors = (...keys) =>
    setErrors((prev) => {
      if (!keys.some((key) => prev[key])) return prev;
      const next = { ...prev };
      keys.forEach((key) => delete next[key]);
      return next;
    });

  // Re-check one field when the admin leaves it.
  const validateOnBlur = (key) => {
    const result = validateProduct(values, { requireStock });
    setErrors((prev) => {
      const next = { ...prev };
      if (result[key]) next[key] = result[key];
      else delete next[key];
      return next;
    });
  };

  const setField = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (name === "price" || name === "offerPrice") clearErrors("price", "offerPrice");
    else clearErrors(name);
  };

  const handleInput = (event) => setField(event.target.name, event.target.value);

  const setStock = (size, value) => {
    setValues((prev) => ({ ...prev, sizes: { ...prev.sizes, [size]: value } }));
    clearErrors(`sizes.${size}`, "sizes");
  };

  const pickImage = (index) => {
    pickSlotRef.current = index;
    fileInputRef.current?.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    // Clear the input so picking the same file again still opens the cropper.
    event.target.value = "";
    if (!file) return;
    const fileError = imageFileError(file);
    if (fileError) {
      setErrors((prev) => ({ ...prev, images: fileError }));
      return;
    }
    clearErrors("images");
    setCropSlot(pickSlotRef.current);
    setCropSource(URL.createObjectURL(file));
  };

  const closeCropper = () => {
    if (cropSource) URL.revokeObjectURL(cropSource);
    setCropSource(null);
    setCropSlot(null);
  };

  const applyCrop = async (areaPixels) => {
    try {
      const blob = await getCroppedImg(cropSource, areaPixels);
      setValues((prev) => {
        const images = [...prev.images];
        images[cropSlot] = blob;
        return { ...prev, images };
      });
      clearErrors("images");
      closeCropper();
    } catch (error) {
      console.error("Error cropping image:", error);
      toast.error("Couldn't crop the image. Please try again.");
    }
  };

  const removeImage = (index) =>
    setValues((prev) => {
      const images = [...prev.images];
      images[index] = null;
      return { ...prev, images };
    });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const validation = validateProduct(values, { requireStock });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      setSubmitAttempt((count) => count + 1);
      return;
    }

    submittingRef.current = true;
    setStatus("uploading");
    try {
      const saved = await onSubmit(values, { setStatus });
      if (saved) savedRef.current = true;
    } finally {
      submittingRef.current = false;
      setStatus(null);
    }
  };

  const handleCancel = () => {
    if (isDirty) setIsDiscardOpen(true);
    else navigate("/admin/product");
  };

  const totalStock = SIZES.reduce(
    (sum, size) => sum + (Number(values.sizes[size]) || 0),
    0
  );
  const firstEmptySlot = values.images.findIndex((image) => !image);

  const submitText =
    status === "uploading"
      ? "Uploading images…"
      : status === "saving"
        ? "Saving…"
        : submitLabel;

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <SectionCard
            title="Details"
            description="The name and description customers see on the product page."
          >
            <FormField id="product-name" label="Name" required error={errors.name}>
              <Input
                name="name"
                value={values.name}
                onChange={handleInput}
                onBlur={() => validateOnBlur("name")}
                placeholder="e.g. Polo T-Shirt"
                autoComplete="off"
              />
            </FormField>
            <div className="space-y-1">
              <FormField
                id="product-description"
                label="Description"
                required
                error={errors.description}
              >
                <Textarea
                  name="description"
                  value={values.description}
                  onChange={handleInput}
                  onBlur={() => validateOnBlur("description")}
                  placeholder="Material, fit and care details."
                  rows={5}
                  maxLength={DESCRIPTION_MAX}
                />
              </FormField>
              <p className="text-right text-xs tabular-nums text-muted-foreground" aria-live="polite">
                {values.description.length}/{DESCRIPTION_MAX}
              </p>
            </div>
          </SectionCard>

          <SectionCard
            title="Images"
            description="JPG, PNG or WebP, up to 10 MB. Shown at 2:3; the main image is shown first."
          >
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {Array.from({ length: IMAGE_SLOTS }, (_, index) => (
                <ImageSlot
                  key={index}
                  index={index}
                  image={values.images[index]}
                  invalid={Boolean(errors.images) && index === firstEmptySlot}
                  onPick={() => pickImage(index)}
                  onRemove={() => removeImage(index)}
                />
              ))}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept={IMAGE_TYPES.join(",")}
              onChange={handleFileChange}
              className="hidden"
              tabIndex={-1}
              aria-hidden="true"
            />
            <FieldError>{errors.images}</FieldError>
          </SectionCard>

          <SectionCard
            title="Inventory"
            description="Stock for each size. Leave a size empty if you don't sell it."
          >
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {SIZES.map((size) => (
                <FormField
                  key={size}
                  id={`product-stock-${size}`}
                  label={size}
                  error={errors[`sizes.${size}`]}
                >
                  <Input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    placeholder="0"
                    value={values.sizes[size]}
                    onChange={(event) => setStock(size, event.target.value)}
                    onBlur={() => validateOnBlur(`sizes.${size}`)}
                    className="tabular-nums"
                  />
                </FormField>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FieldError>{errors.sizes}</FieldError>
              <p className="ml-auto text-sm text-muted-foreground">
                Total stock{" "}
                <span className="font-medium tabular-nums text-foreground">
                  {formatNumber(totalStock)}
                </span>
              </p>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Pricing" description="Amounts in rupees.">
            <FormField id="product-price" label="Price" required error={errors.price}>
              <MoneyInput
                name="price"
                value={values.price}
                onChange={handleInput}
                onBlur={() => validateOnBlur("price")}
                placeholder="1399"
              />
            </FormField>
            <FormField
              id="product-offer-price"
              label="Offer price"
              required
              hint="Must not be more than the price. Customers pay this price."
              error={errors.offerPrice}
            >
              <MoneyInput
                name="offerPrice"
                value={values.offerPrice}
                onChange={handleInput}
                onBlur={() => validateOnBlur("offerPrice")}
                placeholder="999"
              />
            </FormField>
          </SectionCard>

          <SectionCard
            title="Organization"
            description="Where the product appears and how it's filtered."
          >
            <div className="space-y-2">
              <FormField
                id="product-category"
                label="Category"
                required
                error={errors.category}
              >
                <SelectField
                  value={values.category}
                  onValueChange={(value) => setField("category", value)}
                  disabled={categoriesStatus !== "ready"}
                  placeholder={
                    categoriesStatus === "loading"
                      ? "Loading categories…"
                      : "Choose a category"
                  }
                  options={categoryOptions}
                />
              </FormField>
              {categoriesStatus === "error" && (
                <p
                  className="flex flex-wrap items-center gap-1 text-sm text-destructive"
                  role="alert"
                >
                  Couldn&apos;t load categories.
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto p-0 text-sm"
                    onClick={fetchCategories}
                  >
                    Try again
                  </Button>
                </p>
              )}
              {categoriesStatus === "ready" && categoryOptions.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No listed categories. Add or list one on the Categories page first.
                </p>
              )}
            </div>
            <FormField id="product-fit" label="Fit" required error={errors.fit}>
              <SelectField
                value={values.fit}
                onValueChange={(value) => setField("fit", value)}
                placeholder="Choose a fit"
                options={FIT_OPTIONS}
              />
            </FormField>
            <FormField id="product-sleeve" label="Sleeve" required error={errors.sleeve}>
              <SelectField
                value={values.sleeve}
                onValueChange={(value) => setField("sleeve", value)}
                placeholder="Choose a sleeve type"
                options={SLEEVE_OPTIONS}
              />
            </FormField>
          </SectionCard>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Fields marked <span className="text-destructive">*</span> are required.
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {submitText}
            </Button>
          </div>
        </CardContent>
      </Card>

      <CropDialog source={cropSource} onCancel={closeCropper} onConfirm={applyCrop} />

      <ConfirmDialog
        open={isDiscardOpen}
        onOpenChange={setIsDiscardOpen}
        title="Discard unsaved changes?"
        description={
          mode === "add"
            ? "This product hasn't been added yet. Your changes will be lost."
            : "Your changes to this product won't be saved."
        }
        confirmLabel="Discard changes"
        destructive
        onConfirm={() => {
          setIsDiscardOpen(false);
          navigate("/admin/product");
        }}
      />
    </form>
  );
}
