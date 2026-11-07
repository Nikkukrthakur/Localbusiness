"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  IndianRupee,
  ShoppingBag,
  Users,
  Store,
  Package,
  TrendingUp,
  RefreshCw,
  Loader2,
  AlertCircle,
  Boxes,
  AlertTriangle,
  CircleX,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type MonthlyTrend = {
  month: string;
  orders: number;
  revenue: number;
  customers: number;
  businesses: number;
};

type TopProduct = {
  productId: string;
  productName: string;
  businessName: string;
  unitsSold: number;
  revenue: number;
};

type TopBusiness = {
  businessId: string;
  businessName: string;
  completedOrders: number;
  revenue: number;
};

type Analytics = {
  overview: {
    totalOrders: number;
    totalRevenue: number;
    totalSellers: number;
    pendingOrders: number;
    totalProducts: number;
    totalCustomers: number;
    cancelledOrders: number;
    completedOrders: number;
    totalBusinesses: number;
    averageOrderValue: number;
  };
  inventory: {
    inStock: number;
    lowStock: number;
    outOfStock: number;
    totalProducts: number;
    missingInventory: number;
  };
  monthlyTrends: MonthlyTrend[];
  topProducts: TopProduct[];
  topBusinesses: TopBusiness[];
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN").format(value);
}

