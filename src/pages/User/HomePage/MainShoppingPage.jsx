import { useEffect } from "react";
import Footer from "@/ReuseComponets/User/Footer";
import Header from "@/ReuseComponets/User/Header";
import ShopCatalog from "@/ReuseComponets/User/shop/ShopCatalog";

const MainShoppingPage = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <ShopCatalog />
      </main>
      <Footer />
    </div>
  );
};

export default MainShoppingPage;
