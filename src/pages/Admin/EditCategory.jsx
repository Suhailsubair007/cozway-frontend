import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import {
  ErrorState,
  FormSkeleton,
  NotFoundState,
} from "@/ReuseComponets/Admin/common/States";
import CategoryForm from "@/ReuseComponets/Admin/category/CategoryForm";
import { categoryToFormValues } from "@/ReuseComponets/Admin/category/categorySchema";

// Edit one category (/admin/categories/edit/:categoryId), with its product
// counts and offer alongside the form.
export default function EditCategory() {
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading"); // loading | error | notFound | ready
  const [category, setCategory] = useState(null);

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
      // Any answer from the server (404 for a bad ID) means there is no such
      // category; no answer at all is a connection problem.
      setStatus(error.response ? "notFound" : "error");
    }
  }, [categoryId]);

  useEffect(() => {
    fetchCategory();
  }, [fetchCategory]);

  const initialValues = useMemo(() => categoryToFormValues(category), [category]);

  const handleSave = async (payload) => {
    await axiosInstance.put(`/admin/edit-category/${categoryId}`, payload);
    notify.success(`Category "${payload.name}" updated`);
    navigate("/admin/categories");
  };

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
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <FormSkeleton fields={2} />
            <FormSkeleton fields={1} />
          </div>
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
      <div className="animate-in fade-in-0 duration-300 motion-reduce:animate-none">
        <CategoryForm
          key={categoryId}
          mode="edit"
          initialValues={initialValues}
          category={category}
          onSave={handleSave}
          submitLabel="Save changes"
        />
      </div>
    </div>
  );
}
