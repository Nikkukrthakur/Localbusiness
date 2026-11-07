"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Store,
  Package,
  ShoppingBag,
  ClipboardCheck,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type DashboardStats = {
  totalCustomers: number;
  totalSellers: number;
  totalProducts: number;
  totalOrders: number;
};

const initialStats: DashboardStats = {
  totalCustomers: 0,
  totalSellers: 0,
  totalProducts: 0,
  totalOrders: 0,
};

const statConfig = [
  {
    key: "totalCustomers" as const,
    label: "Total Customers",
    icon: Users,
    description: "Registered marketplace customers",
    href: "/admin/users",
  },
  {
    key: "totalSellers" as const,
    label: "Total Sellers",
    icon: Store,
    description: "Approved business owners",
    href: "/admin/users",
  },
  {
    key: "totalProducts" as const,
    label: "Total Products",
    icon: Package,
    description: "Products listed on LocalLink",
    href: "/admin/products",
  },
  {
    key: "totalOrders" as const,
    label: "Total Orders",
    icon: ShoppingBag,
    description: "Marketplace orders",
    href: "/admin/orders",
  },
];

export default function AdminDashboard() {
  const router = useRouter();

  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardStats = useCallback(async () => {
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
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

      if (response.status === 401) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        setError("You do not have permission to access dashboard statistics.");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load dashboard statistics.");
      }

      const result = await response.json();

      if (!result.success || !result.analytics?.overview) {
        throw new Error("Invalid dashboard response received from server.");
      }

      const overview = result.analytics.overview;

      setStats({
        totalCustomers: Number(overview.totalCustomers ?? 0),
        totalSellers: Number(overview.totalSellers ?? 0),
        totalProducts: Number(overview.totalProducts ?? 0),
        totalOrders: Number(overview.totalOrders ?? 0),
      });
    } catch (err) {
      console.error("Admin dashboard error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading dashboard statistics.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Administration
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-950">
            Admin Dashboard
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Monitor and manage your LocalLink marketplace.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchDashboardStats}
          disabled={loading}
          className="inline-flex items-center gap-2 border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Statistics */}
      <section className="mt-8">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-gray-900">
            Marketplace Overview
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Current platform-wide statistics.
          </p>
        </div>

        {error && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={fetchDashboardStats}
              className="text-sm font-semibold text-red-800 underline"
            >
              Try again
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statConfig.map((stat) => {
            const Icon = stat.icon;

            return (
              <Link
                key={stat.key}
                href={stat.href}
                className="group border border-gray-200 bg-white p-5 transition hover:border-gray-400"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">{stat.label}</p>

                  <div className="flex h-10 w-10 items-center justify-center bg-gray-100 text-gray-800">
                    <Icon size={19} />
                  </div>
                </div>

                <p className="mt-4 text-3xl font-bold tracking-tight text-gray-950">
                  {loading ? "—" : stats[stat.key].toLocaleString("en-IN")}
                </p>

                <div className="mt-2 flex items-center justify-between">
                  <p className="text-xs text-gray-500">{stat.description}</p>
                  <ArrowRight
                    size={14}
                    className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-black"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Seller Applications */}
      <section className="mt-8 border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-gray-950">Seller Applications</h2>
            <p className="mt-1 text-sm text-gray-500">
              Review and manage businesses requesting to join LocalLink.
            </p>
          </div>

          <Link
            href="/admin/applications"
            style={{
              backgroundColor: "#000000",
              color: "#ffffff",
            }}
            className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold transition hover:bg-gray-800"
          >
            <span style={{ color: "#ffffff" }}>Manage Applications</span>
            <ArrowRight size={16} color="#ffffff" />
          </Link>
        </div>

        <div className="mt-6 flex items-center gap-3 border border-gray-100 bg-gray-50 p-4">
          <ClipboardCheck size={22} className="shrink-0 text-gray-600" />
          <p className="text-sm text-gray-600">
            Review seller applications, verify business information, and approve
            eligible sellers from the applications section.
          </p>
        </div>
      </section>

      {/* Quick Navigation */}
      <section className="mt-8">
        <h2 className="text-sm font-semibold text-gray-900">
          Quick Management
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            {
              title: "Manage Users",
              description: "View customers, sellers and administrators.",
              href: "/admin/users",
            },
            {
              title: "Manage Products",
              description: "Monitor marketplace product listings.",
              href: "/admin/products",
            },
            {
              title: "View Orders",
              description: "Monitor orders across all businesses.",
              href: "/admin/orders",
            },
          ].map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="flex items-center justify-between border border-gray-200 bg-white p-5 transition hover:border-gray-400"
            >
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-gray-500">{item.description}</p>
              </div>
              <ArrowRight size={16} className="shrink-0 text-gray-500" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
