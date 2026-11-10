"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  MapPin,
  ShieldCheck,
} from "lucide-react";

import { useCart } from "../context/CartContext";

export default function CartPage() {
  const {
    items,
    updateQuantity,
    removeItem,
    subtotal,
    itemCount,
    isCartLoaded,
  } = useCart();

  if (!isCartLoaded) {
    return (
      <main className="min-h-screen bg-white px-6 py-20">
        <div className="mx-auto max-w-6xl animate-pulse">
          <div className="h-8 w-48 bg-[#F0F0F0]" />
          <div className="mt-10 h-48 bg-[#F0F0F0]" />
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white px-6">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center bg-[#F5F5F5]">
            <ShoppingBag size={32} strokeWidth={1.5} />
          </div>

          <h1 className="mt-7 text-3xl font-bold tracking-tight">
            Your cart is empty
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#777777]">
            Discover products from local businesses and add your favourites to
            your cart.
          </p>

          <Link
            href="/"
            className="mt-7 inline-flex items-center justify-center gap-2 bg-black px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#333333]"
          >
            <ArrowLeft size={16} />
            Continue shopping
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[#777777] transition hover:text-black"
          >
            <ArrowLeft size={16} />
            Continue shopping
          </Link>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#888888]">
                Your shopping bag
              </p>

              <h1 className="mt-2 text-4xl font-bold tracking-tight">
                Shopping Cart
              </h1>
            </div>

            <p className="text-sm text-[#777777]">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_360px]">
          {/* Cart Items */}
          <section>
            <div className="border-b border-[#EAEAEA] pb-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider">
                Cart Items
              </h2>
            </div>

            <div className="divide-y divide-[#EAEAEA]">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-5 py-7 sm:flex-row"
                >
                  {/* Product Image */}
                  <div className="relative h-36 w-full shrink-0 bg-[#F5F5F5] sm:w-36">
                    {item.image_url ? (
                      // <Image
                      //   src={item.image_url}
                      //   alt={item.name}
                      //   fill
                      //   sizes="144px"
                      //   className="object-cover"
                      // />
                      <Image
                        src={item.image_url}
                        alt={item.name}
                        fill
                        sizes="144px"
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <ShoppingBag size={30} className="text-[#AAAAAA]" />
                      </div>
                    )}
                  </div>

                  {/* Product Details */}
                  <div className="flex flex-1 flex-col justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold">{item.name}</h3>

                      <p className="mt-1 text-sm text-[#777777]">
                        Sold by {item.business_name}
                      </p>

                      {item.business_city && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-[#888888]">
                          <MapPin size={12} />
                          {item.business_city}
                        </p>
                      )}

                      <p className="mt-3 text-base font-semibold">
                        ₹{item.price.toFixed(2)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      {/* Quantity Controls */}
                      <div className="flex items-center border border-[#EAEAEA]">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                          aria-label={`Decrease ${item.name} quantity`}
                          className="flex h-10 w-10 items-center justify-center transition hover:bg-[#F3F3F3] disabled:opacity-30"
                        >
                          <Minus size={14} />
                        </button>

                        <span className="min-w-10 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.stock}
                          aria-label={`Increase ${item.name} quantity`}
                          className="flex h-10 w-10 items-center justify-center transition hover:bg-[#F3F3F3] disabled:opacity-30"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      {/* Remove Item */}
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="flex items-center gap-2 text-xs font-medium text-[#777777] transition hover:text-black"
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    </div>
                  </div>

                  {/* Item Total */}
                  <div className="text-right sm:min-w-24">
                    <p className="text-sm font-semibold">
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Order Summary */}
          <aside className="h-fit border border-[#EAEAEA] p-6">
            <h2 className="text-lg font-semibold">Order Summary</h2>

            <div className="mt-7 space-y-4 text-sm">
              <div className="flex justify-between text-[#666666]">
                <span>Subtotal ({itemCount} items)</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>

              <div className="flex justify-between text-[#666666]">
                <span>Delivery fee</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="border-t border-[#EAEAEA] pt-5">
                <div className="flex justify-between text-base font-bold">
                  <span>Estimated total</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>

                <p className="mt-2 text-xs text-[#888888]">
                  Delivery charges, if applicable, will be confirmed during
                  checkout.
                </p>
              </div>
            </div>

            <Link
              href="/checkout"
              className="mt-7 flex w-full items-center justify-center gap-2 bg-black px-5 py-4 text-sm font-semibold !text-white transition hover:bg-[#333333] active:scale-[0.99]"
            >
              <span className="!text-white">Proceed to Checkout</span>
              <ArrowLeft size={16} className="rotate-180 !text-white" />
            </Link>

            <div className="mt-5 flex items-start gap-3 border-t border-[#EAEAEA] pt-5">
              <ShieldCheck size={19} className="shrink-0 text-[#666666]" />

              <p className="text-xs leading-5 text-[#777777]">
                Your order will be processed securely through LocalLink and the
                selected local business.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
