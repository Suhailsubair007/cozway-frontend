/* eslint-disable react/prop-types */
import { useRef } from "react";
import { useFormik } from "formik";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import CategoryFields from "./CategoryFields";
import { categorySchema, errorMessage } from "./categorySchema";

const EMPTY = { name: "", description: "" };

// "Add category" form in a dialog. Calls onAdded(category) with the saved
// category so the list can show it straight away.
export default function AddCategoryDialog({ open, onOpenChange, onAdded }) {
  const submittingRef = useRef(false);

  const formik = useFormik({
    initialValues: EMPTY,
    validationSchema: categorySchema,
    onSubmit: async (values, { setFieldError, resetForm }) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      try {
        const response = await axiosInstance.post("/admin/add_category", {
          name: values.name.trim(),
          description: values.description.trim(),
        });
        const category = response.data?.category;
        toast.success(`Category "${category?.name ?? values.name.trim()}" added`);
        resetForm();
        onAdded?.(category);
        onOpenChange(false);
      } catch (error) {
        // 400 means the name is missing or already used: show it on the field.
        if (error.response?.status === 400) {
          setFieldError(
            "name",
            errorMessage(error, "A category with this name already exists.")
          );
        } else {
          toast.error(errorMessage(error, "Couldn't add the category. Please try again."));
        }
      } finally {
        submittingRef.current = false;
      }
    },
  });

  const handleOpenChange = (next) => {
    if (formik.isSubmitting) return;
    if (!next) formik.resetForm();
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add category</DialogTitle>
          <DialogDescription>
            Categories group products in the store menu and filters.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={formik.handleSubmit} noValidate className="space-y-6">
          <CategoryFields formik={formik} idPrefix="add-category" />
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
              {formik.isSubmitting ? "Adding…" : "Add category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
