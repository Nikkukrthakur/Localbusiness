"use client";

import Image from "next/image";
import Link from "next/link";

import {
  MapPin,
  Search,
  ArrowRight,
  Store,
  ShoppingBag,
  Truck,
  Users,
} from "lucide-react";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-white">
      {/* Background Image */}
      <div className="absolute inset-0">
        <Image
          src="/new.png"
          alt="Shop local and support small businesses"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      {/* Simple Overlay */}
      <div className="absolute inset-0 bg-white/75" />

      {/* Content */}
      <div className="relative mx-auto max-w-7xl px-6 sm:px-8 lg:px-10">
        {/* Hero Content */}
        <div className="flex min-h-120 items-center">
          <div className="w-full max-w-xl py-16 lg:py-20">
            {/* Small Label */}
            <p className="mb-4 text-sm font-medium text-green-700">
              Discover Local Businesses
            </p>

            {/* Heading */}
            <h1 className="text-5xl font-bold leading-tight tracking-tight text-gray-900 sm:text-6xl">
              Shop Local.
              <span className="block text-green-700">
                Make a Bigger Impact.
              </span>
            </h1>

            {/* Description */}
            <p className="mt-5 max-w-lg text-base leading-7 text-gray-600">
              Discover products from businesses near you, support your local
              community, and enjoy convenient local delivery.
            </p>

            {/* Search */}
            <div className="mt-7 max-w-xl">
              <div className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-2 shadow-sm sm:flex-row">
                {/* Location */}
                <button
                  type="button"
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-gray-50 sm:w-44"
                >
                  <MapPin size={18} className="shrink-0 text-green-700" />

                  <div>
                    <p className="text-xs text-gray-500">Location</p>

                    <p className="text-sm font-medium text-gray-900">
                      Select location
                    </p>
                  </div>
                </button>

                {/* Search Input */}
                <div className="relative flex-1">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="text"
                    placeholder="Search products or stores"
                    className="h-12 w-full rounded-lg bg-gray-50 pl-10 pr-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:bg-gray-100"
                  />
                </div>

                {/* Search Button */}
                <button
                  type="button"
                  className="flex h-12 items-center justify-center rounded-lg bg-gray-900 px-6 text-sm font-medium text-white hover:bg-green-700"
                >
                  Search
                </button>
              </div>
            </div>

            {/* Buttons */}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/stores"
                className="flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-5 py-3 text-sm font-medium text-white hover:bg-green-700"
              >
                Explore Nearby Stores
                <ArrowRight size={16} />
              </Link>

              <Link
                href="/seller"
                className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-medium text-gray-800 hover:bg-gray-50"
              >
                <Store size={16} />
                Become a Seller
              </Link>
            </div>
          </div>
        </div>

        {/* Simple Benefits */}
        <div className="border-t border-gray-200 bg-white/90">
          <div className="grid grid-cols-1 divide-y divide-gray-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            <div className="flex items-center gap-3 px-5 py-4">
              {/* <Users size={20} className="text-gray-700" /> */}

              <div>
                <p className="text-sm font-semibold text-gray-900">
                  Support Local
                </p>

                <p className="text-xs text-gray-500">
                  Help local businesses grow
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 px-5 py-4">
              {/* <ShoppingBag size={20} className="text-gray-700" /> */}

              <div>
                <p className="text-sm font-semibold text-gray-900">
                  Local Products
                </p>

                <p className="text-xs text-gray-500">
                  Find what you need nearby
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 px-5 py-4">
              {/* <Truck size={20} className="text-gray-700" /> */}

              <div>
                <p className="text-sm font-semibold text-gray-900">
                  Fast Delivery
                </p>

                <p className="text-xs text-gray-500">
                  Delivered from nearby stores
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 px-5 py-4">
              {/* <Store size={20} className="text-gray-700" /> */}

              <div>
                <p className="text-sm font-semibold text-gray-900">
                  Trusted Stores
                </p>

                <p className="text-xs text-gray-500">
                  Discover businesses around you
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
