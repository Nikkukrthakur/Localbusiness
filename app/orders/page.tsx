"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Package,
  CalendarDays,
  MapPin,
  LoaderCircle,
  RefreshCw,
  XCircle,
  ShoppingBag,
  Store,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";

import OrderStatusTimeline from "@/app/component/OrderStatusTimeline";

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
  created_at: string;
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

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const formatStatus = (status: string) =>
  status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

const formatPrice = (price: number) => `₹${Number(price).toFixed(2)}`;

export default function OrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionOrderId, setActionOrderId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [page, setPage] = useState(1);

  const fetchOrders = useCallback(
    async (requestedPage: number) => {
      setLoading(true);
      setError("");

      try {
        if (!API_URL) {
          throw new Error("Backend API URL is not configured.");
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session?.access_token) {
          router.replace("/login");
          return;
        }

        const response = await fetch(
          `${API_URL}/api/orders/my-orders?page=${requestedPage}&limit=10`,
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

        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Unable to load your orders.");
        }

        setOrders(result.orders ?? []);
        setPagination(
          result.pagination ?? {
            page: requestedPage,
            limit: 10,
            total: 0,
            totalPages: 0,
          },
        );
      } catch (err) {
        console.error("Fetch orders error:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading orders.",
        );
      } finally {
        setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    void fetchOrders(page);
  }, [page, fetchOrders]);

  const handleCancelOrder = async (orderId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order?",
    );

    if (!confirmed) return;

    setActionOrderId(orderId);
    setError("");
    setNotice("");

    try {
      if (!API_URL) {
        throw new Error("Backend API URL is not configured.");
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/orders/${orderId}/cancel`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const result = await response.json().catch(() => null);

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Unable to cancel this order.");
      }

      setNotice(result.message || "Order cancelled successfully.");
      await fetchOrders(page);
    } catch (err) {
      console.error("Cancel order error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to cancel this order.",
      );
    } finally {
      setActionOrderId(null);
    }
  };

  return (
    <main className="min-h-screen bg-white px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-black"
        >
          <ArrowLeft size={16} />
          Continue shopping
        </Link>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">
              Your account
            </p>

            <h1 className="mt-2 text-4xl font-bold tracking-tight">
              My Orders
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              View and manage your purchases from local businesses.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchOrders(page)}
            disabled={loading}
            className="inline-flex items-center gap-2 border border-gray-200 px-4 py-2.5 text-sm font-medium transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        {notice && (
          <div
            role="status"
            className="mt-7 border border-green-200 bg-green-50 p-4 text-sm text-green-800"
          >
            {notice}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-7 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <LoaderCircle size={28} className="animate-spin text-gray-500" />
            <span className="ml-3 text-sm text-gray-500">
              Loading your orders...
            </span>
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-12 border border-gray-200 px-6 py-16 text-center">
            <ShoppingBag size={38} className="mx-auto text-gray-400" />

            <h2 className="mt-5 text-xl font-semibold">No orders yet</h2>

            <p className="mt-2 text-sm text-gray-500">
              Your orders will appear here after you make a purchase.
            </p>

            <Link
              href="/products"
              className="mt-7 inline-flex bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-gray-800"
            >
              Explore products
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-9 flex items-center justify-between border-b border-gray-200 pb-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider">
                Order History
              </h2>

              <p className="text-sm text-gray-500">
                {pagination.total} {pagination.total === 1 ? "order" : "orders"}
              </p>
            </div>

            <div className="mt-6 space-y-6">
              {orders.map((order) => {
                const isCancelled = order.status.toLowerCase() === "cancelled";

                const orderItems = order.order_items ?? [];

                return (
                  <article key={order.id} className="border border-gray-200">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 bg-gray-50 px-5 py-4">
                      <div>
                        <p className="text-xs text-gray-500">Order ID</p>
                        <p className="mt-1 break-all text-sm font-semibold">
                          {order.id}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-xs text-gray-500">Order status</p>

                        <span
                          className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            isCancelled
                              ? "bg-red-100 text-red-700"
                              : order.status.toLowerCase() === "delivered"
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-200 text-gray-800"
                          }`}
                        >
                          {formatStatus(order.status)}
                        </span>
                      </div>
                    </div>

                    {/* Order Status Timeline */}
                    <div className="border-b border-gray-200 px-5 py-6">
                      <OrderStatusTimeline status={order.status} />
                    </div>

                    <div className="grid gap-6 p-5 md:grid-cols-[1fr_220px]">
                      <div>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <CalendarDays size={16} />
                          {formatDate(order.created_at)}
                        </div>

                        <div className="mt-5 flex items-start gap-2">
                          <MapPin
                            size={17}
                            className="mt-0.5 shrink-0 text-gray-500"
                          />

                          <div>
                            <p className="text-xs text-gray-500">
                              Delivery address
                            </p>
                            <p className="mt-1 whitespace-pre-line text-sm leading-6">
                              {order.delivery_address}
                            </p>
                          </div>
                        </div>

                        <div className="mt-6 border-t border-gray-100 pt-5">
                          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <Package size={17} />
                              <h3 className="text-sm font-semibold">
                                Items ({orderItems.length})
                              </h3>
                            </div>

                            <div className="flex items-center gap-2 text-sm text-gray-500">
                              <Store size={15} />
                              <span className="font-medium text-gray-800">
                                {order.businesses?.name ?? "Local business"}
                              </span>
                            </div>
                          </div>

                          {orderItems.length > 0 ? (
                            <div className="space-y-4">
                              {orderItems.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex flex-wrap items-center justify-between gap-4"
                                >
                                  <div className="flex min-w-0 items-center gap-4">
                                    <div className="relative h-20 w-20 shrink-0 overflow-hidden bg-gray-100">
                                      {item.products?.image_url ? (
                                        <Image
                                          src={item.products.image_url}
                                          alt={item.products.name}
                                          fill
                                          sizes="80px"
                                          className="object-cover"
                                        />
                                      ) : (
                                        <div className="flex h-full items-center justify-center">
                                          <ShoppingBag
                                            size={22}
                                            className="text-gray-400"
                                          />
                                        </div>
                                      )}
                                    </div>

                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-semibold">
                                        {item.products?.name ?? "Product"}
                                      </p>

                                      <p className="mt-1 text-xs text-gray-500">
                                        {formatPrice(item.price)} ×{" "}
                                        {item.quantity}
                                      </p>
                                    </div>
                                  </div>

                                  <p className="text-sm font-semibold">
                                    {formatPrice(
                                      Number(item.price) * item.quantity,
                                    )}
                                  </p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500">
                              Item details are unavailable.
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col justify-between border-t border-gray-100 pt-5 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                        <div>
                          <p className="text-xs text-gray-500">Order total</p>

                          <p className="mt-1 text-2xl font-bold">
                            {formatPrice(order.total_amount)}
                          </p>

                          <p className="mt-2 text-sm text-gray-600">
                            {order.businesses?.name ?? "Local business"}
                          </p>
                        </div>

                        <Link
                          href={`/orders/${order.id}`}
                          style={{ color: "#ffffff" }}
                          className="mt-4 inline-flex items-center justify-center gap-2 rounded-md bg-black px-4 py-3 text-sm font-semibold transition hover:bg-gray-800"
                        >
                          <Package size={16} style={{ color: "#ffffff" }} />
                          <span style={{ color: "#ffffff" }}>Track Order</span>
                        </Link>

                        {!isCancelled && (
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order.id)}
                            disabled={actionOrderId === order.id}
                            className="mt-6 inline-flex items-center justify-center gap-2 border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {actionOrderId === order.id ? (
                              <LoaderCircle
                                size={16}
                                className="animate-spin"
                              />
                            ) : (
                              <XCircle size={16} />
                            )}

                            {actionOrderId === order.id
                              ? "Cancelling..."
                              : "Cancel Order"}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-6">
                <p className="text-sm text-gray-500">
                  Page {pagination.page} of {pagination.totalPages}
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((current) => current - 1)}
                    disabled={page <= 1 || loading}
                    className="border border-gray-200 px-4 py-2 text-sm font-medium transition hover:bg-gray-50 disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    onClick={() => setPage((current) => current + 1)}
                    disabled={page >= pagination.totalPages || loading}
                    className="border border-gray-200 px-4 py-2 text-sm font-medium transition hover:bg-gray-50 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
