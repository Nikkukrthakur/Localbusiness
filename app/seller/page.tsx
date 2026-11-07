"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  IndianRupee,
  ArrowUpRight,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

type DashboardStats = {
  totalOrders: number;
  totalProducts: number;
  totalRevenue: number;
  pendingOrders: number;
};

const initialStats: DashboardStats = {
  totalOrders: 0,
  totalProducts: 0,
  totalRevenue: 0,
  pendingOrders: 0,
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function SellerDashboardPage() {
  const router = useRouter();

  const [stats, setStats] = useState(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = useCallback(async () => {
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

      const response = await fetch(`${API_URL}/api/business/dashboard-stats`, {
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
        setError("Seller access is required to view dashboard statistics.");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true || !result.stats) {
        throw new Error(
          result.message || "Unable to load dashboard statistics.",
        );
      }

      const { totalOrders, totalProducts, totalRevenue, pendingOrders } =
        result.stats;

      const values = [totalOrders, totalProducts, totalRevenue, pendingOrders];

      if (
        !values.every(
          (value) =>
            typeof value === "number" && Number.isFinite(value) && value >= 0,
        )
      ) {
        throw new Error("The server returned invalid dashboard statistics.");
      }

      setStats({
        totalOrders,
        totalProducts,
        totalRevenue,
        pendingOrders,
      });
    } catch (err) {
      console.error("Seller dashboard error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading dashboard data.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void fetchDashboardData();
  }, [fetchDashboardData]);

  const statCards = [
    {
      title: "Total Orders",
      value: stats.totalOrders.toLocaleString("en-IN"),
      description: "Orders received",
      icon: ShoppingBag,
    },
    {
      title: "Total Products",
      value: stats.totalProducts.toLocaleString("en-IN"),
      description: "Products listed",
      icon: Package,
    },
    {
      title: "Total Revenue",
      value: `₹${stats.totalRevenue.toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      })}`,
      description: "Completed sales",
      icon: IndianRupee,
    },
    {
      title: "Pending Orders",
      value: stats.pendingOrders.toLocaleString("en-IN"),
      description: "Awaiting confirmation",
      icon: LayoutDashboard,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Seller workspace
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Dashboard Overview
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage your store, products and customer orders.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchDashboardData}
          disabled={loading}
          className="flex items-center gap-2 border border-gray-200 bg-white px-4 py-3 text-sm font-medium transition hover:border-black disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <RefreshCw size={16} />
          )}

          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />

          <div>
            <p>{error}</p>

            <button
              type="button"
              onClick={fetchDashboardData}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Statistics */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="border border-gray-200 bg-white p-5 transition hover:border-gray-400"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{stat.title}</p>

                <div className="flex h-10 w-10 items-center justify-center bg-gray-100">
                  <Icon size={19} />
                </div>
              </div>

              <h2 className="mt-5 text-3xl font-bold">
                {loading ? (
                  <span className="inline-block h-9 w-12 animate-pulse bg-gray-100" />
                ) : (
                  stat.value
                )}
              </h2>

              <p className="mt-2 text-xs text-gray-400">{stat.description}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold">Quick Actions</h2>

        <p className="mt-1 text-sm text-gray-500">
          Manage your daily store operations.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Manage Orders",
              description: "View and process customer orders.",
              href: "/seller/orders",
            },
            {
              title: "Manage Products",
              description: "Add, edit and remove products.",
              href: "/seller/products",
            },
            {
              title: "Manage Inventory",
              description: "Monitor and update product stock.",
              href: "/seller/inventory",
            },
          ].map((action) => (
            <Link
              key={action.title}
              href={action.href}
              className="group flex items-center justify-between border border-gray-200 bg-white p-5 transition hover:border-black"
            >
              <div>
                <h3 className="font-semibold">{action.title}</h3>

                <p className="mt-2 text-xs text-gray-500">
                  {action.description}
                </p>
              </div>

              <ArrowUpRight
                size={19}
                className="text-gray-400 transition group-hover:text-black"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* Getting Started */}
      <section className="mt-10 border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold">Welcome to LocalLink Seller</h2>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
          Your seller workspace is ready. Start by adding products, managing
          inventory and processing customer orders.
        </p>
      </section>
    </div>
  );
}
