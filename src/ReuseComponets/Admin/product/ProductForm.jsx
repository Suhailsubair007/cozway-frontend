/* eslint-disable react/prop-types */
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  FileText,
  ImagePlus,
  Images,
  IndianRupee,
  Layers,
  Loader2,
  RefreshCw,
  Ruler,
  Shirt,
  Star,
  X,
} from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import FormField, { FieldError } from "@/ReuseComponets/Admin/common/FormField";
import ChoiceChips from "@/ReuseComponets/Admin/common/ChoiceChips";
import ConfirmDialog from "@/ReuseComponets/Admin/common/ConfirmDialog";
import IconButton from "@/ReuseComponets/Admin/common/IconButton";
import ImageCropDialog from "@/ReuseComponets/Admin/common/ImageCropDialog";
import ImageWithFallback from "@/ReuseComponets/Admin/common/ImageWithFallback";
import {
  IMAGE_TYPES,
  droppedImageFile,
  imageFileError,
} from "@/ReuseComponets/Admin/common/uploadImage";
import { cn } from "@/lib/utils";
import { formatCurrency, formatNumber } from "@/utils/format";
import {
  COLLAR_OPTIONS,
  COLOR_OPTIONS,
  FABRIC_OPTIONS,
  FIT_OPTIONS,
  PATTERN_OPTIONS,
  SIZES,
  SLEEVE_OPTIONS,
  colorSwatch,
  homeSectionFor,
  optionLabel,
} from "@/utils/productOptions";
import {
  CARE_MAX,
  DESCRIPTION_MAX,
  IMAGES_REQUIRED,
  IMAGE_SLOTS,
  STANDARD_CARE,
  countImages,
  discountOf,
  snapshot,
  validateProduct,
} from "./productFormUtils";

const CROP_ASPECT = 2 / 3;
// Displayed width of an image tile, for the resized Cloudinary copy.
const TILE_WIDTH = 160;
const PHOTO_TIPS = ["Front on a model", "Back or side", "Collar or fabric close-up", "Flat lay or full look"];

const slotName = (index) => (index === 0 ? "cover photo" : `photo ${index + 1}`);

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

// Preview for an image: an uploaded URL (resized by Cloudinary), or a cropped
// Blob that hasn't been uploaded yet.
function ImagePreview({ image, alt, width = TILE_WIDTH }) {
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
      width={isBlob ? undefined : width}
      className="h-full w-full"
      fallbackLabel="Can't load"
    />
  );
}

function SectionCard({ icon: Icon, title, description, aside, children }) {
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
        {aside}
      </CardHeader>
      <CardContent className="space-y-5">{children}</CardContent>
    </Card>
  );
}

function PhotoSlot({ index, image, invalid, onPick, onRemove, onMakeCover, onDropFile }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const name = slotName(index);
  const isCover = index === 0;
  const isRequired = index < IMAGES_REQUIRED;

  const dropProps = {
    onDragOver: (event) => {
      event.preventDefault();
      setIsDragOver(true);
    },
    onDragLeave: () => setIsDragOver(false),
    onDrop: (event) => {
      event.preventDefault();
      setIsDragOver(false);
      onDropFile(event);
    },
  };

  return (
    <div className="space-y-1.5">
      <div
        {...dropProps}
        className={cn(
          "group relative aspect-[2/3] overflow-hidden rounded-lg border bg-muted/30 transition-colors",
          !image && "border-dashed",
          invalid && !image && "border-destructive bg-destructive/5",
          isDragOver && "border-primary bg-primary/5 ring-2 ring-primary/30"
        )}
      >
        {image ? (
          <>
            <ImagePreview image={image} alt={`Product ${name}`} />
            {isCover && (
              <span className="absolute left-1.5 top-1.5 rounded bg-background/90 px-1.5 py-0.5 text-[11px] font-semibold shadow-sm">
                Cover
              </span>
            )}
            <div className="absolute right-1.5 top-1.5 flex flex-col gap-1">
              <IconButton
                label={`Replace ${name}`}
                onClick={onPick}
                className="h-7 w-7 bg-background/90 shadow-sm hover:bg-background"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
              <IconButton
                label={`Remove ${name}`}
                tone="danger"
                onClick={onRemove}
                className="h-7 w-7 bg-background/90 shadow-sm hover:bg-background"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
              {!isCover && (
                <IconButton
                  label="Make this the cover photo"
                  onClick={onMakeCover}
                  className="h-7 w-7 bg-background/90 shadow-sm hover:bg-background"
                >
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                </IconButton>
              )}
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={onPick}
            aria-label={`Add ${name}`}
            data-invalid={invalid ? "true" : undefined}
            className="flex h-full w-full flex-col items-center justify-center gap-1.5 p-2 text-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-medium">{isCover ? "Add cover" : "Add photo"}</span>
            <span className="hidden text-[11px] leading-tight sm:block">or drop here</span>
          </button>
        )}
      </div>
      <p className="text-center text-xs">
        <span className={cn(isCover ? "font-medium text-foreground" : "text-muted-foreground")}>
          {isCover ? "Cover" : `Photo ${index + 1}`}
        </span>
        <span className={cn("ml-1", isRequired ? "text-muted-foreground" : "text-muted-foreground/70")}>
          · {isRequired ? "Required" : "Optional"}
        </span>
      </p>
    </div>
  );
}

