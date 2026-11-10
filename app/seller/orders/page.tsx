"use client";

// import { useCallback, useEffect, useState } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  RefreshCw,
  Loader2,
  Package,
  MapPin,
  CalendarDays,
  IndianRupee,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Store,
  Search,
} from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";

type OrderItem = {
  id: string;
  product_id: string;
  quantity: number;
  price: number | string;
  products?: {
    id: string;
    name: string;
    image_url: string | null;
  } | null;
};

type Order = {
  id: string;
  business_id: string;
  total_amount: number | string;
  status: string;
  delivery_address: string;
  created_at: string;
  businesses?: {
    id: string;
    name: string;
  } | null;
  order_items: OrderItem[];
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const statusSteps = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparing", label: "Preparing" },
  { value: "ready", label: "Ready" },
  { value: "completed", label: "Completed" },
];

const nextStatus: Record<string, string> = {
  pending: "confirmed",
  confirmed: "preparing",
  preparing: "ready",
  ready: "completed",
};

function formatPrice(value: number | string) {
  const amount = Number(value);

  return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusStyle(status: string) {
  switch (status.toLowerCase()) {
    case "pending":
      return "bg-amber-50 text-amber-700";
    case "confirmed":
      return "bg-blue-50 text-blue-700";
    case "preparing":
      return "bg-purple-50 text-purple-700";
    case "ready":
      return "bg-emerald-50 text-emerald-700";
    case "completed":
      return "bg-green-50 text-green-700";
    case "cancelled":
      return "bg-red-50 text-red-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

export default function SellerOrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // const fetchOrders = useCallback(async () => {
  //   setLoading(true);
  //   setError("");
  //   setSuccessMessage("");
  const fetchOrders = useCallback(async () => {
    setLoading(true);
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
        `${API_URL}/api/orders/seller?page=1&limit=100`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        },
      );

      if (response.status === 401) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        setError("Seller permissions are required to view these orders.");
        return;
      }

      const data = await response.json();

      if (!response.ok || data.success !== true) {
        throw new Error(data.message || "Unable to load orders.");
      }

      if (!Array.isArray(data.orders)) {
        throw new Error("Unexpected order response from server.");
      }

      setOrders(data.orders);
    } catch (err) {
      console.error("Seller orders error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading orders.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  //   order state for summary table of seller

  const orderStats = useMemo(() => {
    const normalizedOrders = orders.map((order) => ({
      ...order,
      status: order.status.toLowerCase(),
    }));

    return {
      total: normalizedOrders.length,
      pending: normalizedOrders.filter((order) => order.status === "pending")
        .length,
      processing: normalizedOrders.filter((order) =>
        ["confirmed", "preparing", "ready"].includes(order.status),
      ).length,
      completed: normalizedOrders.filter(
        (order) => order.status === "completed",
      ).length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "all" || order.status.toLowerCase() === statusFilter;

      const matchesSearch =
        !query ||
        order.id.toLowerCase().includes(query) ||
        order.order_items?.some((item) =>
          item.products?.name?.toLowerCase().includes(query),
        ) ||
        order.delivery_address?.toLowerCase().includes(query) ||
        order.businesses?.name?.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [orders, searchQuery, statusFilter]);

  const updateStatus = async (orderId: string, status: string) => {
    setUpdatingOrderId(orderId);
    setError("");
    setSuccessMessage("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (response.status === 401) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok || data.success !== true) {
        throw new Error(data.message || "Unable to update order status.");
      }

      setSuccessMessage(`Order status updated to ${status}.`);
      await fetchOrders();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update order status.",
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const cancelOrder = async (orderId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order? The available inventory will be restored.",
    );

    if (!confirmed) return;

    setUpdatingOrderId(orderId);
    setError("");
    setSuccessMessage("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/orders/${orderId}/cancel`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (response.status === 401) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok || data.success !== true) {
        throw new Error(data.message || "Unable to cancel order.");
      }

      setSuccessMessage("Order cancelled successfully. Inventory restored.");
      await fetchOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to cancel order.");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/seller"
            className="mb-5 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-black"
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>

          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Seller workspace
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Manage Orders
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            View customer purchases and process incoming orders.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchOrders}
          disabled={loading}
          className="flex items-center gap-2 border border-gray-200 bg-white px-4 py-3 text-sm font-medium transition hover:border-black disabled:opacity-50"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <RefreshCw size={16} />
          )}
          Refresh
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex items-center gap-3 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mt-6 flex items-center gap-3 border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          <CheckCircle2 size={18} />
          {successMessage}
        </div>
      )}

      {/* Order count */}
      {/* <div className="mt-8 flex items-center justify-between border-b border-gray-200 pb-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide">
          Order History
        </h2>

        <span className="text-sm text-gray-500">
          {orders.length} {orders.length === 1 ? "order" : "orders"}
        </span>
      </div> */}
      {/* Order Statistics */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Orders",
            value: orderStats.total,
            description: "All received orders",
            icon: Package,
          },
          {
            label: "Pending Orders",
            value: orderStats.pending,
            description: "Awaiting confirmation",
            icon: AlertCircle,
          },
          {
            label: "Processing",
            value: orderStats.processing,
            description: "Confirmed and being prepared",
            icon: RefreshCw,
          },
          {
            label: "Completed",
            value: orderStats.completed,
            description: "Successfully delivered",
            icon: CheckCircle2,
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="border border-gray-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{stat.label}</p>
                <div className="flex h-10 w-10 items-center justify-center bg-gray-100">
                  <Icon size={19} className="text-gray-700" />
                </div>
              </div>

              <p className="mt-4 text-3xl font-bold tracking-tight">
                {stat.value}
              </p>

              <p className="mt-1 text-xs text-gray-500">{stat.description}</p>
            </div>
          );
        })}
      </div>

      {/* Search and Filters */}
      <div className="mt-8 flex flex-col justify-between gap-4 border-b border-gray-200 pb-5 md:flex-row md:items-center">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide">
            Order History
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Showing {filteredOrders.length} of {orders.length} orders
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order or product..."
              className="h-11 w-full border border-gray-200 bg-white pl-10 pr-4 text-sm outline-none transition focus:border-black sm:w-72"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-11 border border-gray-200 bg-white px-4 text-sm outline-none focus:border-black"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="preparing">Preparing</option>
            <option value="ready">Ready</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-3 py-20 text-gray-500">
          <Loader2 size={22} className="animate-spin" />
          Loading orders...
        </div>
      )}

      {/* Empty */}
      {!loading && !error && orders.length === 0 && (
        <div className="mt-8 border border-gray-200 bg-white px-6 py-16 text-center">
          <Package size={36} className="mx-auto text-gray-400" />
          <h2 className="mt-4 text-lg font-semibold">No orders yet</h2>
          <p className="mt-2 text-sm text-gray-500">
            Customer orders will appear here when someone purchases from your
            store.
          </p>
        </div>
      )}

      {/* No matching orders */}
      {!loading && orders.length > 0 && filteredOrders.length === 0 && (
        <div className="mt-8 border border-gray-200 bg-white px-6 py-16 text-center">
          <Search size={34} className="mx-auto text-gray-400" />

          <h2 className="mt-4 text-lg font-semibold">No matching orders</h2>

          <p className="mt-2 text-sm text-gray-500">
            Try changing your search term or selected status.
          </p>

          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
            }}
            className="mt-5 border border-gray-300 px-4 py-2 text-sm font-medium transition hover:border-black"
          >
            Clear filters
          </button>
        </div>
      )}

      {/* Orders */}
      {!loading && filteredOrders.length > 0 && (
        <div className="mt-6 space-y-6">
          {filteredOrders.map((order) => {
            const status = order.status.toLowerCase();
            const next = nextStatus[status];
            const isUpdating = updatingOrderId === order.id;
            const isCancelled = status === "cancelled";
            const isCompleted = status === "completed";

            return (
              <article
                key={order.id}
                className="border border-gray-200 bg-white"
              >
                {/* Order header */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 bg-gray-50 p-5">
                  <div>
                    <p className="text-xs text-gray-500">Order ID</p>
                    <p className="mt-1 break-all text-sm font-semibold">
                      {order.id}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-gray-500">Order status</p>
                    <span
                      className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(status)}`}
                    >
                      {status}
                    </span>
                  </div>
                </div>

                <div className="grid gap-6 p-5 lg:grid-cols-[1fr_250px]">
                  {/* Main details */}
                  <div>
                    <div className="flex flex-wrap gap-x-8 gap-y-4 text-sm">
                      <div className="flex items-start gap-2 text-gray-500">
                        <CalendarDays size={17} className="mt-0.5" />
                        {formatDate(order.created_at)}
                      </div>

                      <div className="flex items-start gap-2 text-gray-500">
                        <MapPin size={17} className="mt-0.5 shrink-0" />
                        <span className="max-w-lg break-words text-gray-700">
                          {order.delivery_address}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 border-t border-gray-100 pt-5">
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="flex items-center gap-2 font-semibold">
                          <Package size={18} />
                          Items ({order.order_items?.length ?? 0})
                        </h3>

                        {order.businesses?.name && (
                          <span className="flex items-center gap-2 text-sm text-gray-500">
                            <Store size={16} />
                            {order.businesses.name}
                          </span>
                        )}
                      </div>

                      <div className="space-y-4">
                        {(order.order_items ?? []).map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-4"
                          >
                            <div>
                              <p className="text-sm font-medium">
                                {item.products?.name ||
                                  `Product ${item.product_id.slice(0, 8)}`}
                              </p>

                              <p className="mt-1 text-xs text-gray-500">
                                {formatPrice(item.price)} × {item.quantity}
                              </p>
                            </div>

                            <p className="text-sm font-semibold">
                              {formatPrice(Number(item.price) * item.quantity)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Order actions */}
                  <aside className="flex flex-col border-t border-gray-100 pt-5 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                    <p className="text-xs text-gray-500">Order total</p>

                    <p className="mt-1 text-2xl font-bold">
                      {formatPrice(order.total_amount)}
                    </p>

                    <div className="mt-6 flex flex-1 flex-col justify-end gap-3">
                      {next && (
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => updateStatus(order.id, next)}
                          className="flex w-full items-center justify-center gap-2 bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isUpdating ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={16} />
                          )}
                          {isUpdating
                            ? "Updating..."
                            : `Mark ${next.charAt(0).toUpperCase()}${next.slice(1)}`}
                        </button>
                      )}

                      {!isCancelled && !isCompleted && (
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => cancelOrder(order.id)}
                          className="flex w-full items-center justify-center gap-2 border border-red-200 px-4 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          <XCircle size={16} />
                          Cancel Order
                        </button>
                      )}

                      {isCompleted && (
                        <div className="flex items-center gap-2 text-sm font-medium text-green-700">
                          <CheckCircle2 size={17} />
                          Order completed
                        </div>
                      )}

                      {isCancelled && (
                        <div className="flex items-center gap-2 text-sm font-medium text-red-600">
                          <XCircle size={17} />
                          Order cancelled
                        </div>
                      )}
                    </div>
                  </aside>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