export default function AdminAnalyticsPage() {
  const router = useRouter();

  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(0);

  const fetchAnalytics = useCallback(async () => {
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

      const response = await fetch(`${API_URL}/api/admin/analytics`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        cache: "no-store",
      });

      if (response.status === 401) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        setError("You do not have permission to view analytics.");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Unable to load analytics.");
      }

      if (
        !result.analytics?.overview ||
        !result.analytics?.inventory ||
        !Array.isArray(result.analytics?.monthlyTrends) ||
        !Array.isArray(result.analytics?.topProducts) ||
        !Array.isArray(result.analytics?.topBusinesses)
      ) {
        throw new Error("Invalid analytics data received.");
      }

      setAnalytics(result.analytics);
    } catch (err) {
      console.error("Admin analytics error:", err);

      setError(
        err instanceof Error ? err.message : "Unable to load analytics.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void fetchAnalytics();
  }, [fetchAnalytics, refreshing]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-gray-500">
        <Loader2 size={22} className="animate-spin" />
        Loading marketplace analytics...
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="mx-auto max-w-7xl">
        <div className="flex items-start gap-3 border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <AlertCircle size={19} className="shrink-0" />
          <div>
            <p className="font-semibold">Analytics unavailable</p>
            <p className="mt-1">{error || "No analytics data received."}</p>

            <button
              type="button"
              onClick={() => setRefreshing((v) => v + 1)}
              className="mt-3 border border-red-300 px-3 py-2 font-medium hover:bg-red-100"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { overview, inventory, monthlyTrends } = analytics;

  const maxRevenue = Math.max(
    ...monthlyTrends.map((item) => Number(item.revenue)),
    1,
  );

  const maxOrders = Math.max(
    ...monthlyTrends.map((item) => Number(item.orders)),
    1,
  );

  const maxProductRevenue = Math.max(
    ...analytics.topProducts.map((item) => Number(item.revenue)),
    1,
  );

  const maxBusinessRevenue = Math.max(
    ...analytics.topBusinesses.map((item) => Number(item.revenue)),
    1,
  );

  const inventoryTotal =
    inventory.inStock +
    inventory.lowStock +
    inventory.outOfStock +
    inventory.missingInventory;

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Administration
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Marketplace Analytics
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Understand marketplace performance, sales and inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRefreshing((v) => v + 1)}
          className="inline-flex items-center gap-2 border border-gray-200 bg-white px-4 py-3 text-sm font-medium hover:border-black"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Overview */}
      <section>
        <div className="mb-4">
          <h2 className="font-semibold">Marketplace Overview</h2>
          <p className="mt-1 text-sm text-gray-500">
            Current platform-wide performance.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Total Revenue"
            value={formatCurrency(overview.totalRevenue)}
            icon={<IndianRupee size={20} />}
            description="Completed orders only"
          />

          <MetricCard
            label="Total Orders"
            value={formatNumber(overview.totalOrders)}
            icon={<ShoppingBag size={20} />}
            description={`${overview.completedOrders} completed orders`}
          />

          <MetricCard
            label="Total Customers"
            value={formatNumber(overview.totalCustomers)}
            icon={<Users size={20} />}
            description="Registered customers"
          />

          <MetricCard
            label="Total Businesses"
            value={formatNumber(overview.totalBusinesses)}
            icon={<Store size={20} />}
            description={`${overview.totalSellers} registered sellers`}
          />
        </div>
      </section>

      {/* Secondary metrics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SmallMetric
          label="Average Order Value"
          value={formatCurrency(overview.averageOrderValue)}
        />

        <SmallMetric label="Pending Orders" value={overview.pendingOrders} />

        <SmallMetric
          label="Completed Orders"
          value={overview.completedOrders}
        />

        <SmallMetric
          label="Cancelled Orders"
          value={overview.cancelledOrders}
        />
      </section>

      {/* Monthly charts */}
      <section className="grid gap-5 xl:grid-cols-2">
        <div className="border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Monthly Revenue</h2>
              <p className="mt-1 text-xs text-gray-500">
                Completed-order revenue · Last 12 months
              </p>
            </div>

            <TrendingUp size={20} className="text-gray-500" />
          </div>

          <div className="mt-8 flex h-56 items-end gap-2">
            {monthlyTrends.map((item) => {
              const height =
                item.revenue > 0
                  ? Math.max((Number(item.revenue) / maxRevenue) * 100, 4)
                  : 0;

              return (
                <div
                  key={item.month}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  title={`${item.month}: ${formatCurrency(item.revenue)}`}
                >
                  <div className="flex h-full w-full items-end justify-center">
                    <div
                      className="w-full max-w-9 bg-gray-800 transition-all hover:bg-gray-600"
                      style={{ height: `${height}%` }}
                    />
                  </div>

                  <span className="w-full truncate text-center text-[10px] text-gray-500">
                    {item.month.split(" ")[0]}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4 text-sm">
            <span className="text-gray-500">Highest monthly revenue</span>
            <strong>
              {formatCurrency(
                Math.max(
                  ...monthlyTrends.map((item) => Number(item.revenue)),
                  0,
                ),
              )}
            </strong>
          </div>
        </div>

        <div className="border border-gray-200 bg-white p-5">
          <div>
            <h2 className="font-semibold">Monthly Order Trends</h2>
            <p className="mt-1 text-xs text-gray-500">
              All order statuses · Last 12 months
            </p>
          </div>

          <div className="mt-8 flex h-56 items-end gap-2">
            {monthlyTrends.map((item) => {
              const height =
                item.orders > 0
                  ? Math.max((Number(item.orders) / maxOrders) * 100, 4)
                  : 0;

              return (
                <div
                  key={item.month}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  title={`${item.month}: ${item.orders} orders`}
                >
                  <div className="flex h-full w-full items-end justify-center">
                    <div
                      className="w-full max-w-9 bg-gray-400 transition-all hover:bg-gray-600"
                      style={{ height: `${height}%` }}
                    />
                  </div>

                  <span className="w-full truncate text-center text-[10px] text-gray-500">
                    {item.month.split(" ")[0]}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4 text-sm">
            <span className="text-gray-500">Total orders</span>
            <strong>{formatNumber(overview.totalOrders)}</strong>
          </div>
        </div>
      </section>

      {/* Monthly customer and business growth */}
      <section className="grid gap-5 xl:grid-cols-2">
        <div className="border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">Customer Growth</h2>
          <p className="mt-1 text-xs text-gray-500">
            New customer registrations by month.
          </p>

          <div className="mt-5 space-y-4">
            {monthlyTrends.map((item) => {
              const max = Math.max(
                ...monthlyTrends.map((row) => row.customers),
                1,
              );

              return (
                <div key={item.month}>
                  <div className="mb-1 flex justify-between gap-3 text-xs">
                    <span className="text-gray-600">{item.month}</span>
                    <strong>{item.customers}</strong>
                  </div>

                  <div className="h-2 overflow-hidden bg-gray-100">
                    <div
                      className="h-full bg-gray-800"
                      style={{
                        width: `${(item.customers / max) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">Business Growth</h2>
          <p className="mt-1 text-xs text-gray-500">
            New business registrations by month.
          </p>

          <div className="mt-5 space-y-4">
            {monthlyTrends.map((item) => {
              const max = Math.max(
                ...monthlyTrends.map((row) => row.businesses),
                1,
              );

              return (
                <div key={item.month}>
                  <div className="mb-1 flex justify-between gap-3 text-xs">
                    <span className="text-gray-600">{item.month}</span>
                    <strong>{item.businesses}</strong>
                  </div>

                  <div className="h-2 overflow-hidden bg-gray-100">
                    <div
                      className="h-full bg-gray-500"
                      style={{
                        width: `${(item.businesses / max) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Top performers */}
      <section className="grid gap-5 xl:grid-cols-2">
        <div className="border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">Top Selling Products</h2>
          <p className="mt-1 text-xs text-gray-500">
            Ranked by units sold in completed orders.
          </p>

          {analytics.topProducts.length === 0 ? (
            <EmptyState message="No completed product sales yet." />
          ) : (
            <div className="mt-5 space-y-5">
              {analytics.topProducts.map((product, index) => (
                <div key={product.productId}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-gray-100 text-sm font-semibold">
                        {index + 1}
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {product.productName}
                        </p>
                        <p className="mt-1 truncate text-xs text-gray-500">
                          {product.businessName}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {product.unitsSold} units sold
                        </p>
                      </div>
                    </div>

                    <strong className="shrink-0 text-sm">
                      {formatCurrency(product.revenue)}
                    </strong>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden bg-gray-100">
                    <div
                      className="h-full bg-gray-800"
                      style={{
                        width: `${
                          (Number(product.revenue) / maxProductRevenue) * 100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">Top Performing Businesses</h2>
          <p className="mt-1 text-xs text-gray-500">
            Ranked by completed-order revenue.
          </p>

          {analytics.topBusinesses.length === 0 ? (
            <EmptyState message="No completed business sales yet." />
          ) : (
            <div className="mt-5 space-y-5">
              {analytics.topBusinesses.map((business, index) => (
                <div key={business.businessId}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-gray-100 text-sm font-semibold">
                        {index + 1}
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {business.businessName}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {business.completedOrders} completed orders
                        </p>
                      </div>
                    </div>

                    <strong className="shrink-0 text-sm">
                      {formatCurrency(business.revenue)}
                    </strong>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden bg-gray-100">
                    <div
                      className="h-full bg-gray-500"
                      style={{
                        width: `${
                          (Number(business.revenue) / maxBusinessRevenue) * 100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Inventory analytics */}
      <section className="border border-gray-200 bg-white p-5">
        <div>
          <h2 className="font-semibold">Inventory Overview</h2>
          <p className="mt-1 text-xs text-gray-500">
            Product availability across the marketplace.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <InventoryCard
            label="In Stock"
            value={inventory.inStock}
            icon={<Boxes size={19} />}
          />

          <InventoryCard
            label="Low Stock"
            value={inventory.lowStock}
            icon={<AlertTriangle size={19} />}
          />

          <InventoryCard
            label="Out of Stock"
            value={inventory.outOfStock}
            icon={<CircleX size={19} />}
          />

          <InventoryCard
            label="Missing Inventory"
            value={inventory.missingInventory}
            icon={<Package size={19} />}
          />
        </div>

        <div className="mt-6">
          <div className="flex h-4 w-full overflow-hidden bg-gray-100">
            {inventoryTotal > 0 && (
              <>
                <div
                  className="h-full bg-gray-800"
                  style={{
                    width: `${(inventory.inStock / inventoryTotal) * 100}%`,
                  }}
                />

                <div
                  className="h-full bg-gray-500"
                  style={{
                    width: `${(inventory.lowStock / inventoryTotal) * 100}%`,
                  }}
                />

                <div
                  className="h-full bg-gray-300"
                  style={{
                    width: `${(inventory.outOfStock / inventoryTotal) * 100}%`,
                  }}
                />

                <div
                  className="h-full bg-gray-100"
                  style={{
                    width: `${
                      (inventory.missingInventory / inventoryTotal) * 100
                    }%`,
                  }}
                />
              </>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-500">
            <span>In Stock: {inventory.inStock}</span>
            <span>Low Stock: {inventory.lowStock}</span>
            <span>Out of Stock: {inventory.outOfStock}</span>
            <span>Missing: {inventory.missingInventory}</span>
          </div>
        </div>

        <p className="mt-5 text-xs text-gray-500">
          Stock classification: In Stock greater than 5, Low Stock between 1 and
          5, Out of Stock equal to 0.
        </p>
      </section>

      <p className="border-t border-gray-200 pt-4 text-xs text-gray-500">
        Revenue represents completed-order sales, not independently verified
        payment settlements. Monthly trends show the current month and previous
        11 months.
      </p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon,
  description,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  description: string;
}) {
  return (
    <div className="border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-gray-500">{label}</p>

        <div className="flex h-10 w-10 items-center justify-center bg-gray-100">
          {icon}
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold tracking-tight">{value}</p>

      <p className="mt-2 text-xs text-gray-500">{description}</p>
    </div>
  );
}

function SmallMetric({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="border border-gray-200 bg-white p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-2 text-xl font-bold">
        {typeof value === "number" ? formatNumber(value) : value}
      </p>
    </div>
  );
}

function InventoryCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 border border-gray-200 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-gray-100">
        {icon}
      </div>

      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-1 text-xl font-bold">{value}</p>
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-12 text-center text-sm text-gray-500">{message}</div>
  );
}
