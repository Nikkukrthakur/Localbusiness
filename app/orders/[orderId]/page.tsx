"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Package,
  CalendarDays,
  MapPin,
  LoaderCircle,
  RefreshCw,
  ShoppingBag,
  Store,
  CheckCircle2,
  Circle,
  XCircle,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Product = {
  id: string;
  name: string;
  image_url: string | null;
};

type OrderItem = {
  id: string;
  product_id: string;
  quantity: number;
  price: number;
  products: Product | null;
};

type Business = {
  id: string;
  name: string;
};

type Order = {
  id: string;
  business_id: string;
  total_amount: number;
  status: string;
  delivery_address: string;
  created_at: string;
  businesses: Business | null;
  order_items: OrderItem[] | null;
};

const stages = [
  {
    status: "pending",
    title: "Order placed",
    description: "Your order has been received.",
  },
  {
    status: "confirmed",
    title: "Confirmed",
    description: "The seller has confirmed your order.",
  },
  {
    status: "preparing",
    title: "Preparing",
    description: "The seller is preparing your order.",
  },
  {
    status: "ready",
    title: "Ready",
    description: "Your order is ready.",
  },
  {
    status: "completed",
    title: "Completed",
    description: "Your order has been completed.",
  },
];

const formatPrice = (price: number) =>
  `₹${Number(price).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date: string) =>
  new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const formatStatus = (status: string) =>
  status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

export default function OrderDetailsPage() {
  const params = useParams<{ orderId: string }>();
  const router = useRouter();

  const orderId = params.orderId;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchOrder = useCallback(async () => {
    if (!API_URL || !orderId) {
      setError("Backend API configuration is missing.");
      setLoading(false);
      return;
    }

    setError("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/orders/${encodeURIComponent(orderId)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        },
      );

      const result = await response.json().catch(() => null);

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (response.status === 404) {
        throw new Error(
          "Order not found or you do not have permission to view it.",
        );
      }

      if (!response.ok || !result?.success || !result.order) {
        throw new Error(result?.message || "Unable to load order details.");
      }

      setOrder(result.order);
    } catch (err) {
      console.error("Fetch order details error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your order.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [orderId, router]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchOrder();
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white">
        <LoaderCircle className="animate-spin text-gray-500" size={30} />
        <span className="ml-3 text-sm text-gray-500">
          Loading order details...
        </span>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-screen bg-white px-5 py-16">
        <div className="mx-auto max-w-xl border border-gray-200 p-8 text-center">
          <XCircle size={36} className="mx-auto text-red-500" />
          <h1 className="mt-4 text-xl font-bold">Unable to load order</h1>
          <p className="mt-2 text-sm text-gray-500">
            {error || "Order details are unavailable."}
          </p>

          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={() => {
                setLoading(true);
                void fetchOrder();
              }}
              className="bg-black px-5 py-3 text-sm font-semibold text-white"
            >
              Try again
            </button>

            <Link
              href="/orders"
              className="border border-gray-200 px-5 py-3 text-sm font-semibold"
            >
              My Orders
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const status = order.status.toLowerCase();
  const isCancelled = status === "cancelled";

  const currentStage = stages.findIndex((stage) => stage.status === status);

  const items = order.order_items ?? [];

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-10 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-5xl">
        {/* Back navigation */}
        <Link
          href="/orders"
          className="inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-black"
        >
          <ArrowLeft size={16} />
          Back to My Orders
        </Link>

        {/* Header */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">
              Order details
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-black">
              Track your order
            </h1>

            <p className="mt-2 break-all text-xs text-gray-500">
              Order ID: {order.id}
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium transition hover:bg-gray-100 disabled:opacity-50"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh status
          </button>
        </div>

        {/* Status card */}
        <section className="mt-8 border border-gray-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-gray-500">
                Current order status
              </p>

              <h2 className="mt-2 text-2xl font-bold">
                {formatStatus(order.status)}
              </h2>
            </div>

            <span
              className={`rounded-full px-4 py-2 text-xs font-semibold ${
                isCancelled
                  ? "bg-red-100 text-red-700"
                  : status === "completed"
                    ? "bg-gray-900 text-white"
                    : "bg-gray-100 text-gray-800"
              }`}
            >
              {formatStatus(order.status)}
            </span>
          </div>

          {isCancelled ? (
            <div className="mt-7 flex items-start gap-3 border border-red-200 bg-red-50 p-5">
              <XCircle className="mt-0.5 shrink-0 text-red-600" size={21} />
              <div>
                <h3 className="font-semibold text-red-800">Order cancelled</h3>
                <p className="mt-1 text-sm text-red-700">
                  This order has been cancelled and will not proceed further.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-9">
              <div className="space-y-7">
                {stages.map((stage, index) => {
                  const isCompleted =
                    currentStage >= 0 && index <= currentStage;

                  const isCurrent = index === currentStage;

                  return (
                    <div key={stage.status} className="relative flex gap-4">
                      {index !== stages.length - 1 && (
                        <div
                          className={`absolute left-[11px] top-7 h-[calc(100%+12px)] w-0.5 ${
                            currentStage >= 0 && index < currentStage
                              ? "bg-black"
                              : "bg-gray-200"
                          }`}
                        />
                      )}

                      <div className="relative z-10 shrink-0">
                        {isCompleted ? (
                          <CheckCircle2 size={24} className="text-black" />
                        ) : (
                          <Circle size={24} className="text-gray-300" />
                        )}
                      </div>

                      <div className="pb-1">
                        <h3
                          className={`text-sm font-semibold ${
                            isCurrent
                              ? "text-black"
                              : isCompleted
                                ? "text-gray-700"
                                : "text-gray-400"
                          }`}
                        >
                          {stage.title}
                          {isCurrent && (
                            <span className="ml-2 text-xs font-medium text-gray-500">
                              Current
                            </span>
                          )}
                        </h3>

                        <p className="mt-1 text-xs text-gray-500">
                          {stage.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Order information */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* Seller */}
          <section className="border border-gray-200 bg-white p-6">
            <div className="flex items-center gap-3">
              <Store size={20} className="text-gray-500" />
              <h2 className="font-semibold">Seller information</h2>
            </div>

            <p className="mt-5 text-sm font-semibold">
              {order.businesses?.name ?? "Local business"}
            </p>

            <p className="mt-2 text-xs text-gray-500">
              Business ID: {order.business_id}
            </p>
          </section>

          {/* Delivery */}
          <section className="border border-gray-200 bg-white p-6">
            <div className="flex items-center gap-3">
              <MapPin size={20} className="text-gray-500" />
              <h2 className="font-semibold">Delivery information</h2>
            </div>

            <p className="mt-5 whitespace-pre-line text-sm leading-6 text-gray-700">
              {order.delivery_address}
            </p>
          </section>
        </div>

        {/* Products */}
        <section className="mt-6 border border-gray-200 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <Package size={20} className="text-gray-500" />
            <h2 className="font-semibold">Order items ({items.length})</h2>
          </div>

          <div className="mt-6 divide-y divide-gray-100">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 py-5"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden bg-gray-100">
                    {item.products?.image_url ? (
                      <Image
                        src={item.products.image_url}
                        alt={item.products.name ?? "Product"}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <ShoppingBag size={24} className="text-gray-400" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold">
                      {item.products?.name ?? "Product"}
                    </h3>

                    <p className="mt-2 text-xs text-gray-500">
                      {formatPrice(item.price)} × {item.quantity}
                    </p>
                  </div>
                </div>

                <p className="text-sm font-semibold">
                  {formatPrice(Number(item.price) * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 border-t border-gray-200 pt-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Order total</span>
              <span className="text-2xl font-bold">
                {formatPrice(order.total_amount)}
              </span>
            </div>
          </div>
        </section>

        {/* Date */}
        <div className="mt-6 flex items-center gap-2 text-xs text-gray-500">
          <CalendarDays size={16} />
          Order placed on {formatDate(order.created_at)}
        </div>
      </div>
    </main>
  );
}
