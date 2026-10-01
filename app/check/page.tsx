import React from "react";
import Hero from "@/app/component/hero";
import Nav from "@/app/component/navbar";
import CategorySection from "@/app/component/CategorySection";
import BecomeSeller from "../component/BecomeSeller";
import DealsOffers from "../component/DealsOffers";
import HowItWorks from "../component/HowItWorks";
import NearbyStores from "../component/NearbyStores";
import Footer from "../component/Footer";
import PopularProducts from "../component/PopularProducts";

const page = () => {
  return (
    <div>
      <div>
        <Nav />
      </div>

      <main>
        <Hero />
        <CategorySection />
        <NearbyStores />
        <PopularProducts />
        <DealsOffers />
        <HowItWorks />
        <BecomeSeller />
      </main>
      <div>
        <Footer />
      </div>
    </div>
  );
};

export default page;
