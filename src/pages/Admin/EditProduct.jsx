import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import axiosInstance from "@/config/axiosConfig";
import Cropper from "react-easy-crop";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getCroppedImg } from "../../config/cropImage";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { X, Upload, Save } from "lucide-react";

const EditProduct = () => {
  const { productId } = useParams();
  const [product, setProduct] = useState({
    name: "",
    description: "",
    price: "",
    offerPrice: "",
    category: "",
    fit: "",
    sleeve: "",
    sizes: { S: "", M: "", L: "", XL: "", XXL: "" },
    images: Array(5).fill(null),
  });

  const [categories, setCategories] = useState([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(null);
  const [image, setImage] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProductDetails = async () => {
      try {
        const response = await axiosInstance.get(
          `/admin/product/edit/${productId}`
        );
        const productData = response.data;
        setProduct({
          name: productData.name || "",
          description: productData.description || "",
          price: productData.price ? productData.price.toString() : "",
          offerPrice: productData.offerPrice
            ? productData.offerPrice.toString()
            : "",
          // The category dropdown and the backend both use the category id.
          category: productData.category?._id || "",
          fit: productData.fit || "",
          sleeve: productData.sleeve || "",
          sizes: productData.sizes.reduce(
            (acc, size) => {
              acc[size.size] = size.stock.toString();
              return acc;
            },
            { S: "", M: "", L: "", XL: "", XXL: "" }
          ),
          // Always 5 slots, so a new image can go in any empty one.
          images: [...(productData.images || []), ...Array(5).fill(null)].slice(
            0,
            5
          ),
        });
      } catch (error) {
        console.error("Error fetching product details:", error);
        toast("Failed to load product details");
      }
    };

    const fetchCategories = async () => {
      try {
        const response = await axiosInstance.get("/admin/categories");
        setCategories(response.data);
      } catch (error) {
        console.error("Error fetching categories:", error);
        toast("Failed to load categories");
      }
    };

    fetchProductDetails();
    fetchCategories();
  }, [productId]);

  const validateField = (name, value) => {
    let error = "";
    switch (name) {
      // Same rules as AddProduct.jsx.
      case "name":
        if (!value.trim()) {
          error = "Name is required";
        } else if (!/^[a-zA-Z\s]*$/.test(value.trim())) {
          error = "Name should only contain letters and spaces";
        }
        break;

      case "description":
        if (!value.trim()) {
          error = "Description is required";
        } else if (
          !/^[a-zA-Z0-9\s!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]*$/.test(value.trim())
        ) {
          error = "Description contains invalid characters";
        }
        break;

      case "price":
        if (!/^\d+(\.\d{1,2})?$/.test(value) || parseFloat(value) <= 0) {
          error = "Price must be a positive number";
        }
        break;

      case "offerPrice":
        if (!/^\d+(\.\d{1,2})?$/.test(value) || parseFloat(value) <= 0) {
          error = "Offer price must be a positive number";
        }
        break;

      default:
        // Validate sizes. An empty box means no stock for that size.
        if (name.startsWith("sizes.")) {
          if (value !== "" && !/^\d+$/.test(value)) {
            error = "Stock must be a non-negative integer";
          }
        }
    }
    return error;
  };

  // Keep what the admin typed (spaces included); name and description are
  // trimmed on submit.
  const handleChange = (e) => {
    const { name, value } = e.target;
    const error = validateField(name, value.trim());
    setErrors((prev) => ({ ...prev, [name]: error }));
    setProduct((prev) => ({ ...prev, [name]: value }));
  };

  const handleSizeChange = (size, value) => {
    const trimmedValue = value.trim();
    const error = validateField(`sizes.${size}`, trimmedValue);
    setErrors((prev) => ({ ...prev, [`sizes.${size}`]: error }));
    setProduct((prev) => ({
      ...prev,
      sizes: {
        ...prev.sizes,
        [size]: trimmedValue,
      },
    }));
  };

  const handleImageChange = (index, event) => {
    const file = event.target.files[0];
    // Clear the input so picking the same file again still opens the cropper.
    event.target.value = "";
    if (file) {
      setImage(URL.createObjectURL(file));
      setSelectedImageIndex(index);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
    }
  };

  // Closes the crop dialog and frees the picked file's preview URL.
  const closeCropper = () => {
    if (image) URL.revokeObjectURL(image);
    setImage(null);
    setSelectedImageIndex(null);
  };

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const saveCroppedImage = async () => {
    try {
      const croppedImageBlob = await getCroppedImg(image, croppedAreaPixels);

      setProduct((prevProduct) => {
        const newImages = [...prevProduct.images];
        newImages[selectedImageIndex] = croppedImageBlob;
        return { ...prevProduct, images: newImages };
      });
      closeCropper();
    } catch (error) {
      console.error("Error cropping image:", error);
      toast.error("Couldn't crop the image. Please try again.");
    }
  };

  // Existing images are already URLs and are kept as they are; only newly
  // cropped images (Blobs) are uploaded. Throws if any upload fails, so the
  // product is never saved with an image silently missing.
  const uploadNewImages = async () => {
    const uploads = product.images.filter(Boolean).map(async (image) => {
      if (typeof image === "string") return image;

      const formData = new FormData();
      formData.append("file", image);
      formData.append("upload_preset", "cozway");
      const response = await axios.post(
        "https://api.cloudinary.com/v1_1/dupo7yv88/image/upload",
        formData
      );
      return response.data.secure_url;
    });

    return Promise.all(uploads);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate all fields
    const newErrors = {};
    Object.entries(product).forEach(([key, value]) => {
      if (typeof value === "string") {
        const error = validateField(key, value);
        if (error) newErrors[key] = error;
      }
    });
    Object.entries(product.sizes).forEach(([size, stock]) => {
      const error = validateField(`sizes.${size}`, stock);
      if (error) newErrors[`sizes.${size}`] = error;
    });
    if (
      !newErrors.price &&
      !newErrors.offerPrice &&
      Number(product.offerPrice) > Number(product.price)
    ) {
      newErrors.offerPrice = "Offer price can't be more than the regular price";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast("Please correct the errors before submitting.");
      return;
    }

    const {
      name,
      description,
      price,
      offerPrice,
      category,
      fit,
      sleeve,
      sizes,
    } = product;

    const sizeArray = Object.entries(sizes).map(([size, stock]) => ({
      size,
      stock: Number(stock),
    }));

    if (!product.images.some(Boolean)) {
      toast.error("Add at least one image.");
      return;
    }

    setIsSubmitting(true);
    let images;
    try {
      images = await uploadNewImages();
    } catch (error) {
      console.error("Error uploading image:", error);
      toast.error("An image failed to upload. Please try again.");
      setIsSubmitting(false);
      return;
    }

    const updatedProduct = {
      name: name.trim(),
      description: description.trim(),
      price: Number(price),
      offerPrice: Number(offerPrice),
      category,
      fit,
      sleeve,
      sizes: sizeArray,
      images,
    };

    try {
      const response = await axiosInstance.put(
        `/admin/update_product/${productId}`,
        updatedProduct
      );
      if (response.status === 200) {
        toast.success("Product updated successfully!");
        navigate("/admin/product");
      } else {
        toast.error("Failed to update product.");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error(error.response?.data?.message || "Error updating product.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-100 to-gray-200 p-8">
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="text-3xl font-bold text-primary">
            Edit Product
          </CardTitle>
          <p className="text-muted-foreground">
            Dashboard &gt; product &gt; edit
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Array.from({ length: 5 }, (_, index) => (
                <div key={index} className="space-y-2">
                  <Label
                    htmlFor={`image-${index}`}
                    className="text-sm font-medium text-gray-700"
                  >
                    Image {index + 1}
                  </Label>
                  <div className="flex items-center space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() =>
                        document.getElementById(`image-${index}`).click()
                      }
                    >
                      <Upload className="h-4 w-4" />
                    </Button>
                    <input
                      id={`image-${index}`}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageChange(index, e)}
                      className="hidden"
                    />
                    {product.images[index] && (
                      <img
                        src={
                          typeof product.images[index] === "string"
                            ? product.images[index]
                            : URL.createObjectURL(product.images[index])
                        }
                        alt={`preview-${index}`}
                        className="w-16 h-16 object-cover rounded-md"
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <Input
                placeholder="Type name here..."
                label="Product Name"
                name="name"
                value={product.name}
                onChange={handleChange}
                error={errors.name}
              />
              {errors.name && (
                <p className="text-red-500 text-sm mt-1">{errors.name}</p>
              )}

              <Textarea
                placeholder="Type description here..."
                label="Description"
                name="description"
                value={product.description}
                onChange={handleChange}
                // error={errors.description}
              />
              {errors.description && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.description}
                </p>
              )}

              <Input
                placeholder="₹ 1399"
                label="Price"
                name="price"
                value={product.price}
                onChange={handleChange}
                error={errors.price}
              />
              {errors.price && (
                <p className="text-red-500 text-sm mt-1">{errors.price}</p>
              )}
              <Input
                placeholder="Offer price of product"
                label="Offer Price"
                name="offerPrice"
                value={product.offerPrice}
                onChange={handleChange}
                error={errors.offerPrice}
              />
              {errors.offerPrice && (
                <p className="text-red-500 text-sm mt-1">{errors.offerPrice}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <Select
                  value={product.category}
                  onValueChange={(value) =>
                    setProduct((prevProduct) => ({
                      ...prevProduct,
                      category: value,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category._id} value={category._id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={product.fit}
                  onValueChange={(value) =>
                    setProduct((prevProduct) => ({
                      ...prevProduct,
                      fit: value,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Fit Type" />
                  </SelectTrigger>
                  {/* Values must match the Product model's enum. */}
                  <SelectContent>
                    <SelectItem value="Regular Fit">Regular Fit</SelectItem>
                    <SelectItem value="Slim Fit">Slim Fit</SelectItem>
                    <SelectItem value="Loose Fit">Loose Fit</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={product.sleeve}
                  onValueChange={(value) =>
                    setProduct((prevProduct) => ({
                      ...prevProduct,
                      sleeve: value,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Sleeve" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Full Sleeve">Full Sleeve</SelectItem>
                    <SelectItem value="Half Sleeve">Half Sleeve</SelectItem>
                    <SelectItem value="Elbow Sleeve">Elbow Sleeve</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4">
                {Object.entries(product.sizes).map(([size, stock]) => (
                  <div key={size}>
                    <div className="flex items-center space-x-2">
                      <Label htmlFor={`stock-${size}`} className="w-10">
                        {size}
                      </Label>
                      <Input
                        id={`stock-${size}`}
                        placeholder="Stock"
                        name={`sizes.${size}`}
                        value={stock}
                        onChange={(e) => handleSizeChange(size, e.target.value)}
                      />
                    </div>
                    {errors[`sizes.${size}`] && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors[`sizes.${size}`]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Update Product"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {image && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle className="text-2xl font-bold">Crop Image</CardTitle>
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-2"
                onClick={closeCropper}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="aspect-square relative">
                <Cropper
                  image={image}
                  crop={crop}
                  zoom={zoom}
                  aspect={2 / 3}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                />
              </div>
              <div className="mt-4 space-y-2">
                <Label htmlFor="zoom">Zoom</Label>
                <Slider
                  id="zoom"
                  min={1}
                  max={3}
                  step={0.1}
                  value={[zoom]}
                  onValueChange={(value) => setZoom(value[0])}
                />
              </div>
              <Button onClick={saveCroppedImage} className="mt-4 w-full">
                <Save className="h-4 w-4 mr-2" />
                Save Cropped Image
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default EditProduct;
