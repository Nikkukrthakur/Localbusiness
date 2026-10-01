"use client";

import Image from "next/image";
import Link from "next/link";

import { ShoppingCart, Star, ArrowRight, MapPin } from "lucide-react";

const products = [
  {
    id: 1,
    name: "Fresh Red Apples",
    store: "Green Basket",
    category: "Fruits & Vegetables",
    price: 140,
    originalPrice: 170,
    discount: "18% OFF",
    rating: 4.8,
    reviews: 124,
    image: "/local.png",
  },
  {
    id: 2,
    name: "Basmati Rice 5kg",
    store: "Fresh Mart",
    category: "Grocery",
    price: 499,
    originalPrice: 560,
    discount: "11% OFF",
    rating: 4.7,
    reviews: 89,
    image: "/local.png",
  },
  {
    id: 3,
    name: "Fresh Milk 1 Litre",
    store: "Fresh Mart",
    category: "Dairy",
    price: 60,
    originalPrice: 68,
    discount: "12% OFF",
    rating: 4.9,
    reviews: 156,
    image: "/local.png",
  },
  {
    id: 4,
    name: "Premium Cotton T-Shirt",
    store: "Style Corner",
    category: "Fashion",
    price: 499,
    originalPrice: 699,
    discount: "29% OFF",
    rating: 4.6,
    reviews: 73,
    image: "/local.png",
  },
  {
    id: 5,
    name: "Whole Wheat Bread",
    store: "Daily Bakery",
    category: "Food & Bakery",
    price: 45,
    originalPrice: 55,
    discount: "18% OFF",
    rating: 4.8,
    reviews: 92,
    image: "/local.png",
  },
  {
    id: 6,
    name: "Wireless Earphones",
    store: "Tech World",
    category: "Electronics",
    price: 799,
    originalPrice: 999,
    discount: "20% OFF",
    rating: 4.5,
    reviews: 61,
    image: "/local.png",
  },
];

export default function PopularProducts() {
  return (
    <section className="bg-gray-50 py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="mb-1 text-sm font-medium text-green-700">
              Local Favorites
            </p>

            <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Popular Products
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Popular products from local businesses near you.
            </p>
          </div>

          <Link
            href="/products"
            className="hidden items-center gap-1.5 text-sm font-medium text-gray-700 hover:text-green-700 sm:flex"
          >
            View all products
            <ArrowRight size={16} />
          </Link>
        </div>

        {/* Product Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <div
              key={product.id}
              className="overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:border-gray-300 hover:shadow-sm"
            >
              {/* Image */}
              <div className="relative h-48 bg-gray-100">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover"
                />

                {/* Discount */}
                <span className="absolute left-3 top-3 rounded-md bg-white px-2 py-1 text-xs font-semibold text-green-700">
                  {product.discount}
                </span>
              </div>

              {/* Details */}
              <div className="p-4">
                <p className="text-xs font-medium text-green-700">
                  {product.category}
                </p>

                <h3 className="mt-1 text-base font-semibold text-gray-900">
                  {product.name}
                </h3>

                {/* Store */}
                <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
                  <MapPin size={13} />
                  {product.store}
                </div>

                {/* Rating */}
                <div className="mt-3 flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <Star
                      size={14}
                      className="text-yellow-500"
                      fill="currentColor"
                    />

                    <span className="text-xs font-medium text-gray-700">
                      {product.rating}
                    </span>
                  </div>

                  <span className="text-xs text-gray-400">
                    ({product.reviews})
                  </span>
                </div>

                {/* Price */}
                <div className="mt-3 flex items-center gap-2">
                  <span className="text-lg font-bold text-gray-900">
                    ₹{product.price}
                  </span>

                  <span className="text-sm text-gray-400 line-through">
                    ₹{product.originalPrice}
                  </span>
                </div>

                {/* Button */}
                <button
                  type="button"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-800 hover:border-gray-900 hover:bg-gray-900 hover:text-white"
                >
                  <ShoppingCart size={15} />
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile View All */}
        <Link
          href="/products"
          className="mt-5 flex items-center justify-center gap-2 text-sm font-medium text-gray-700 hover:text-green-700 sm:hidden"
        >
          View all products
          <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
