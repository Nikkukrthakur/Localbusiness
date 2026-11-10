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
  CheckCircle2,
} from "lucide-react";

import { useCart } from "../context/CartContext";
import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  notes?: Record<string, string>;
  theme?: {
    color: string;
  };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: string,
    callback: (response: {
      error?: {
        description?: string;
        reason?: string;
      };
    }) => void,
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface CheckoutResponse {
  success: boolean;
  code?: string;
  message?: string;
  paymentId: string;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amount: number;
  currency: string;
  expiresAt: string;
}

interface PaymentStatusResponse {
  success: boolean;
  paymentId: string;
  status: string;
  paid: boolean;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="' + RAZORPAY_SCRIPT + '"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () =>
        resolve(Boolean(window.Razorpay)),
      );
      existingScript.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT;
    script.async = true;

    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
}

function getIdempotencyKey(fingerprint: string): string {
  const storageKey = `locallink_checkout_${fingerprint}`;

  const existingKey = sessionStorage.getItem(storageKey);

  if (existingKey) {
    return existingKey;
  }

  const newKey = crypto.randomUUID();

  sessionStorage.setItem(storageKey, newKey);

  return newKey;
}

export default function CheckoutPage() {
  const router = useRouter();

  const { items, subtotal, itemCount, isCartLoaded, removeItem } = useCart();

  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [confirmationPending, setConfirmationPending] = useState(false);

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

  const verifyPaymentStatus = async (
    paymentId: string,
    accessToken: string,
    fingerprint: string,
  ) => {
    const maxAttempts = 15;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const response = await fetch(
          `${API_URL}/api/payments/status/${encodeURIComponent(paymentId)}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
          },
        );

        const result = (await response.json()) as PaymentStatusResponse;

        if (response.ok && result.success && result.paid) {
          // Only clear the cart after the database confirms payment.
          items.forEach((item) => removeItem(item.id));

          sessionStorage.removeItem(`locallink_checkout_${fingerprint}`);

          setConfirmationPending(false);
          setSuccessMessage(
            "Payment confirmed! Your LocalLink orders have been placed.",
          );

          setError("");
          setLoading(false);

          return true;
        }

        if (
          response.ok &&
          ["failed", "expired", "refunded"].includes(result.status)
        ) {
          setError(
            `Payment status: ${result.status}. Your cart has been preserved. Please review before trying again.`,
          );

          setConfirmationPending(false);
          setLoading(false);

          return false;
        }
      } catch (verificationError) {
        console.error(
          "Payment status verification attempt failed:",
          verificationError,
        );
      }

      await new Promise((resolve) => setTimeout(resolve, 2000));
    }

    setConfirmationPending(true);
    setLoading(false);

    setError(
      "Your payment was submitted, but confirmation is still pending. Your cart has been preserved. Please check payment status again shortly. Do not make another payment.",
    );

    return false;
  };

  const handlePlaceOrder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading || items.length === 0) return;

    setError("");
    setSuccessMessage("");
    setConfirmationPending(false);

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
      // 1. Verify authenticated customer session.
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

      // 2. Create a stable idempotency key for this cart and address.
      const fingerprint = JSON.stringify({
        items: items
          .map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          }))
          .sort((a, b) => a.productId.localeCompare(b.productId)),
        deliveryAddress: address,
      });

      const idempotencyKey = getIdempotencyKey(fingerprint);

      // 3. Load Razorpay Checkout.
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded || !window.Razorpay) {
        throw new Error(
          "Unable to load Razorpay Checkout. Please check your internet connection and try again.",
        );
      }

      // 4. Create ONE checkout for the complete multi-seller cart.
      const response = await fetch(`${API_URL}/api/payments/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
          "X-Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
          deliveryAddress: address,
        }),
      });

      const result = (await response.json()) as CheckoutResponse;

      if (!response.ok || !result.success) {
        if (result.code === "CHECKOUT_EXPIRED") {
          // Remove only the expired checkout's idempotency key.
          // The next click will generate a new key.
          sessionStorage.removeItem(`locallink_checkout_${fingerprint}`);

          throw new Error(
            "Your previous checkout expired and inventory has been released. Please click Pay again to start a fresh checkout.",
          );
        }

        throw new Error(result.message || "Unable to create payment checkout.");
      }

      // 5. Validate the important gateway response fields.
      if (
        !result.paymentId ||
        !result.razorpayOrderId ||
        !result.razorpayKeyId ||
        !Number.isSafeInteger(result.amount) ||
        result.amount <= 0 ||
        result.currency !== "INR"
      ) {
        throw new Error(
          "The payment server returned invalid checkout details.",
        );
      }

      // 6. Open Razorpay Checkout.
      const options: RazorpayOptions = {
        key: result.razorpayKeyId,
        amount: result.amount,
        currency: result.currency,
        name: "LocalLink",
        description: "Payment for your local business orders",
        order_id: result.razorpayOrderId,
        notes: {
          localLinkPaymentId: result.paymentId,
        },
        theme: {
          color: "#000000",
        },

        handler: async (paymentResponse) => {
          // The browser callback is not proof of final payment.
          if (paymentResponse.razorpay_order_id !== result.razorpayOrderId) {
            setError(
              "Payment response did not match this checkout. Please contact support.",
            );
            setLoading(false);
            return;
          }

          setLoading(true);
          setError("Payment received. Verifying with LocalLink...");

          await verifyPaymentStatus(
            result.paymentId,
            session.access_token,
            fingerprint,
          );
        },

        modal: {
          ondismiss: () => {
            setLoading(false);
            setError(
              "Payment window closed. Your cart has been preserved. You can try checkout again.",
            );
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", (failure) => {
        console.error("Razorpay payment failed:", failure.error);

        setLoading(false);
        setError(
          failure.error?.description ||
            "Payment failed. Your cart has been preserved. You can try again.",
        );
      });

      razorpay.open();
    } catch (checkoutError) {
      console.error("Checkout failed:", checkoutError);

      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "Something went wrong. Please try again.",
      );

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

  if (items.length === 0 && !successMessage) {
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
            className="mt-8 border border-gray-200 bg-gray-50 p-6"
          >
            <CheckCircle2 size={30} className="text-black" />

            <h2 className="mt-3 text-lg font-semibold">{successMessage}</h2>

            <p className="mt-2 text-sm text-gray-600">
              Your payment has been confirmed by LocalLink. Your seller orders
              are linked to the same payment.
            </p>

            <Link
              href="/"
              className="mt-5 inline-flex items-center justify-center
             bg-black px-6 py-3 text-sm font-semibold
             !text-white no-underline
             hover:bg-gray-800 hover:!text-white
             focus-visible:outline-2 focus-visible:outline-offset-2
             focus-visible:outline-black"
            >
              <span className="!text-white">Continue shopping</span>
            </Link>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className={`mt-6 border p-4 text-sm ${
              confirmationPending
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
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
                  Your order will be separated by seller, with one combined
                  payment.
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

            {/* Order Summary */}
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
                    The backend independently verifies product prices and stock.
                    Delivery fees are not included.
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
                    Processing payment...
                  </>
                ) : (
                  "Pay with Razorpay"
                )}
              </button>

              <div className="mt-5 flex items-start gap-3 border-t border-gray-200 pt-5">
                <ShieldCheck size={19} className="shrink-0 text-gray-600" />

                <p className="text-xs leading-5 text-gray-500">
                  Secure payment through Razorpay. Your cart is preserved until
                  LocalLink confirms payment.
                </p>
              </div>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}
