"use client";

import { useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Search,
  ShoppingCart,
  User,
  Menu,
  X,
  ChevronDown,
  Store,
} from "lucide-react";

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/95 backdrop-blur-md">
      <nav className="flex h-20 w-full items-center justify-between px-6 lg:px-10 xl:px-16">

        {/* LEFT SIDE */}
        <div className="flex shrink-0 items-center gap-5">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-black text-white">
              <Store size={22} strokeWidth={2} />
            </div>

            <div className="hidden sm:block">
              <h1 className="text-lg font-bold tracking-tight text-gray-900">
                LocalKart
              </h1>

              <p className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
                Shop Local
              </p>
            </div>
          </Link>

          {/* Location */}
          <button
            type="button"
            className="hidden items-center gap-2 rounded-xl px-3 py-2 text-left transition hover:bg-gray-100 lg:flex"
          >
            <MapPin size={20} className="text-gray-700" />

            <div className="leading-tight">
              <p className="text-[11px] text-gray-500">
                Deliver to
              </p>

              <div className="flex items-center gap-1">
                <span className="max-w-32 truncate text-sm font-semibold text-gray-900">
                  Select Location
                </span>

                <ChevronDown size={14} />
              </div>
            </div>
          </button>
        </div>

        {/* CENTER SEARCH */}
        <div className="hidden flex-1 px-8 md:block">
          <div className="mx-auto w-full max-w-2xl">
            <div className="relative">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                placeholder="Search products, stores and categories..."
                className="h-12 w-full rounded-xl border border-gray-200 bg-gray-50 pl-11 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:bg-white focus:ring-2 focus:ring-gray-100"
              />
            </div>
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="hidden shrink-0 items-center gap-1 lg:flex">

          {/* Categories */}
          <Link
            href="/categories"
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-100 hover:text-gray-900"
          >
            Categories
          </Link>

          {/* Become Seller */}
          <Link
            href="/seller"
            className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-100 hover:text-gray-900"
          >
            <Store size={18} />
            Become a Seller
          </Link>

          {/* Cart */}
          <Link
            href="/cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 transition hover:bg-gray-100"
            aria-label="Shopping Cart"
          >
            <ShoppingCart size={21} />

            <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] font-bold text-white">
              0
            </span>
          </Link>

          {/* Divider */}
          <div className="mx-2 h-8 w-px bg-gray-200" />

          {/* Login */}
          <Link
            href="/login"
            className="flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-900 transition hover:border-gray-300 hover:bg-gray-50"
          >
            <User size={17} />
            Login
          </Link>
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 transition hover:bg-gray-100 lg:hidden"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* MOBILE MENU */}
      {mobileMenuOpen && (
        <div className="border-t border-gray-200 bg-white px-4 py-5 lg:hidden">

          {/* Mobile Search */}
          <div className="relative mb-5">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              placeholder="Search products or stores..."
              className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-4 text-sm outline-none focus:border-gray-400"
            />
          </div>

          {/* Mobile Location */}
          <button
            type="button"
            className="mb-3 flex w-full items-center gap-3 rounded-xl bg-gray-50 p-3 text-left"
          >
            <MapPin size={20} />

            <div>
              <p className="text-xs text-gray-500">
                Deliver to
              </p>

              <p className="text-sm font-semibold text-gray-900">
                Select Location
              </p>
            </div>

            <ChevronDown size={16} className="ml-auto" />
          </button>

          {/* Mobile Links */}
          <div className="space-y-1">

            <Link
              href="/categories"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-xl px-3 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Categories
            </Link>

            <Link
              href="/seller"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              <Store size={18} />
              Become a Seller
            </Link>

            <Link
              href="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              <ShoppingCart size={18} />
              Cart
            </Link>

            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800"
            >
              <User size={17} />
              Login
            </Link>

          </div>
        </div>
      )}
    </header>
  );
}