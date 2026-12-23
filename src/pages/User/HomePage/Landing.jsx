import Footer from "@/ReuseComponets/User/Footer";
import Header from "@/ReuseComponets/User/Header";
import HeroSection from "@/ReuseComponets/User/HeroSection";
import ProductSection from "@/ReuseComponets/User/home/ProductSection";
import StoreBenefits from "@/ReuseComponets/User/home/StoreBenefits";

const Landing = () => {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <h1 className="sr-only">Cozway: men&apos;s shirts</h1>
        <HeroSection />
        <StoreBenefits />
        <ProductSection
          id="new-arrivals"
          title="New arrivals"
          subtitle="The latest shirts in the store."
          endpoint="/users/latest"
        />
        <ProductSection
          id="casual"
          title="Casual collection"
          subtitle="Easy everyday shirts, tucked or untucked."
          endpoint="/users/casual"
          className="bg-neutral-50"
        />
        <ProductSection
          id="formal"
          title="Formal collection"
          subtitle="Sharp shirts for work and occasions."
          endpoint="/users/formal"
        />
      </main>
      <Footer />
    </div>
  );
};

export default Landing;
