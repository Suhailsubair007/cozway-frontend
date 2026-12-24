/* eslint-disable react/prop-types */
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import debounce from "lodash/debounce";
import { notify } from "@/lib/notify";
import * as Yup from "yup";
import { useFormik } from "formik";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import FormField from "@/ReuseComponets/Admin/common/FormField";
import { cn } from "@/lib/utils";
import { addOfferValidationSchema } from "../../utils/Validations";
import { storeToday } from "../../utils/storeDate";

// An offer runs until the end of its last day in India, so today is a valid
// end date. Compared as "YYYY-MM-DD" strings, which is what the input gives.
const offerValidationSchema = addOfferValidationSchema.shape({
  endDate: Yup.string()
    .required("End date is required")
    .test(
      "not-past",
      "End date cannot be in the past",
      (value) => !value || value >= storeToday()
    ),
});

const MIN_SEARCH_LENGTH = 3;

const emptyValues = (target) => ({
  name: "",
  value: "",
  target,
  targetId: "",
  targetName: "",
  endDate: "",
});

const COPY = {
  product: {
    title: "New product offer",
    description: "A percentage off one product, until the end date.",
    targetLabel: "Product",
  },
  category: {
    title: "New category offer",
    description: "A percentage off every product in a category, until the end date.",
    targetLabel: "Category",
  },
};

// Field ids, in screen order: the first invalid one gets focus on submit.
const FIELD_IDS = {
  targetId: "offer-target",
  name: "offer-name",
  value: "offer-value",
  endDate: "offer-end-date",
};