// How the product will look in the shop grid, updated as the admin types.
function ShopPreview({ values, categoryName }) {
  const cover = values.images.find(Boolean) ?? null;
  const discount = discountOf(values.price, values.offerPrice);
  const selling = Number(values.offerPrice) > 0 ? Number(values.offerPrice) : Number(values.price);
  const swatch = colorSwatch(values.color);
  const details = [
    values.fabric && optionLabel(FABRIC_OPTIONS, values.fabric),
    values.fit && `${optionLabel(FIT_OPTIONS, values.fit)} fit`,
    values.sleeve && optionLabel(SLEEVE_OPTIONS, values.sleeve),
  ].filter(Boolean);

  return (
    <div className="rounded-lg bg-muted/50 p-4">
      <div className="mx-auto w-full max-w-[220px] overflow-hidden rounded-lg border bg-background shadow-sm">
        <div className="relative aspect-[2/3] bg-muted">
          {cover ? (
            <ImagePreview image={cover} alt="Cover photo preview" width={220} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
              <Shirt className="h-8 w-8" aria-hidden="true" />
              <span className="text-xs">Cover photo</span>
            </div>
          )}
          {discount && (
            <span className="absolute left-2 top-2 rounded bg-success px-1.5 py-0.5 text-[11px] font-semibold text-success-foreground">
              {discount.percent}% off
            </span>
          )}
        </div>
        <div className="space-y-1.5 p-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {categoryName || "Category"}
          </p>
          <p className={cn("line-clamp-2 text-sm font-medium leading-snug", !values.name.trim() && "text-muted-foreground")}>
            {values.name.trim() || "Product name"}
          </p>
          <div className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
            <span className="text-sm font-semibold">
              {selling > 0 ? formatCurrency(selling) : "₹—"}
            </span>
            {discount && (
              <span className="text-xs text-muted-foreground line-through">
                {formatCurrency(Number(values.price))}
              </span>
            )}
          </div>
          {(swatch || details.length > 0) && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {swatch && (
                <span
                  className="inline-block h-3 w-3 shrink-0 rounded-full border"
                  style={{ background: swatch }}
                  aria-hidden="true"
                />
              )}
              <span className="line-clamp-1">
                {[values.color && optionLabel(COLOR_OPTIONS, values.color), ...details].filter(Boolean).join(" · ")}
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// The one product form used by Add product and Edit product, so both pages
// look and behave the same. Validates, crops images and tracks unsaved
// changes; the page does the upload and the API call in onSubmit, which gets
// the values plus { setStatus("uploading" | "saving"), onUploadProgress(done,
// total) } and returns true once the product is saved.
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
  const [uploadProgress, setUploadProgress] = useState(null); // { done, total }
  const [submitAttempt, setSubmitAttempt] = useState(0);
  const [cropSource, setCropSource] = useState(null);
  const [cropSlot, setCropSlot] = useState(null);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);
  const [bulkStock, setBulkStock] = useState("");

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
  const selectedCategory = categories.find((category) => category._id === values.category);
  const homeSection = homeSectionFor(selectedCategory?.name);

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

  const applyBulkStock = () => {
    const stock = bulkStock.trim();
    if (!/^\d+$/.test(stock)) return;
    setValues((prev) => ({
      ...prev,
      sizes: Object.fromEntries(SIZES.map((size) => [size, stock])),
    }));
    clearErrors("sizes", ...SIZES.map((size) => `sizes.${size}`));
  };

  const pickImage = (index) => {
    pickSlotRef.current = index;
    fileInputRef.current?.click();
  };

  const openCropper = (file, index) => {
    const fileError = imageFileError(file);
    if (fileError) {
      setErrors((prev) => ({ ...prev, images: fileError }));
      return;
    }
    clearErrors("images");
    setCropSlot(index);
    setCropSource(URL.createObjectURL(file));
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    // Clear the input so picking the same file again still opens the cropper.
    event.target.value = "";
    if (file) openCropper(file, pickSlotRef.current);
  };

  const handleDropFile = (index) => (event) => {
    const file = droppedImageFile(event);
    if (file) openCropper(file, index);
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
      notify.error("Couldn't crop the image. Please try again.");
    }
  };

  const updateImages = (change) =>
    setValues((prev) => {
      const images = [...prev.images];
      change(images);
      return { ...prev, images };
    });

  const removeImage = (index) =>
    updateImages((images) => {
      images[index] = null;
    });

  const makeCover = (index) =>
    updateImages((images) => {
      [images[0], images[index]] = [images[index], images[0]];
    });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const validation = validateProduct(values, { requireStock });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      setSubmitAttempt((count) => count + 1);
      notify.error("Some details are missing. Check the highlighted fields.");
      return;
    }

    submittingRef.current = true;
    setStatus("uploading");
    try {
      const saved = await onSubmit(values, {
        setStatus,
        onUploadProgress: (done, total) => setUploadProgress({ done, total }),
      });
      if (saved) savedRef.current = true;
    } finally {
      submittingRef.current = false;
      setStatus(null);
      setUploadProgress(null);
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
  const sizesInStock = SIZES.filter((size) => Number(values.sizes[size]) > 0).length;
  const imageCount = countImages(values.images);
  const firstMissingSlot = values.images.findIndex((image) => !image);
  const discount = discountOf(values.price, values.offerPrice);

  const submitText =
    status === "uploading"
      ? uploadProgress?.total
        ? `Uploading photos ${uploadProgress.done}/${uploadProgress.total}…`
        : "Uploading photos…"
      : status === "saving"
        ? "Saving…"
        : submitLabel;

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <SectionCard
            icon={FileText}
            title="Basic information"
            description="The name and description customers see on the product page."
          >
            <FormField id="product-name" label="Product name" required error={errors.name}>
              <Input
                name="name"
                value={values.name}
                onChange={handleInput}
                onBlur={() => validateOnBlur("name")}
                placeholder="e.g. Classic White Poplin Shirt"
                autoComplete="off"
              />
            </FormField>
            <div className="space-y-1">
              <FormField
                id="product-description"
                label="Description"
                required
                hint="2–3 short sentences: how the fabric feels, the fit, and how to wear it."
                error={errors.description}
              >
                <Textarea
                  name="description"
                  value={values.description}
                  onChange={handleInput}
                  onBlur={() => validateOnBlur("description")}
                  placeholder="A crisp white shirt in 100% cotton poplin…"
                  rows={5}
                  maxLength={DESCRIPTION_MAX}
                />
              </FormField>
              <p className="text-right text-xs tabular-nums text-muted-foreground" aria-live="polite">
                {values.description.length}/{DESCRIPTION_MAX}
              </p>
            </div>
            <div className="space-y-1">
              <FormField
                id="product-care"
                label="Care instructions"
                hint="Optional. Shown on the product page."
                error={errors.care}
              >
                <Input
                  name="care"
                  value={values.care}
                  onChange={handleInput}
                  onBlur={() => validateOnBlur("care")}
                  placeholder="e.g. Machine wash cold. Iron on medium."
                  maxLength={CARE_MAX}
                  autoComplete="off"
                />
              </FormField>
              {!values.care.trim() && (
                <Button
                  type="button"
                  variant="link"
                  className="h-auto p-0 text-sm"
                  onClick={() => setField("care", STANDARD_CARE)}
                >
                  Use standard shirt care
                </Button>
              )}
            </div>
          </SectionCard>

          <SectionCard
            icon={Images}
            title="Photos"
            description={`${IMAGES_REQUIRED} to ${IMAGE_SLOTS} photos, cropped to 2:3 portrait. The cover is shown in the shop and on the home page.`}
            aside={
              <span
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums",
                  imageCount >= IMAGES_REQUIRED
                    ? "bg-success/10 text-success"
                    : "bg-muted text-muted-foreground"
                )}
                aria-live="polite"
              >
                {imageCount}/{IMAGE_SLOTS} added
              </span>
            }
          >
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {Array.from({ length: IMAGE_SLOTS }, (_, index) => (
                <PhotoSlot
                  key={index}
                  index={index}
                  image={values.images[index]}
                  invalid={Boolean(errors.images) && index === firstMissingSlot}
                  onPick={() => pickImage(index)}
                  onRemove={() => removeImage(index)}
                  onMakeCover={() => makeCover(index)}
                  onDropFile={handleDropFile(index)}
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
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {PHOTO_TIPS.map((tip, index) => (
                <li key={tip}>
                  <span className="font-medium text-foreground">{index + 1}.</span> {tip}
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard
            icon={Shirt}
            title="Shirt details"
            description="Shown on the product page. Customers filter the shop by these."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField id="product-fabric" label="Fabric" required error={errors.fabric}>
                <SelectField
                  value={values.fabric}
                  onValueChange={(value) => setField("fabric", value)}
                  placeholder="Choose a fabric"
                  options={FABRIC_OPTIONS}
                />
              </FormField>
              <ChoiceChips
                id="product-pattern"
                label="Pattern"
                required
                options={PATTERN_OPTIONS}
                value={values.pattern}
                onChange={(value) => setField("pattern", value)}
                error={errors.pattern}
              />
            </div>
            <ChoiceChips
              id="product-color"
              label="Colour"
              required
              variant="swatch"
              hint="The main colour. Use Multicolour for prints with no main colour."
              options={COLOR_OPTIONS}
              value={values.color}
              onChange={(value) => setField("color", value)}
              error={errors.color}
            />
            <ChoiceChips
              id="product-collar"
              label="Collar"
              required
              options={COLLAR_OPTIONS}
              value={values.collar}
              onChange={(value) => setField("collar", value)}
              error={errors.collar}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <ChoiceChips
                id="product-fit"
                label="Fit"
                required
                options={FIT_OPTIONS}
                value={values.fit}
                onChange={(value) => setField("fit", value)}
                error={errors.fit}
              />
              <ChoiceChips
                id="product-sleeve"
                label="Sleeve"
                required
                options={SLEEVE_OPTIONS}
                value={values.sleeve}
                onChange={(value) => setField("sleeve", value)}
                error={errors.sleeve}
              />
            </div>
          </SectionCard>

          <SectionCard
            icon={Ruler}
            title="Sizes and stock"
            description="Units in stock for each size. Leave a size empty if you don't sell it."
          >
            <div className="flex flex-wrap items-end gap-2 rounded-md bg-muted/50 p-3">
              <div className="space-y-1.5">
                <label htmlFor="product-bulk-stock" className="text-sm font-medium">
                  Same stock for every size
                </label>
                <Input
                  id="product-bulk-stock"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  placeholder="e.g. 10"
                  value={bulkStock}
                  onChange={(event) => setBulkStock(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      applyBulkStock();
                    }
                  }}
                  className="w-32 bg-background tabular-nums"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={applyBulkStock}
                disabled={!/^\d+$/.test(bulkStock.trim())}
              >
                Apply to all sizes
              </Button>
            </div>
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
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
              <FieldError>{errors.sizes}</FieldError>
              <p className="ml-auto text-sm text-muted-foreground">
                <span className="font-medium tabular-nums text-foreground">
                  {formatNumber(totalStock)}
                </span>{" "}
                units · {sizesInStock} of {SIZES.length} sizes in stock
              </p>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-6 lg:sticky lg:top-20">
          <SectionCard icon={Eye} title="Shop preview" description="How this shirt looks in the shop.">
            <ShopPreview values={values} categoryName={selectedCategory?.name} />
          </SectionCard>

          <SectionCard icon={IndianRupee} title="Pricing" description="Amounts in rupees.">
            <FormField id="product-price" label="MRP" required error={errors.price}>
              <MoneyInput
                name="price"
                value={values.price}
                onChange={handleInput}
                onBlur={() => validateOnBlur("price")}
                placeholder="1799"
              />
            </FormField>
            <FormField
              id="product-offer-price"
              label="Selling price"
              required
              hint="What customers pay. Same as the MRP for no discount."
              error={errors.offerPrice}
            >
              <MoneyInput
                name="offerPrice"
                value={values.offerPrice}
                onChange={handleInput}
                onBlur={() => validateOnBlur("offerPrice")}
                placeholder="1299"
              />
            </FormField>
            <p className="rounded-md bg-muted/50 px-3 py-2 text-sm" aria-live="polite">
              {discount ? (
                <>
                  <span className="font-semibold text-success">{discount.percent}% off</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · customer saves {formatCurrency(discount.saving)}
                  </span>
                </>
              ) : (
                <span className="text-muted-foreground">No discount</span>
              )}
            </p>
          </SectionCard>

          <SectionCard icon={Layers} title="Category" description="The collection this shirt belongs to.">
            <div className="space-y-2">
              <FormField id="product-category" label="Category" required error={errors.category}>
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
              {homeSection && (
                <p className="rounded-md bg-info/10 px-3 py-2 text-sm text-info">
                  Also shown on the home page under {homeSection} (the first 4 shirts
                  added to this category).
                </p>
              )}
            </div>
          </SectionCard>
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
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="min-w-[9rem]">
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {submitText}
            </Button>
          </div>
        </CardContent>
      </Card>

      <ImageCropDialog
        source={cropSource}
        aspect={CROP_ASPECT}
        title={cropSlot === 0 ? "Crop cover photo" : "Crop photo"}
        description="Drag to position the shirt. Product photos are shown at 2:3."
        onCancel={closeCropper}
        onConfirm={applyCrop}
      />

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
