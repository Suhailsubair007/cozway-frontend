import { useEffect } from "react";
import Footer from "@/ReuseComponets/User/Footer";
import Header from "@/ReuseComponets/User/Header";
import ContactUs from "@/ReuseComponets/User/ContactUs";

const ContactUsPage = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <ContactUs />
      </main>
      <Footer />
    </div>
  );
};

export default ContactUsPage;
