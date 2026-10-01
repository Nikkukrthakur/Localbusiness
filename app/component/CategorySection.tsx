"use client";

import Link from "next/link";
import {
  ShoppingBasket,
  Apple,
  Pill,
  Shirt,
  Laptop,
  Home,
  Utensils,
  BookOpen,
  ArrowRight,
} from "lucide-react";

const categories = [
  {
    name: "Grocery",
    icon: ShoppingBasket,
    href: "/categories/grocery",
  },
  {
    name: "Fruits & Vegetables",
    icon: Apple,
    href: "/categories/fruits-vegetables",
  },
  {
    name: "Pharmacy",
    icon: Pill,
    href: "/categories/pharmacy",
  },
  {
    name: "Fashion",
    icon: Shirt,
    href: "/categories/fashion",
  },
  {
    name: "Electronics",
    icon: Laptop,
    href: "/categories/electronics",
  },
  {
    name: "Home & Kitchen",
    icon: Home,
    href: "/categories/home-kitchen",
  },
  {
    name: "Food & Bakery",
    icon: Utensils,
    href: "/categories/food-bakery",
  },
  {
    name: "Books & Stationery",
    icon: BookOpen,
    href: "/categories/books-stationery",
  },
];

export default function CategorySection() {
  return (
    <section className="bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="mb-1 text-sm font-medium text-green-700">
              Categories
            </p>

            <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Shop by Category
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Find products from local businesses near you.
            </p>
          </div>

          <Link
            href="/categories"
            className="hidden items-center gap-1.5 text-sm font-medium text-gray-700 hover:text-green-700 sm:flex"
          >
            View all
            <ArrowRight size={16} />
          </Link>
        </div>

        {/* Categories */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((category) => {
            const Icon = category.icon;

            return (
              <Link
                key={category.name}
                href={category.href}
                className="group flex min-h-28 flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-3 py-4 transition hover:border-green-300 hover:bg-gray-50"
              >
                <Icon
                  size={24}
                  strokeWidth={1.8}
                  className="text-gray-700 transition group-hover:text-green-700"
                />

                <h3 className="mt-3 text-center text-sm font-medium leading-5 text-gray-900">
                  {category.name}
                </h3>
              </Link>
            );
          })}
        </div>

        {/* Mobile View All */}
        <Link
          href="/categories"
          className="mt-5 flex items-center justify-center gap-2 text-sm font-medium text-gray-700 hover:text-green-700 sm:hidden"
        >
          View all categories
          <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
