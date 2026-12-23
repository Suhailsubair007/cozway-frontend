import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from 'lucide-react';
import axiosInstance from "@/config/axiosConfig";
import debounce from "lodash/debounce";
import { toast } from "sonner";
import * as Yup from "yup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFormik } from "formik";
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

const emptyValues = (target) => ({
  name: "",
  value: "",
  target,
  targetId: "",
  targetName: "",
  endDate: "",
});

export default function AddOfferDialog({
  isOpen,
  setIsOpen,
  activeTab,
  onOfferAdded,
}) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isDropdownVisible, setIsDropdownVisible] = useState(false);
  // The search the dropdown should show; older responses are dropped.
  const latestSearch = useRef("");

  const formik = useFormik({
    initialValues: emptyValues(activeTab),
    validationSchema: offerValidationSchema,
    onSubmit: async (values) => {
      try {
        // The open tab decides the target type, never an older value.
        await axiosInstance.post("/admin/addoffer", {
          ...values,
          target: activeTab,
        });
        toast.success("Offer added successfully");
        closeDialog();
        onOfferAdded();
      } catch (error) {
        console.error("Error adding offer:", error);
        toast.error(error.response?.data?.message || "Failed to add offer");
      }
    },
  });
  const { resetForm } = formik;

  const searchProducts = useMemo(
    () =>
      debounce(async (searchTerm) => {
        try {
          const response = await axiosInstance.get(
            `/admin/products?searchTerm=${encodeURIComponent(searchTerm)}`
          );
          if (searchTerm !== latestSearch.current) return;
          setProducts(response.data.products);
          setIsDropdownVisible(true);
        } catch (error) {
          console.error("Error fetching products:", error);
          toast.error("Failed to search products");
        }
      }, 300),
    []
  );

  useEffect(() => () => searchProducts.cancel(), [searchProducts]);

  const clearSearch = () => {
    searchProducts.cancel();
    latestSearch.current = "";
    setProducts([]);
    setIsDropdownVisible(false);
  };

  // Every time the dialog opens, start from an empty form for the open tab,
  // so a product picked earlier can't be sent as a category offer (or the
  // other way round).
  useEffect(() => {
    if (!isOpen) return;
    resetForm({ values: emptyValues(activeTab) });
    searchProducts.cancel();
    latestSearch.current = "";
    setProducts([]);
    setIsDropdownVisible(false);

    if (activeTab === "category") {
      axiosInstance
        .get("/admin/getCategories")
        .then((response) => setCategories(response.data))
        .catch((error) => {
          console.error("Error fetching categories:", error);
          toast.error("Failed to load categories");
        });
    }
  }, [isOpen, activeTab, resetForm, searchProducts]);

  const closeDialog = () => {
    clearSearch();
    resetForm({ values: emptyValues(activeTab) });
    setIsOpen(false);
  };

  const handleSearchChange = (e) => {
    const searchTerm = e.target.value;
    // Typing replaces the picked product: one must be chosen from the list again.
    formik.setFieldValue("targetName", searchTerm);
    formik.setFieldValue("targetId", "");

    const term = searchTerm.trim();
    if (term.length > 2) {
      latestSearch.current = term;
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

  const handleCategorySelect = (categoryId) => {
    const category = categories.find((cat) => cat._id === categoryId);
    formik.setFieldValue("targetId", categoryId);
    formik.setFieldValue("targetName", category?.name ?? "");
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => (open ? setIsOpen(true) : closeDialog())}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Offer</DialogTitle>
        </DialogHeader>
        <form onSubmit={formik.handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Offer Name</Label>
            <Input
              id="name"
              name="name"
              value={formik.values.name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="Enter offer name"
            />
            {formik.touched.name && formik.errors.name && (
              <div className="text-red-500">{formik.errors.name}</div>
            )}
          </div>

          <div>
            <Label htmlFor="value">Offer Value (%)</Label>
            <Input
              id="value"
              name="value"
              type="number"
              value={formik.values.value}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="Enter value"
            />
            {formik.touched.value && formik.errors.value && (
              <div className="text-red-500">{formik.errors.value}</div>
            )}
          </div>

          <div>
            <Label htmlFor="endDate">End Date</Label>
            <Input
              id="endDate"
              name="endDate"
              type="date"
              min={storeToday()}
              value={formik.values.endDate}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
            />
            {formik.touched.endDate && formik.errors.endDate && (
              <div className="text-red-500">{formik.errors.endDate}</div>
            )}
          </div>

          {activeTab === "product" ? (
            <div className="relative">
              <Label htmlFor="productSearch">Select Product</Label>
              <div className="relative">
                <Input
                  id="productSearch"
                  name="targetName"
                  type="text"
                  autoComplete="off"
                  placeholder="Search for a product"
                  value={formik.values.targetName}
                  onChange={handleSearchChange}
                  onFocus={() => {
                    if (products.length > 0 && !formik.values.targetId) {
                      setIsDropdownVisible(true);
                    }
                  }}
                  onBlur={(e) => {
                    formik.handleBlur(e);
                    setIsDropdownVisible(false);
                  }}
                />
                <Search
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                  size={20}
                />
              </div>
              {isDropdownVisible && (
                // preventDefault keeps focus in the input, so picking an item
                // isn't cancelled by the input's blur closing the list.
                <ul
                  className="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm"
                  onMouseDown={(e) => e.preventDefault()}
                >
                  {products.length === 0 ? (
                    <li className="text-gray-900 cursor-default select-none relative py-2 pl-3 pr-9">
                      No products found.
                    </li>
                  ) : (
                    products.map((product) => (
                      <li
                        key={product._id}
                        className="text-gray-900 cursor-pointer select-none relative py-2 pl-3 pr-9 hover:bg-gray-100"
                        onClick={() => handleProductSelect(product)}
                      >
                        {product.name}
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>
          ) : (
            <div>
              <Label htmlFor="category">Select Category</Label>
              <Select
                onValueChange={handleCategorySelect}
                value={formik.values.targetId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category._id} value={category._id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {formik.touched.targetId && formik.errors.targetId && (
            <div className="text-red-500">{formik.errors.targetId}</div>
          )}

          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button type="submit" disabled={formik.isSubmitting}>
              Add Offer
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
