import { useEffect } from "react";
import Footer from "@/ReuseComponets/User/Footer";
import Header from "@/ReuseComponets/User/Header";
import OurStory from "@/ReuseComponets/User/OruStory";

const StoryPage = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <OurStory />
      </main>
      <Footer />
    </div>
  );
};

export default StoryPage;
