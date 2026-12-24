import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import {
  ErrorState,
  FormSkeleton,
  NotFoundState,
} from "@/ReuseComponets/Admin/common/States";
import ProductForm from "@/ReuseComponets/Admin/product/ProductForm";
import {
  buildProductPayload,
  errorMessage,
  productToFormValues,
  uploadProductImages,
} from "@/ReuseComponets/Admin/product/productFormUtils";

// Edit product (/admin/product/edit/:productId). Same form as Add product.
export default function EditProduct() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading"); // loading | error | notFound | ready
  const [productName, setProductName] = useState("");
  const [initialValues, setInitialValues] = useState(null);

  const fetchProduct = useCallback(async () => {
    setStatus("loading");
    try {
      const response = await axiosInstance.get(`/admin/product/edit/${productId}`);
      if (!response.data?._id) {
        setStatus("notFound");
        return;
      }
      setProductName(response.data.name || "");
      setInitialValues(productToFormValues(response.data));
      setStatus("ready");
    } catch (error) {
      console.error("Error fetching product details:", error);
      // Any answer from the server (400/404/500 for a bad ID) means there is
      // no such product; no answer at all is a connection problem.
      setStatus(error.response ? "notFound" : "error");
    }
  }, [productId]);

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  // Uploads only newly cropped images, then saves. Returns true once saved,
  // so the form stops warning about unsaved changes.
  const handleSubmit = async (values, { setStatus: setFormStatus, onUploadProgress }) => {
    setFormStatus("uploading");
    let images;
    try {
      images = await uploadProductImages(values.images, onUploadProgress);
    } catch (error) {
      console.error("Error uploading image:", error);
      notify.error("An image failed to upload. Please try again.");
      return false;
    }

    setFormStatus("saving");
    try {
      const response = await axiosInstance.put(
        `/admin/update_product/${productId}`,
        buildProductPayload(values, images)
      );
      if (response.status !== 200) {
        notify.error("Couldn't save the product. Please try again.");
        return false;
      }
      notify.success(`Product "${values.name.trim()}" updated`);
      navigate("/admin/product");
      return true;
    } catch (error) {
      console.error("Error updating product:", error);
      notify.error(errorMessage(error, "Couldn't save the product. Please try again."));
      return false;
    }
  };

  const header = (
    <PageHeader
      title="Edit product"
      breadcrumbs={[
        { label: "Products", to: "/admin/product" },
        { label: productName || "Edit product" },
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
            <Card>
              <CardContent className="grid grid-cols-3 gap-3 p-6 sm:grid-cols-5">
                {Array.from({ length: 5 }, (_, index) => (
                  <Skeleton key={index} className="aspect-[2/3] w-full" />
                ))}
              </CardContent>
            </Card>
          </div>
          <FormSkeleton fields={3} />
        </div>
      </div>
    );
  }

  if (status === "notFound") {
    return (
      <div className="space-y-6">
        {header}
        <NotFoundState
          title="Product not found"
          description="This product doesn't exist or has been removed."
          backTo="/admin/product"
          backLabel="Back to products"
        />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState title="Couldn't load this product" onRetry={fetchProduct} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      <div className="animate-in fade-in-0 duration-300 motion-reduce:animate-none">
        <ProductForm
          key={productId}
          mode="edit"
          initialValues={initialValues}
          onSubmit={handleSubmit}
          submitLabel="Save changes"
        />
      </div>
    </div>
  );
}
