"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  User,
  Store,
  Mail,
  MapPin,
  CalendarDays,
  Eye,
  IndianRupee,
  AlertCircle,
  Package,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";

type OrderFilter = "all" | OrderStatus;

type UserInfo = {
  id: string;
  name: string;
  email: string;
};

type BusinessInfo = {
  id: string;
  name: string;
  city: string | null;
  owner: UserInfo | UserInfo[] | null;
};

type ProductInfo = {
  id: string;
  name: string;
  image_url: string | null;
};

type OrderItem = {
  id: string;
  product_id: string;
  quantity: number;
  price: number;
  created_at: string | null;
  product: ProductInfo | ProductInfo[] | null;
};

type AdminOrder = {
  id: string;
  customer_id: string;
  business_id: string;
  total_amount: number;
  status: OrderStatus;
  delivery_address: string | null;
  created_at: string | null;
  customer: UserInfo | UserInfo[] | null;
  business: BusinessInfo | BusinessInfo[] | null;
  order_items: OrderItem[] | null;
};

type OrderStats = {
  totalOrders: number;
  pending: number;
  confirmed: number;
  preparing: number;
  ready: number;
  completed: number;
  cancelled: number;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

const STATUS_FILTERS: {
  value: OrderFilter;
  label: string;
}[] = [
  { value: "all", label: "All Orders" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparing", label: "Preparing" },
  { value: "ready", label: "Ready" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function getRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "border-amber-200 bg-amber-50 text-amber-700",
    confirmed: "border-blue-200 bg-blue-50 text-blue-700",
    preparing: "border-purple-200 bg-purple-50 text-purple-700",
    ready: "border-indigo-200 bg-indigo-50 text-indigo-700",
    completed: "border-gray-300 bg-gray-100 text-gray-800",
    cancelled: "border-red-200 bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap border px-2.5 py-1 text-xs font-medium ${
        styles[status] || "border-gray-200 bg-gray-50 text-gray-600"
      }`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export default function AdminOrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderFilter>("all");

  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [stats, setStats] = useState<OrderStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(0);

  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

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

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        status: statusFilter,
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const response = await fetch(
        `${API_URL}/api/admin/orders?${params.toString()}`,
        {
          method: "GET",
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
        setError("You do not have permission to view orders.");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Unable to load orders.");
      }

      if (
        !result.stats ||
        typeof result.stats.totalOrders !== "number" ||
        typeof result.stats.pending !== "number" ||
        typeof result.stats.completed !== "number" ||
        typeof result.stats.cancelled !== "number"
      ) {
        throw new Error("Invalid order statistics received from server.");
      }

      setOrders(Array.isArray(result.orders) ? result.orders : []);

      setPagination(result.pagination);
      setStats(result.stats);
    } catch (err) {
      console.error("Admin orders error:", err);

      setError(err instanceof Error ? err.message : "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search, router]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void fetchOrders();
    }, 350);

    return () => clearTimeout(timeout);
  }, [fetchOrders, refreshing]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusFilter = (value: OrderFilter) => {
    setStatusFilter(value);
    setPage(1);
  };

  const changePage = (nextPage: number) => {
    if (nextPage < 1 || nextPage > pagination.totalPages || nextPage === page) {
      return;
    }

    setPage(nextPage);
  };

  const startRecord =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;

  const endRecord = Math.min(
    pagination.page * pagination.limit,
    pagination.total,
  );

  return (
    <div className="mx-auto max-w-7xl">
      {/* Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Administration
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Order Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Monitor marketplace orders, customers and sellers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRefreshing((value) => value + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2 border border-gray-200 bg-white px-4 py-3 text-sm font-medium hover:border-black disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Orders"
          value={stats?.totalOrders ?? "—"}
          icon={<ShoppingBag size={20} />}
        />

        <SummaryCard
          label="Pending Orders"
          value={stats?.pending ?? "—"}
          icon={<Clock size={20} />}
        />

        <SummaryCard
          label="Completed Orders"
          value={stats?.completed ?? "—"}
          icon={<CheckCircle2 size={20} />}
        />

        <SummaryCard
          label="Cancelled Orders"
          value={stats?.cancelled ?? "—"}
          icon={<XCircle size={20} />}
        />
      </div>

      {/* Additional lifecycle counts */}
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-500">
        <span>
          Confirmed:{" "}
          <strong className="text-gray-900">{stats?.confirmed ?? "—"}</strong>
        </span>

        <span>
          Preparing:{" "}
          <strong className="text-gray-900">{stats?.preparing ?? "—"}</strong>
        </span>

        <span>
          Ready:{" "}
          <strong className="text-gray-900">{stats?.ready ?? "—"}</strong>
        </span>
      </div>

      {/* Orders table */}
      <section className="mt-8 overflow-hidden border border-gray-200 bg-white">
        {/* Search */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 px-5 py-5">
          <div>
            <h2 className="font-semibold">Marketplace Orders</h2>

            <p className="mt-1 text-sm text-gray-500">
              Review customer orders and their current status.
            </p>
          </div>

          <div className="relative w-full sm:max-w-sm">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Search order ID or address..."
              className="w-full border border-gray-200 py-3 pl-10 pr-10 text-sm outline-none focus:border-black"
            />

            {search && (
              <button
                type="button"
                onClick={() => handleSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Status filters */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 px-5 py-4">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => handleStatusFilter(filter.value)}
              className={`border px-3 py-2 text-sm font-medium transition ${
                statusFilter === filter.value
                  ? "border-black bg-black text-white"
                  : "border-gray-200 text-gray-600 hover:border-black"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Table states */}
        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
            <Loader2 size={20} className="animate-spin" />
            Loading orders...
          </div>
        ) : error ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Order records could not be displayed.
          </div>
        ) : orders.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <ShoppingBag size={32} className="mx-auto text-gray-400" />

            <h3 className="mt-4 font-semibold">No orders found</h3>

            <p className="mt-2 text-sm text-gray-500">
              Try another search or status filter.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">Order</th>

                    <th className="px-5 py-4 font-medium">Customer</th>

                    <th className="px-5 py-4 font-medium">Business</th>

                    <th className="px-5 py-4 font-medium">Amount</th>

                    <th className="px-5 py-4 font-medium">Status</th>

                    <th className="px-5 py-4 font-medium">Date</th>

                    <th className="px-5 py-4 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {orders.map((order) => {
                    const customer = getRelation(order.customer);
                    const business = getRelation(order.business);

                    return (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold">
                            #{order.id.slice(0, 8)}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {order.order_items?.length ?? 0} items
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-medium">
                            {customer?.name || "Customer unavailable"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {customer?.email || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-medium">
                            {business?.name || "Business unavailable"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {business?.city || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold">
                          {formatPrice(Number(order.total_amount))}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={order.status} />
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600">
                          {order.created_at
                            ? new Date(order.created_at).toLocaleDateString(
                                "en-IN",
                              )
                            : "—"}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex items-center gap-2 border border-gray-200 px-3 py-2 text-sm font-medium hover:border-black"
                          >
                            <Eye size={15} />
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 px-5 py-4">
              <p className="text-sm text-gray-500">
                Showing{" "}
                <span className="font-medium text-gray-900">
                  {startRecord}–{endRecord}
                </span>{" "}
                of{" "}
                <span className="font-medium text-gray-900">
                  {pagination.total}
                </span>{" "}
                orders
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => changePage(page - 1)}
                  disabled={page <= 1}
                  aria-label="Previous page"
                  className="border border-gray-200 p-2 hover:border-black disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="px-3 text-sm text-gray-600">
                  Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
                </span>

                <button
                  type="button"
                  onClick={() => changePage(page + 1)}
                  disabled={page >= pagination.totalPages}
                  aria-label="Next page"
                  className="border border-gray-200 p-2 hover:border-black disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedOrder(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-details-title"
            className="my-8 w-full max-w-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
              <div>
                <h2 id="order-details-title" className="text-xl font-bold">
                  Order Details
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Order #{selectedOrder.id.slice(0, 8)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close"
                className="p-2 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-6 p-6">
              {/* Status and amount */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <StatusBadge status={selectedOrder.status} />

                <p className="text-xl font-bold">
                  {formatPrice(Number(selectedOrder.total_amount))}
                </p>
              </div>

              {/* Customer and business */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="border border-gray-200 p-4">
                  <h3 className="flex items-center gap-2 font-semibold">
                    <User size={17} />
                    Customer
                  </h3>

                  <p className="mt-3 text-sm font-medium">
                    {getRelation(selectedOrder.customer)?.name ||
                      "Customer unavailable"}
                  </p>

                  <p className="mt-2 flex items-center gap-2 break-all text-xs text-gray-500">
                    <Mail size={14} />
                    {getRelation(selectedOrder.customer)?.email || "—"}
                  </p>
                </div>

                <div className="border border-gray-200 p-4">
                  <h3 className="flex items-center gap-2 font-semibold">
                    <Store size={17} />
                    Business
                  </h3>

                  <p className="mt-3 text-sm font-medium">
                    {getRelation(selectedOrder.business)?.name ||
                      "Business unavailable"}
                  </p>

                  <p className="mt-2 text-xs text-gray-500">
                    {getRelation(selectedOrder.business)?.city || "—"}
                  </p>

                  <p className="mt-2 text-xs text-gray-500">
                    Seller:{" "}
                    {getRelation(getRelation(selectedOrder.business)?.owner)
                      ?.name || "Unavailable"}
                  </p>
                </div>
              </div>

              {/* Delivery address */}
              <div>
                <h3 className="flex items-center gap-2 font-semibold">
                  <MapPin size={17} />
                  Delivery Address
                </h3>

                <p className="mt-2 text-sm text-gray-600">
                  {selectedOrder.delivery_address || "Address not available"}
                </p>
              </div>

              {/* Order items */}
              <div className="border-t border-gray-200 pt-5">
                <h3 className="flex items-center gap-2 font-semibold">
                  <Package size={17} />
                  Order Items
                </h3>

                {!selectedOrder.order_items?.length ? (
                  <p className="mt-4 text-sm text-gray-500">
                    No order items available.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-gray-100">
                    {selectedOrder.order_items.map((item) => {
                      const product = getRelation(item.product);

                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-4 py-4"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium">
                              {product?.name || "Product unavailable"}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Quantity: {item.quantity} ×{" "}
                              {formatPrice(Number(item.price))}
                            </p>
                          </div>

                          <p className="shrink-0 text-sm font-semibold">
                            {formatPrice(
                              Number(item.price) * Number(item.quantity),
                            )}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Order date */}
              <div className="border-t border-gray-200 pt-4">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <CalendarDays size={15} />
                  Order Date
                </div>

                <p className="mt-2 text-sm font-medium">
                  {formatDate(selectedOrder.created_at)}
                </p>

                <p className="mt-4 break-all text-xs text-gray-500">
                  Order ID: {selectedOrder.id}
                </p>

                <p className="mt-2 break-all text-xs text-gray-500">
                  Customer ID: {selectedOrder.customer_id}
                </p>
              </div>

              <p className="border-t border-gray-200 pt-4 text-xs text-gray-500">
                Read-only order details. Status changes and inventory operations
                remain under the existing order workflow.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <div className="border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{label}</p>

        <div className="flex h-10 w-10 items-center justify-center bg-gray-100">
          {icon}
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold">{value}</p>
    </div>
  );
}
