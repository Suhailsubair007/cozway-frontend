import { lazy, useEffect } from "react";
import { Navigate, Routes, Route, useParams } from "react-router-dom";
import UserLoginProtect from "./Protected_Routing/user/UserLoginProtect";
import UserPrivate from "./Protected_Routing/user/UserPrivate";
import StoreLayout, {
  AuthPagesLayout,
  ScrollToTop,
} from "@/ReuseComponets/User/StoreLayout";

// Every page's code is downloaded the first time it's opened.
const loadShop = () => import("@/pages/User/HomePage/MainShoppingPage");
const loadProduct = () => import("@/pages/User/HomePage/PurchasePage");
const loadCart = () => import("@/pages/User/HomePage/CartPage");

const Landing = lazy(() => import("../pages/User/HomePage/Landing"));
const Login = lazy(() => import("../pages/User/login/Login"));
const Signup = lazy(() => import("../pages/User/login/Signup"));
const PurchasePage = lazy(loadProduct);
const MainShoppingPage = lazy(loadShop);
const ProfilePage = lazy(() => import("@/pages/User/ProfilePage"));
const ProfileUpdate = lazy(() => import("@/ReuseComponets/User/ProfileUpdate"));
const Address = lazy(() => import("@/ReuseComponets/User/Address"));
const CartPage = lazy(loadCart);
const Checkout = lazy(() => import("@/pages/User/Checkout"));
const OrderDetail = lazy(() => import("@/ReuseComponets/User/orderDetailPage"));
const MyOrders = lazy(() => import("@/ReuseComponets/User/MyOrder"));
const ForgotPassword = lazy(() => import("@/pages/User/login/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/User/login/ResetPassword"));
const WishlistPage = lazy(() => import("@/pages/User/WishlistPage"));
const UserWallet = lazy(() => import("@/pages/User/UserWallet"));
const DisplayCoupens = lazy(() => import("@/pages/User/DisplayCoupens"));
const ChangePassword = lazy(() => import("@/pages/User/ChangePassword"));
const ReferralCode = lazy(() => import("@/pages/User/ReferealOffer"));
const StoryPage = lazy(() => import("@/pages/User/HomePage/StoryPage"));
const ContactUsPage = lazy(() => import("@/pages/User/HomePage/ContactUsPage"));
const NotFound = lazy(() => import("@/pages/User/404"));

// Once the browser is idle after the first page, fetch the code for the
// pages shoppers open next (shop, product, cart), so going to them doesn't
// wait on the network. A failed prefetch is harmless: the page loads on click.
function usePrefetchLikelyPages() {
  useEffect(() => {
    const prefetch = () => {
      for (const load of [loadShop, loadProduct, loadCart]) load().catch(() => {});
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(prefetch, 3000);
    return () => window.clearTimeout(id);
  }, []);
}

// Order pages used to live at /orders/:id; they open in My account now.
function OldOrderLink() {
  const { id } = useParams();
  return <Navigate to={`/profile/orders/${id}`} replace />;
}

const loggedInOnly = (page) => <UserPrivate>{page}</UserPrivate>;
const loggedOutOnly = (page) => <UserLoginProtect>{page}</UserLoginProtect>;

const UserRoute = () => {
  usePrefetchLikelyPages();

  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Store pages: one header and footer that stay put (StoreLayout). */}
        <Route element={<StoreLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/story" element={<StoryPage />} />
          <Route path="/contact" element={<ContactUsPage />} />

          <Route path="/shop" element={loggedInOnly(<MainShoppingPage />)} />
          <Route path="/product/:id" element={loggedInOnly(<PurchasePage />)} />
          <Route path="/cart" element={loggedInOnly(<CartPage />)} />
          <Route path="/wishlist" element={loggedInOnly(<WishlistPage />)} />
          <Route path="/checkout" element={loggedInOnly(<Checkout />)} />
          <Route path="/orders/:id" element={<OldOrderLink />} />

          <Route path="/profile" element={loggedInOnly(<ProfilePage />)}>
            <Route index element={<ProfileUpdate />} />
            <Route path="delivery-address" element={<Address />} />
            <Route path="orders" element={<MyOrders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="wallet" element={<UserWallet />} />
            <Route path="coupons" element={<DisplayCoupens />} />
            <Route path="change-password" element={<ChangePassword />} />
            <Route path="referal" element={<ReferralCode />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Login pages: their own full-page layout, no site header. */}
        <Route element={<AuthPagesLayout />}>
          <Route path="/login" element={loggedOutOnly(<Login />)} />
          <Route path="/signup" element={loggedOutOnly(<Signup />)} />
          <Route path="/forgotPassword" element={loggedOutOnly(<ForgotPassword />)} />
          <Route path="/reset-password" element={loggedOutOnly(<ResetPassword />)} />
        </Route>
      </Routes>
    </>
  );
};

export default UserRoute;
