import { useNavigate } from "react-router-dom";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import CategoryForm from "@/ReuseComponets/Admin/category/CategoryForm";
import { EMPTY_CATEGORY } from "@/ReuseComponets/Admin/category/categorySchema";

// Add category (/admin/categories/add).
export default function NewCategory() {
  const navigate = useNavigate();

  const handleSave = async (payload) => {
    const response = await axiosInstance.post("/admin/add_category", payload);
    notify.success(`Category "${response.data?.category?.name ?? payload.name}" added`);
    navigate("/admin/categories");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add category"
        description="A collection of shirts customers can browse and filter by."
        breadcrumbs={[
          { label: "Categories", to: "/admin/categories" },
          { label: "Add category" },
        ]}
      />
      <CategoryForm
        mode="add"
        initialValues={EMPTY_CATEGORY}
        onSave={handleSave}
        submitLabel="Add category"
      />
    </div>
  );
}
