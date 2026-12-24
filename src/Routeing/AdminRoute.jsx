import { Suspense, lazy } from "react";
import { Routes, Route, Navigate, useParams } from "react-router-dom";
import AdminLayout from "@/ReuseComponets/Admin/AdminLayout";
import { PageSkeleton } from "@/ReuseComponets/Admin/common/States";

const AdminDashboard = lazy(() => import("../pages/Admin/AdminDasboard"));
const AddCategory = lazy(() => import("../pages/Admin/AddCategory"));
const AddProduct = lazy(() => import("../pages/Admin/AddProduct"));
const Product = lazy(() => import("../pages/Admin/Product"));
const EditCategory = lazy(() => import("../pages/Admin/EditCategory"));
const NewCategory = lazy(() => import("../pages/Admin/NewCategory"));
const UserList = lazy(() => import("@/pages/Admin/UserList"));
const EditProduct = lazy(() => import("@/pages/Admin/EditProduct"));
const OrderManagement = lazy(() => import("@/pages/Admin/OrderManagement"));
const AdminOrderDetail = lazy(() => import("@/pages/Admin/AdminOrderDetail"));
const Payments = lazy(() => import("@/pages/Admin/Payments"));
const PaymentDetail = lazy(() => import("@/pages/Admin/PaymentDetail"));
const Coupon = lazy(() => import("@/pages/Admin/Coupon"));
const Offer = lazy(() => import("@/pages/Admin/Offer"));
const SalesReport = lazy(() => import("@/pages/Admin/SalesReport"));
const Banner = lazy(() => import("@/pages/Admin/Banner"));
const AdminNotFound = lazy(() => import("@/pages/Admin/NotFound"));

// Old order-detail links (/admin/new/:id) still work.
function LegacyOrderRedirect() {
  const { id } = useParams();
  return <Navigate to={`/admin/orders/${id}`} replace />;
}

// The layout (sidebar + top bar) stays mounted; only the page area shows a
// skeleton while a page's code loads.
const AdminRoute = () => {
  return (
    <AdminLayout>
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/dashboard" element={<AdminDashboard />} />
          <Route path="/categories" element={<AddCategory />} />
          <Route path="/categories/add" element={<NewCategory />} />
          <Route
            path="/categories/edit/:categoryId"
            element={<EditCategory />}
          />
          <Route path="/product" element={<Product />} />
          <Route path="/product/add" element={<AddProduct />} />
          <Route path="/product/edit/:productId" element={<EditProduct />} />
          <Route path="/customers" element={<UserList />} />
          <Route path="/orders" element={<OrderManagement />} />
          <Route path="/orders/:id" element={<AdminOrderDetail />} />
          <Route path="/new/:id" element={<LegacyOrderRedirect />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/payments/:id" element={<PaymentDetail />} />
          <Route path="/coupons" element={<Coupon />} />
          <Route path="/offer" element={<Offer />} />
          <Route path="/report" element={<SalesReport />} />
          <Route path="/banner" element={<Banner />} />
          <Route path="*" element={<AdminNotFound />} />
        </Routes>
      </Suspense>
    </AdminLayout>
  );
};

export default AdminRoute;
