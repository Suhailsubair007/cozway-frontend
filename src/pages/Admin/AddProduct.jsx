import { useNavigate } from "react-router-dom";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import ProductForm from "@/ReuseComponets/Admin/product/ProductForm";
import {
  EMPTY_PRODUCT,
  buildProductPayload,
  errorMessage,
  uploadProductImages,
} from "@/ReuseComponets/Admin/product/productFormUtils";

// Add product (/admin/product/add).
export default function AddProduct() {
  const navigate = useNavigate();

  // Uploads the cropped images, then creates the product. Returns true once
  // it is saved, so the form stops warning about unsaved changes.
  const handleSubmit = async (values, { setStatus, onUploadProgress }) => {
    setStatus("uploading");
    let images;
    try {
      images = await uploadProductImages(values.images, onUploadProgress);
    } catch (error) {
      console.error("Error uploading image:", error);
      notify.error("An image failed to upload. Please try again.");
      return false;
    }

    setStatus("saving");
    try {
      const response = await axiosInstance.post(
        "/admin/add_product",
        buildProductPayload(values, images)
      );
      if (response.status !== 201) {
        notify.error("Couldn't add the product. Please try again.");
        return false;
      }
      notify.success(`Product "${values.name.trim()}" added`);
      navigate("/admin/product");
      return true;
    } catch (error) {
      console.error("Error adding product:", error);
      notify.error(errorMessage(error, "Couldn't add the product. Please try again."));
      return false;
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add product"
        breadcrumbs={[
          { label: "Products", to: "/admin/product" },
          { label: "Add product" },
        ]}
      />
      <ProductForm
        mode="add"
        initialValues={EMPTY_PRODUCT}
        onSubmit={handleSubmit}
        submitLabel="Add product"
      />
    </div>
  );
}
