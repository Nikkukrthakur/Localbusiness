import React from "react";
import Navbar from "./navbar";
import FeaturedProducts from "./FeaturedProducts";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  MapPin,
  Store,
  ShoppingBag,
  Truck,
  Menu,
  ShieldCheck,
} from "lucide-react";

const categories = [
  {
    name: "Fresh groceries",
    subtitle: "Everyday essentials",
    image:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85",
    search: "groceries",
  },
  {
    name: "Fashion",
    subtitle: "Style around you",
    image:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=85",
    search: "fashion",
  },
  {
    name: "Home & living",
    subtitle: "Make yourself at home",
    image:
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85",
    search: "home",
  },
  {
    name: "Electronics",
    subtitle: "Technology nearby",
    image:
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=900&q=85",
    search: "electronics",
  },
  {
    name: "Beauty & care",
    subtitle: "Your daily essentials",
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85",
    search: "beauty",
  },
  {
    name: "Food & dining",
    subtitle: "Something delicious",
    image:
      "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=85",
    search: "food",
  },
];

const benefits = [
  {
    number: "01",
    icon: MapPin,
    title: "Discover what's nearby",
    description:
      "Explore businesses and products available in your neighbourhood.",
  },
  {
    number: "02",
    icon: ShoppingBag,
    title: "Make informed choices",
    description: "Compare local product options, prices and availability.",
  },
  {
    number: "03",
    icon: Store,
    title: "Support local commerce",
    description:
      "Find independent businesses and make local shopping part of your routine.",
  },
];