export default function AddOfferDialog({
  isOpen,
  setIsOpen,
  activeTab,
  onOfferAdded,
}) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoriesStatus, setCategoriesStatus] = useState("idle"); // idle | loading | error | ready
  // idle: nothing to show; searching: request running; done: results (maybe none); error.
  const [searchState, setSearchState] = useState("idle");
  const [isListOpen, setIsListOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  // The search the list should show; older responses are dropped.
  const latestSearch = useRef("");
  const submittingRef = useRef(false);
  const copy = COPY[activeTab] ?? COPY.product;

  const formik = useFormik({
    initialValues: emptyValues(activeTab),
    validationSchema: offerValidationSchema,
    // Errors are shown only after the first submit (see showError), and then
    // follow the admin's typing. No blur validation: errors appearing under
    // the pointer would move the buttons mid-click.
    validateOnBlur: false,
    onSubmit: async (values) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      try {
        // The open tab decides the target type, never an older value.
        await axiosInstance.post("/admin/addoffer", {
          ...values,
          target: activeTab,
        });
        notify.success(`Offer ${values.name} added`);
        closeDialog();
        onOfferAdded();
      } catch (error) {
        console.error("Error adding offer:", error);
        notify.error(error.response?.data?.message || "Couldn't add the offer. Try again.");
      } finally {
        submittingRef.current = false;
      }
    },
  });
  const { resetForm } = formik;

  const showError = (field) =>
    formik.submitCount > 0 ? formik.errors[field] : undefined;

  const searchProducts = useMemo(
    () =>
      debounce(async (searchTerm) => {
        try {
          const response = await axiosInstance.get(
            `/admin/products?searchTerm=${encodeURIComponent(searchTerm)}`
          );
          if (searchTerm !== latestSearch.current) return;
          const found = response.data.products ?? [];
          setProducts(found);
          setHighlighted(found.length > 0 ? 0 : -1);
          setSearchState("done");
        } catch (error) {
          console.error("Error fetching products:", error);
          if (searchTerm !== latestSearch.current) return;
          setProducts([]);
          setSearchState("error");
        }
      }, 300),
    []
  );

  useEffect(() => () => searchProducts.cancel(), [searchProducts]);

  const clearSearch = () => {
    searchProducts.cancel();
    latestSearch.current = "";
    setProducts([]);
    setSearchState("idle");
    setIsListOpen(false);
    setHighlighted(-1);
  };

  const loadCategories = () => {
    setCategoriesStatus("loading");
    axiosInstance
      .get("/admin/getCategories")
      .then((response) => {
        setCategories(response.data ?? []);
        setCategoriesStatus("ready");
      })
      .catch((error) => {
        console.error("Error fetching categories:", error);
        setCategoriesStatus("error");
      });
  };

  // Every time the dialog opens or the target type changes, start from an
  // empty form, so a product picked earlier can't be sent as a category
  // offer (or the other way round).
  useEffect(() => {
    if (!isOpen) return;
    resetForm({ values: emptyValues(activeTab) });
    searchProducts.cancel();
    latestSearch.current = "";
    setProducts([]);
    setSearchState("idle");
    setIsListOpen(false);
    setHighlighted(-1);

    if (activeTab === "category") loadCategories();
  }, [isOpen, activeTab, resetForm, searchProducts]);

  const closeDialog = () => {
    clearSearch();
    resetForm({ values: emptyValues(activeTab) });
    setIsOpen(false);
  };

  const handleOpenChange = (open) => {
    if (open) {
      setIsOpen(true);
    } else if (!formik.isSubmitting) {
      closeDialog();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;
    const errors = await formik.validateForm();
    formik.submitForm();
    const firstInvalid = Object.keys(FIELD_IDS).find((field) => errors[field]);
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
    }
  };

  const handleSearchChange = (event) => {
    const searchTerm = event.target.value;
    // Typing replaces the picked product: one must be chosen from the list again.
    formik.setFieldValue("targetName", searchTerm);
    formik.setFieldValue("targetId", "");

    const term = searchTerm.trim();
    if (term.length >= MIN_SEARCH_LENGTH) {
      latestSearch.current = term;
      setSearchState("searching");
      setIsListOpen(true);
      searchProducts(term);
    } else {
      clearSearch();
    }
  };

  const handleProductSelect = (product) => {
    // Picking a product doesn't search again; drop any search still running.
    clearSearch();
    formik.setFieldValue("targetId", product._id);
    formik.setFieldValue("targetName", product.name);
  };

  const handleSearchKeyDown = (event) => {
    if (!isListOpen || products.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlighted((index) => (index + 1) % products.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((index) => (index <= 0 ? products.length - 1 : index - 1));
    } else if (event.key === "Enter" && highlighted >= 0) {
      // Enter picks the highlighted product instead of submitting the form.
      event.preventDefault();
      handleProductSelect(products[highlighted]);
    }
  };

  const handleCategorySelect = (categoryId) => {
    const category = categories.find((cat) => cat._id === categoryId);
    formik.setFieldValue("targetId", categoryId);
    formik.setFieldValue("targetName", category?.name ?? "");
  };

  const typedLength = formik.values.targetName.trim().length;
  const productHint = formik.values.targetId
    ? undefined
    : typedLength < MIN_SEARCH_LENGTH
      ? `Type at least ${MIN_SEARCH_LENGTH} letters of the product name, then pick it from the list.`
      : "Pick the product from the list.";

  const renderProductField = () => (
    <div className="space-y-2">
      <FormField
        id={FIELD_IDS.targetId}
        label={copy.targetLabel}
        required
        hint={productHint}
        error={showError("targetId")}
      >
        <Input
          name="targetName"
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isListOpen}
          aria-controls="offer-product-listbox"
          aria-activedescendant={
            isListOpen && highlighted >= 0 ? `offer-product-${highlighted}` : undefined
          }
          autoComplete="off"
          placeholder="Search listed products"
          value={formik.values.targetName}
          onChange={handleSearchChange}
          onKeyDown={handleSearchKeyDown}
          onFocus={() => {
            if (products.length > 0 && !formik.values.targetId) setIsListOpen(true);
          }}
        />
      </FormField>

      {formik.values.targetId && (
        <p className="flex items-center gap-1.5 text-sm text-success">
          <Check className="h-4 w-4" aria-hidden="true" />
          {formik.values.targetName} selected
        </p>
      )}

      {/* In normal flow (not a floating dropdown), so it pushes the fields
          below it down instead of covering the dialog's buttons. */}
      {isListOpen && (
        <ul
          id="offer-product-listbox"
          role="listbox"
          aria-label="Matching products"
          className="max-h-56 overflow-y-auto rounded-md border bg-popover p-1 text-sm"
          onMouseDown={(event) => event.preventDefault()}
        >
          {searchState === "searching" && (
            <li className="flex items-center gap-2 px-3 py-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Searching…
            </li>
          )}
          {searchState === "error" && (
            <li className="px-3 py-2 text-destructive">
              Couldn&apos;t search products. Keep typing to try again.
            </li>
          )}
          {searchState === "done" && products.length === 0 && (
            <li className="px-3 py-2 text-muted-foreground">
              No listed products match &ldquo;{formik.values.targetName.trim()}&rdquo;.
            </li>
          )}
          {searchState === "done" &&
            products.map((product, index) => (
              <li
                key={product._id}
                id={`offer-product-${index}`}
                role="option"
                aria-selected={index === highlighted}
                className={cn(
                  "cursor-pointer select-none rounded-sm px-3 py-2 transition-colors",
                  index === highlighted
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-accent/60"
                )}
                onMouseEnter={() => setHighlighted(index)}
                onClick={() => handleProductSelect(product)}
              >
                {product.name}
              </li>
            ))}
        </ul>
      )}
    </div>
  );

  const renderCategoryField = () => {
    const placeholder =
      categoriesStatus === "loading"
        ? "Loading categories…"
        : categoriesStatus === "error"
          ? "Couldn't load categories"
          : categories.length === 0
            ? "No listed categories"
            : "Choose a category";
    return (
      <div className="space-y-2">
        {/* Select's root renders no element, so it can wrap the field:
            the label then points at (and opens) the trigger. */}
        <Select
          onValueChange={handleCategorySelect}
          value={formik.values.targetId}
          disabled={categoriesStatus !== "ready" || categories.length === 0}
        >
          <FormField
            id={FIELD_IDS.targetId}
            label={copy.targetLabel}
            required
            hint="Only listed categories can have an offer."
            error={showError("targetId")}
          >
            <SelectTrigger>
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
          </FormField>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category._id} value={category._id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {categoriesStatus === "error" && (
          <Button type="button" variant="link" className="h-auto p-0" onClick={loadCategories}>
            Try loading categories again
          </Button>
        )}
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        className="sm:max-w-lg"
        onEscapeKeyDown={(event) => {
          // Esc first closes the product list, then the dialog.
          if (isListOpen) {
            event.preventDefault();
            setIsListOpen(false);
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <fieldset className="space-y-4" disabled={formik.isSubmitting}>
            {activeTab === "category" ? renderCategoryField() : renderProductField()}

            <FormField
              id={FIELD_IDS.name}
              label="Offer name"
              required
              hint="For your reference, e.g. Summer sale 2026"
              error={showError("name")}
            >
              <Input
                name="name"
                value={formik.values.name}
                onChange={formik.handleChange}
                placeholder="Summer sale"
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id={FIELD_IDS.value}
                label="Discount (%)"
                required
                hint="1 to 80"
                error={showError("value")}
              >
                <Input
                  name="value"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  max="80"
                  value={formik.values.value}
                  onChange={formik.handleChange}
                  placeholder="20"
                />
              </FormField>

              <FormField
                id={FIELD_IDS.endDate}
                label="Ends on"
                required
                hint="Runs until the end of this day (India time)"
                error={showError("endDate")}
              >
                <Input
                  name="endDate"
                  type="date"
                  min={storeToday()}
                  value={formik.values.endDate}
                  onChange={formik.handleChange}
                />
              </FormField>
            </div>
          </fieldset>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={formik.isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={formik.isSubmitting}>
              {formik.isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {formik.isSubmitting ? "Adding…" : "Add offer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
