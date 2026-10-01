"use client";

import Link from "next/link";
import { MapPin, Star, Clock3, ArrowRight, ShoppingBag } from "lucide-react";

const stores = [
  {
    id: 1,
    name: "Fresh Mart",
    category: "Grocery & Daily Needs",
    rating: 4.8,
    distance: "0.8 km",
    delivery: "20–30 min",
    status: "Open",
    image: "/local.png",
  },
  {
    id: 2,
    name: "Green Basket",
    category: "Fruits & Vegetables",
    rating: 4.7,
    distance: "1.2 km",
    delivery: "25–35 min",
    status: "Open",
    image: "/local.png",
  },
  {
    id: 3,
    name: "City Pharmacy",
    category: "Pharmacy & Healthcare",
    rating: 4.9,
    distance: "1.5 km",
    delivery: "15–25 min",
    status: "Open",
    image: "/local.png",
  },
  {
    id: 4,
    name: "Style Corner",
    category: "Fashion & Lifestyle",
    rating: 4.6,
    distance: "2.1 km",
    delivery: "30–40 min",
    status: "Closed",
    image: "/local.png",
  },
];

export default function NearbyStores() {
  return (
    <section className="bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="mb-1 text-sm font-medium text-green-700">Near You</p>

            <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Nearby Stores
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Discover local businesses and products around you.
            </p>
          </div>

          <Link
            href="/stores"
            className="hidden items-center gap-1.5 text-sm font-medium text-gray-700 hover:text-green-700 sm:flex"
          >
            View all stores
            <ArrowRight size={16} />
          </Link>
        </div>

        {/* Store Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stores.map((store) => (
            <div
              key={store.id}
              className="overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:border-gray-300 hover:shadow-sm"
            >
              {/* Image */}
              <div className="relative h-40 bg-gray-100">
                <img
                  src={store.image}
                  alt={store.name}
                  className="h-full w-full object-cover"
                />

                {/* Status */}
                <span
                  className={`absolute left-3 top-3 rounded-md bg-white px-2 py-1 text-xs font-medium ${
                    store.status === "Open" ? "text-green-700" : "text-gray-500"
                  }`}
                >
                  {store.status}
                </span>
              </div>

              {/* Details */}
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">
                      {store.name}
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      {store.category}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 text-xs font-medium text-gray-700">
                    <Star
                      size={13}
                      className="text-yellow-500"
                      fill="currentColor"
                    />
                    {store.rating}
                  </div>
                </div>

                {/* Store Info */}
                <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <MapPin size={13} />
                    {store.distance}
                  </span>

                  <span className="flex items-center gap-1">
                    <Clock3 size={13} />
                    {store.delivery}
                  </span>
                </div>

                {/* Button */}
                <Link
                  href={`/stores/${store.id}`}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-800 hover:border-gray-900 hover:bg-gray-900 hover:text-white"
                >
                  <ShoppingBag size={15} />
                  View Store
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile View All */}
        <Link
          href="/stores"
          className="mt-5 flex items-center justify-center gap-2 text-sm font-medium text-gray-700 hover:text-green-700 sm:hidden"
        >
          View all stores
          <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