const HomePage = () => {
  return (
    // <main className="min-h-screen overflow-hidden bg-white text-[#171717]">
    <main className="min-h-screen overflow-x-clip bg-white text-[#171717]">
      {/* Announcement */}
      <div className="bg-[#111111] px-4 py-2.5 text-center text-[11px] font-medium tracking-[0.08em] text-white sm:text-xs">
        DISCOVER LOCAL. SHOP DIFFERENTLY.
      </div>

      {/* Navbar */}
      <Navbar />

      {/* Hero */}
      <section className="relative">
        {/* <div className="container-main grid min-h-[650px] items-center gap-12 py-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-8 lg:py-16"> */}
        <div className="container-main grid min-h-[620px] items-center gap-10 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:py-14">
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 border border-[#E5E5E5] bg-[#F7F7F7] px-3.5 py-2.5 text-[10px] font-bold tracking-[0.16em] text-[#555555] sm:text-xs">
              <MapPin size={14} />
              YOUR NEIGHBOURHOOD MARKETPLACE
            </div>

            {/* <h1 className="max-w-[650px] text-[47px] leading-[1.02] font-bold tracking-[-0.075em] sm:text-6xl lg:text-[76px]"> */}
            <h1 className="text-[43px] leading-[1.06] font-bold tracking-[-0.075em] sm:text-6xl lg:text-[62px] xl:text-[68px]">
              <span className="block whitespace-nowrap">
                Your neighbourhood.
              </span>
              <span className="mt-2 block whitespace-nowrap text-[#858585]">
                Your marketplace.
              </span>
            </h1>

            <p className="mt-7 max-w-[470px] text-base leading-8 text-[#707070] sm:text-lg">
              A more thoughtful way to shop local. Discover nearby businesses,
              explore products and find what's available around you.
            </p>

            {/* Search */}
            <form
              action="/products"
              method="GET"
              role="search"
              className="mt-7 flex max-w-[570px] flex-col gap-2 border border-[#E3E3E3] bg-white p-2 shadow-[0_12px_45px_rgba(0,0,0,0.06)] sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                <Search size={19} className="shrink-0 text-[#777777]" />
                <input
                  type="search"
                  name="search"
                  aria-label="Search products or stores"
                  placeholder="What are you looking for?"
                  className="h-11 w-full min-w-0 bg-transparent text-sm text-[#171717] outline-none placeholder:text-[#A0A0A0]"
                />
              </div>

              <button
                type="submit"
                style={{ backgroundColor: "#111111", color: "#FFFFFF" }}
                className="inline-flex h-12 items-center justify-center gap-2 px-7 text-sm font-semibold transition hover:!bg-[#444444]"
              >
                <span className="!text-white">Explore</span>
                <ArrowRight size={16} className="!text-white" />
              </button>
            </form>

            <p className="mt-3 text-xs text-[#999999]">
              Search for products and discover local businesses.
            </p>

            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-4 text-xs font-medium text-[#555555] sm:text-sm">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck size={17} />
                Local discovery
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin size={17} />
                Neighbourhood focused
              </span>
            </div>
          </div>

          {/* Hero image */}
          {/* <div className="relative min-h-[390px] sm:min-h-[500px] lg:min-h-[540px]"> */}
          <div className="group relative min-h-[390px] overflow-hidden bg-[#EEEEEE] sm:min-h-[500px] lg:min-h-[560px]">
            <div className="absolute inset-0 bg-[#EEEEEE]" />

            <div
              role="img"
              aria-label="Modern retail shopping space"
              className="absolute inset-0 scale-100 bg-cover bg-center transition-transform duration-1000 group-hover:scale-[1.03]"
              style={{
                backgroundImage:
                  "url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=90')",
              }}
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-black/10" />

            <div className="absolute left-6 top-6 border border-white/50 bg-white/90 px-4 py-2.5 text-[10px] font-bold tracking-[0.16em] text-[#171717] sm:left-8 sm:top-8">
              THE LOCAL EDIT
            </div>

            <div className="absolute bottom-7 left-6 right-6 text-white sm:bottom-10 sm:left-10 sm:right-10">
              <p className="text-[10px] font-semibold tracking-[0.22em] text-white/75">
                LOCAL COMMERCE, REIMAGINED
              </p>

              <h2 className="mt-3 max-w-[450px] text-3xl leading-tight font-bold tracking-[-0.055em] sm:text-5xl">
                Find something
                <span className="block text-white/70">closer to home.</span>
              </h2>

              <Link
                href="/stores"
                className="mt-6 inline-flex items-center gap-2 border-b border-white pb-2 text-sm font-semibold text-white transition hover:gap-4"
              >
                Discover local stores
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="border-t border-[#EAEAEA] py-20 sm:py-24">
        <div className="container-main">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-bold tracking-[0.22em] text-[#858585]">
                EXPLORE THE NEIGHBOURHOOD
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.06em] sm:text-5xl">
                Discover by category.
              </h2>
              <p className="mt-3 max-w-[470px] text-sm leading-7 text-[#777777]">
                Explore different kinds of products and discover what's
                available in your local area.
              </p>
            </div>

            <Link
              href="/products"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#111111] transition hover:text-[#777777]"
            >
              Explore marketplace
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="mt-11 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {categories.map((category) => (
              <Link
                key={category.name}
                href={`/products?search=${encodeURIComponent(category.search)}`}
                className="group min-w-0"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-[#EEEEEE]">
                  <div
                    role="img"
                    aria-label={category.name}
                    className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-105"
                    style={{
                      backgroundImage: `url('${category.image}')`,
                    }}
                  />

                  <div className="absolute inset-0 bg-black/10 transition group-hover:bg-black/25" />

                  <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center bg-white text-black transition group-hover:bg-black group-hover:text-white">
                    <ArrowUpRight size={17} />
                  </span>
                </div>

                <h3 className="mt-4 text-sm font-bold tracking-tight">
                  {category.name}
                </h3>
                <p className="mt-1 text-[11px] text-[#888888]">
                  {category.subtitle}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured products from the backend */}
      <FeaturedProducts />

      {/* Brand story */}
      <section className="bg-[#F4F4F4] py-20 sm:py-24">
        <div className="container-main grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          {/* <div
            role="img"
            aria-label="Independent local retail shop interior"
            className="min-h-[350px] bg-cover bg-center sm:min-h-[470px]"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1604719312566-8912e9c8a213?auto=format&fit=crop&w=1400&q=85')",
            }}
          /> */}

          <div
            role="img"
            aria-label="Premium independent retail store interior"
            className="relative min-h-[350px] overflow-hidden bg-[#e8e8e8] bg-cover bg-center sm:min-h-[470px]"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=85')",
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

            <span className="absolute bottom-5 left-5 bg-white px-4 py-3 text-[10px] font-bold tracking-[0.16em] text-black">
              SUPPORT LOCAL BUSINESSES
            </span>
          </div>

          <div>
            <p className="text-[10px] font-bold tracking-[0.22em] text-[#858585]">
              MORE THAN JUST SHOPPING
            </p>

            <h2 className="mt-5 text-4xl leading-[1.08] font-bold tracking-[-0.065em] sm:text-6xl">
              Every neighbourhood
              <span className="block text-[#858585]">
                has something special.
              </span>
            </h2>

            <p className="mt-6 max-w-[450px] text-sm leading-8 text-[#707070] sm:text-base">
              Behind every local business is a story, a service and a community.
              LocalLink brings these businesses closer to the people who live
              around them.
            </p>

            {/* Explore local businesses */}
            <Link
              href="/stores"
              style={{ backgroundColor: "#111111", color: "#FFFFFF" }}
              className="mt-8 inline-flex items-center gap-3 px-7 py-4 text-sm font-semibold transition hover:!bg-[#444444]"
            >
              <span className="!text-white">Explore local businesses</span>
              <ArrowRight size={17} className="!text-white" />
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 sm:py-24">
        <div className="container-main">
          <div className="max-w-[650px]">
            <p className="text-[10px] font-bold tracking-[0.22em] text-[#858585]">
              A SIMPLE EXPERIENCE
            </p>

            <h2 className="mt-4 text-3xl font-bold tracking-[-0.06em] sm:text-5xl">
              Local shopping,
              <span className="block text-[#858585]">
                made more accessible.
              </span>
            </h2>
          </div>

          <div className="mt-12 grid gap-0 border-y border-[#E6E6E6] md:grid-cols-3">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;

              return (
                <article
                  key={benefit.number}
                  className={`py-8 md:px-7 md:py-10 ${
                    index !== 0
                      ? "border-t border-[#E6E6E6] md:border-t-0 md:border-l"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center bg-[#F1F1F1]">
                      <Icon size={22} strokeWidth={1.6} />
                    </span>
                    <span className="text-xs tracking-widest text-[#AAAAAA]">
                      {benefit.number}
                    </span>
                  </div>

                  <h3 className="mt-8 text-lg font-bold">{benefit.title}</h3>

                  <p className="mt-3 max-w-[290px] text-sm leading-7 text-[#777777]">
                    {benefit.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Seller section */}
      <section className="container-main pb-20 sm:pb-24">
        <div className="relative overflow-hidden bg-[#111111] px-7 py-14 text-white sm:px-12 sm:py-16 lg:px-16">
          <div className="absolute -right-20 -top-36 h-96 w-96 rounded-full border border-white/10" />
          <div className="absolute -right-8 -top-24 h-72 w-72 rounded-full border border-white/10" />

          <div className="relative z-10 flex flex-col items-start justify-between gap-10 md:flex-row md:items-center">
            <div className="max-w-[590px]">
              <p className="text-[10px] font-bold tracking-[0.22em] text-[#AAAAAA]">
                FOR BUSINESS OWNERS
              </p>

              <h2 className="mt-5 text-3xl leading-tight font-bold tracking-[-0.06em] sm:text-5xl">
                Your business deserves
                <span className="block text-[#999999]">to be discovered.</span>
              </h2>

              <p className="mt-5 max-w-[470px] text-sm leading-7 text-white/60">
                Showcase your products, manage your business and connect with
                customers in your neighbourhood.
              </p>
            </div>

            {/* Start selling */}
            <Link
              href="/register"
              style={{ backgroundColor: "#FFFFFF", color: "#111111" }}
              className="inline-flex shrink-0 items-center gap-3 px-7 py-4 text-sm font-bold transition hover:!bg-[#DDDDDD]"
            >
              <span className="!text-black">Start selling</span>
              <ArrowRight size={17} className="!text-black" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#EAEAEA] bg-white">
        <div className="container-main grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center bg-[#111111] text-white">
                <Store size={20} />
              </span>

              <span className="text-xl font-bold tracking-[-0.065em]">
                Local<span className="text-[#858585]">Link</span>
              </span>
            </Link>

            <p className="mt-4 max-w-[340px] text-sm leading-7 text-[#777777]">
              Connecting neighbourhoods with local businesses, products and
              everyday shopping.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold">Explore</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-[#777777]">
              <Link href="/" className="hover:text-black">
                Home
              </Link>
              <Link href="/products" className="hover:text-black">
                Products
              </Link>
              <Link href="/stores" className="hover:text-black">
                Stores
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold">Account</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-[#777777]">
              <Link href="/login" className="hover:text-black">
                Log in
              </Link>
              <Link href="/register" className="hover:text-black">
                Create account
              </Link>
              <Link href="/register" className="hover:text-black">
                Become a seller
              </Link>
            </div>
          </div>
        </div>

        <div className="border-t border-[#EAEAEA]">
          <div className="container-main flex flex-col gap-3 py-6 text-xs text-[#999999] sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} LocalLink. All rights reserved.</p>
            <p>Your neighbourhood. Your marketplace.</p>
          </div>
        </div>
      </footer>
    </main>
  );
};

export default HomePage;
