import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useFormik } from "formik";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import {
  ErrorState,
  FormSkeleton,
  NotFoundState,
} from "@/ReuseComponets/Admin/common/States";
import CategoryFields from "@/ReuseComponets/Admin/category/CategoryFields";
import {
  categorySchema,
  errorMessage,
} from "@/ReuseComponets/Admin/category/categorySchema";

// Edit one category (/admin/categories/edit/:categoryId).
export default function EditCategory() {
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading"); // loading | error | notFound | ready
  const [category, setCategory] = useState(null);
  const submittingRef = useRef(false);

  const fetchCategory = useCallback(async () => {
    setStatus("loading");
    try {
      const response = await axiosInstance.get(
        `/admin/categories/edit/${categoryId}`
      );
      if (!response.data?._id) {
        setStatus("notFound");
        return;
      }
      setCategory(response.data);
      setStatus("ready");
    } catch (error) {
      console.error("Error fetching category:", error);
      // Any answer from the server (400/404/500 for a bad ID) means there is
      // no such category; no answer at all is a connection problem.
      setStatus(error.response ? "notFound" : "error");
    }
  }, [categoryId]);

  useEffect(() => {
    fetchCategory();
  }, [fetchCategory]);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: category?.name ?? "",
      description: category?.description ?? "",
    },
    validationSchema: categorySchema,
    onSubmit: async (values, { setFieldError }) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      try {
        await axiosInstance.put(`/admin/edit-category/${categoryId}`, {
          name: values.name.trim(),
          description: values.description.trim(),
        });
        toast.success(`Category "${values.name.trim()}" updated`);
        navigate("/admin/categories");
      } catch (error) {
        console.error("Update error:", error);
        // 400 carries the reason, e.g. the name is already used by another category.
        if (error.response?.status === 400) {
          setFieldError(
            "name",
            errorMessage(error, "A category with this name already exists.")
          );
        } else {
          toast.error(errorMessage(error, "Couldn't save the category. Please try again."));
        }
      } finally {
        submittingRef.current = false;
      }
    },
  });

  const header = (
    <PageHeader
      title="Edit category"
      breadcrumbs={[
        { label: "Categories", to: "/admin/categories" },
        { label: category?.name || "Edit category" },
      ]}
    />
  );

  if (status === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <div className="max-w-2xl">
          <FormSkeleton fields={2} />
        </div>
      </div>
    );
  }

  if (status === "notFound") {
    return (
      <div className="space-y-6">
        {header}
        <NotFoundState
          title="Category not found"
          description="This category doesn't exist or has been removed."
          backTo="/admin/categories"
          backLabel="Back to categories"
        />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState title="Couldn't load this category" onRetry={fetchCategory} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      <form
        onSubmit={formik.handleSubmit}
        noValidate
        className="max-w-2xl animate-in fade-in-0 duration-300 motion-reduce:animate-none"
      >
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Category details</CardTitle>
            <CardDescription>
              Changes show in the store as soon as you save.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryFields formik={formik} idPrefix="edit-category" />
          </CardContent>
          <CardFooter className="flex flex-col-reverse gap-2 border-t pt-6 sm:flex-row sm:justify-end">
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link to="/admin/categories">Cancel</Link>
            </Button>
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={formik.isSubmitting}
            >
              {formik.isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {formik.isSubmitting ? "Saving…" : "Save changes"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
