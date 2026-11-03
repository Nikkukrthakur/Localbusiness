"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  LoaderCircle,
} from "lucide-react";

import { useCart } from "../context/CartContext";
import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type CreatedOrder = {
  orderId: string;
  businessId: string;
  totalAmount: number;
};

export default function CheckoutPage() {
  const router = useRouter();

  const { items, subtotal, itemCount, isCartLoaded, removeItem } = useCart();

  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [createdOrders, setCreatedOrders] = useState<CreatedOrder[]>([]);

  const groupedItems = items.reduce<Record<string, typeof items>>(
    (groups, item) => {
      if (!groups[item.business_id]) {
        groups[item.business_id] = [];
      }

      groups[item.business_id].push(item);
      return groups;
    },
    {},
  );

  const businessCount = Object.keys(groupedItems).length;

  const handlePlaceOrder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) return;

    setError("");
    setSuccessMessage("");

    const address = deliveryAddress.trim();

    if (address.length < 10 || address.length > 1000) {
      setError("Please enter a valid delivery address (10–1000 characters).");
      return;
    }

    if (!API_URL) {
      setError("Backend API URL is not configured.");
      return;
    }

    setLoading(true);

    try {
      // Get the current authenticated Supabase session.
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw new Error("Unable to verify your login session.");
      }

      if (!session?.access_token) {
        router.push("/login");
        return;
      }

      const successfulOrders: CreatedOrder[] = [];
      const successfulProductIds: string[] = [];
      const failedBusinesses: string[] = [];

      // Create one order for each business.
      for (const [businessId, businessItems] of Object.entries(groupedItems)) {
        try {
          const response = await fetch(`${API_URL}/api/orders`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({
              businessId,
              items: businessItems.map((item) => ({
                productId: item.id,
                quantity: item.quantity,
              })),
              deliveryAddress: address,
            }),
          });

          const result = await response.json().catch(() => null);

          if (!response.ok || !result?.success) {
            throw new Error(
              result?.message ||
                `Order failed for ${businessItems[0]?.business_name || "a seller"}.`,
            );
          }

          successfulOrders.push({
            orderId: result.order?.id ?? result.orderId,
            businessId,
            totalAmount: Number(
              result.order?.totalAmount ?? result.totalAmount ?? 0,
            ),
          });

          successfulProductIds.push(...businessItems.map((item) => item.id));
        } catch (orderError) {
          console.error(`Order failed for business ${businessId}:`, orderError);
          failedBusinesses.push(businessId);
        }
      }

      // Remove only products belonging to successfully created orders.
      successfulProductIds.forEach((productId) => {
        removeItem(productId);
      });

      setCreatedOrders(successfulOrders);

      if (successfulOrders.length > 0 && failedBusinesses.length === 0) {
        setSuccessMessage("Your order has been placed successfully!");
        setDeliveryAddress("");
      } else if (successfulOrders.length > 0) {
        setError(
          `${successfulOrders.length} order(s) placed successfully. ${failedBusinesses.length} seller order(s) failed. Your remaining items are still in your cart.`,
        );
      } else {
        setError(
          "We couldn't place your order. Please check your stock and try again.",
        );
      }
    } catch (checkoutError) {
      console.error("Checkout failed:", checkoutError);

      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isCartLoaded) {
    return (
      <main className="min-h-screen bg-white px-6 py-20">
        <div className="mx-auto max-w-5xl animate-pulse">
          <div className="h-8 w-48 bg-gray-100" />
          <div className="mt-8 h-64 bg-gray-100" />
        </div>
      </main>
    );
  }

  if (items.length === 0 && createdOrders.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white px-6">
        <div className="max-w-md text-center">
          <ShoppingBag size={42} className="mx-auto text-gray-400" />

          <h1 className="mt-6 text-2xl font-bold">Your cart is empty</h1>

          <p className="mt-3 text-sm text-gray-500">
            Add some products before proceeding to checkout.
          </p>

          <Link
            href="/products"
            className="mt-6 inline-flex bg-black px-7 py-3 text-sm font-semibold text-white hover:bg-gray-800"
          >
            Explore products
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/cart"
          className="inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-black"
        >
          <ArrowLeft size={16} />
          Back to cart
        </Link>

        <div className="mt-7">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">
            Almost there
          </p>

          <h1 className="mt-2 text-4xl font-bold tracking-tight">Checkout</h1>

          <p className="mt-2 text-sm text-gray-500">
            Complete your delivery details to place your order.
          </p>
        </div>

        {successMessage && (
          <div
            role="status"
            className="mt-8 border border-green-200 bg-green-50 p-5"
          >
            <h2 className="font-semibold text-green-800">{successMessage}</h2>

            <p className="mt-2 text-sm text-green-700">
              {createdOrders.length} order(s) created successfully.
            </p>

            {createdOrders.map((order) => (
              <p key={order.orderId} className="mt-2 text-xs text-green-800">
                Order ID: {order.orderId}
              </p>
            ))}

            <Link
              href="/"
              className="mt-4 inline-block text-sm font-semibold text-green-900 underline"
            >
              Continue shopping
            </Link>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {items.length > 0 && (
          <form
            onSubmit={handlePlaceOrder}
            className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_360px]"
          >
            {/* Delivery Details */}
            <section>
              <div className="border-b border-gray-200 pb-4">
                <div className="flex items-center gap-3">
                  <MapPin size={20} />
                  <h2 className="text-lg font-semibold">Delivery Address</h2>
                </div>

                <p className="mt-2 text-sm text-gray-500">
                  Enter the complete address where you want your products
                  delivered.
                </p>
              </div>

              <div className="mt-6">
                <label
                  htmlFor="deliveryAddress"
                  className="mb-2 block text-sm font-semibold"
                >
                  Full delivery address
                </label>

                <textarea
                  id="deliveryAddress"
                  name="deliveryAddress"
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={5}
                  value={deliveryAddress}
                  onChange={(event) => setDeliveryAddress(event.target.value)}
                  placeholder="House number, street, area, city, state, PIN code..."
                  className="w-full resize-y border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-black"
                />

                <p className="mt-2 text-xs text-gray-400">
                  {deliveryAddress.length}/1000 characters
                </p>
              </div>

              <div className="mt-10 border-b border-gray-200 pb-4">
                <h2 className="text-lg font-semibold">Order Items</h2>

                <p className="mt-1 text-sm text-gray-500">
                  Your order will be separated by seller.
                </p>
              </div>

              <div className="mt-5 space-y-6">
                {Object.entries(groupedItems).map(
                  ([businessId, businessItems]) => (
                    <div
                      key={businessId}
                      className="border border-gray-200 p-5"
                    >
                      <h3 className="font-semibold">
                        {businessItems[0]?.business_name || "Local Seller"}
                      </h3>

                      <div className="mt-4 divide-y divide-gray-100">
                        {businessItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-4 py-3"
                          >
                            <div>
                              <p className="text-sm font-medium">{item.name}</p>

                              <p className="mt-1 text-xs text-gray-500">
                                ₹{item.price.toFixed(2)} × {item.quantity}
                              </p>
                            </div>

                            <p className="shrink-0 text-sm font-semibold">
                              ₹{(item.price * item.quantity).toFixed(2)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ),
                )}
              </div>
            </section>

            {/* Summary */}
            <aside className="h-fit border border-gray-200 p-6">
              <h2 className="text-lg font-semibold">Order Summary</h2>

              <div className="mt-6 space-y-4 text-sm">
                <div className="flex justify-between text-gray-500">
                  <span>Total items</span>
                  <span>{itemCount}</span>
                </div>

                <div className="flex justify-between text-gray-500">
                  <span>Number of sellers</span>
                  <span>{businessCount}</span>
                </div>

                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>

                <div className="border-t border-gray-200 pt-5">
                  <div className="flex justify-between text-base font-bold">
                    <span>Estimated total</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                  </div>

                  <p className="mt-2 text-xs leading-5 text-gray-400">
                    Final prices and stock availability are verified by the
                    server. Delivery fees are not included.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || items.length === 0}
                className="mt-7 flex w-full items-center justify-center gap-2 bg-black px-5 py-4 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Placing order...
                  </>
                ) : (
                  "Place Order"
                )}
              </button>

              <div className="mt-5 flex items-start gap-3 border-t border-gray-200 pt-5">
                <ShieldCheck size={19} className="shrink-0 text-gray-600" />

                <p className="text-xs leading-5 text-gray-500">
                  Your order is securely processed by LocalLink. Payment
                  collection is not enabled yet.
                </p>
              </div>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}
