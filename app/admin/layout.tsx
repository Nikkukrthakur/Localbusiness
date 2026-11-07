"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Store,
  Package,
  ShoppingBag,
  ClipboardCheck,
  ChartNoAxesCombined,
  LogOut,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const navigation = [
  { name: "Overview", href: "/admin", icon: LayoutDashboard },
  {
    name: "Seller Applications",
    href: "/admin/applications",
    icon: ClipboardCheck,
  },
  { name: "Users", href: "/admin/users", icon: Users },
  { name: "Businesses", href: "/admin/businesses", icon: Store },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Orders", href: "/admin/orders", icon: ShoppingBag },
  {
    name: "Analytics",
    href: "/admin/analytics",
    icon: ChartNoAxesCombined,
  },
];

type AccessState = "checking" | "allowed" | "forbidden" | "error";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<User | null>(null);
  const [accessState, setAccessState] = useState<AccessState>("checking");
  const [errorMessage, setErrorMessage] = useState("");
  const [logoutLoading, setLogoutLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    const verifyAdmin = async (accessToken: string) => {
      try {
        setAccessState("checking");
        setErrorMessage("");

        const response = await fetch(`${API_URL}/api/admin/verify`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          cache: "no-store",
        });

        if (!mounted) return;

        if (response.status === 401) {
          await supabase.auth.signOut();
          if (!mounted) return;
          router.replace("/login");
          return;
        }

        if (response.status === 403) {
          setAccessState("forbidden");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to verify admin permissions.");
        }

        const result = await response.json();

        if (result.success !== true) {
          throw new Error("Admin verification failed.");
        }

        setAccessState("allowed");
      } catch (error) {
        if (!mounted) return;

        console.error("Admin verification failed:", error);
        setErrorMessage("Unable to connect to the server. Please try again.");
        setAccessState("error");
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      if (!session) {
        setUser(null);
        setAccessState("checking");
        router.replace("/login");
        return;
      }

      setUser(session.user);
      void verifyAdmin(session.access_token);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error || !data.session) {
        router.replace("/login");
        return;
      }

      setUser(data.session.user);
      void verifyAdmin(data.session.access_token);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const handleLogout = async () => {
    if (logoutLoading) return;

    setLogoutLoading(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Admin logout failed:", error);
      setErrorMessage("Unable to log out. Please try again.");
    } finally {
      setLogoutLoading(false);
    }
  };

  const displayName =
    user?.user_metadata?.name || user?.email?.split("@")[0] || "Administrator";

  if (accessState === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F8F8]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-black" size={30} />
          <p className="text-sm text-gray-500">
            Verifying administrator account...
          </p>
        </div>
      </div>
    );
  }

  if (accessState === "forbidden") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F8F8] px-5">
        <div className="max-w-md border border-gray-200 bg-white p-8 text-center">
          <ShieldCheck className="mx-auto mb-4" size={38} />
          <h1 className="text-2xl font-bold">Admin access required</h1>
          <p className="mt-3 text-sm leading-6 text-gray-500">
            Your account does not have administrator permissions to access this
            workspace.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex bg-black px-6 py-3 text-sm font-semibold text-white hover:bg-gray-800"
          >
            Back to homepage
          </Link>
        </div>
      </div>
    );
  }

  if (accessState === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F8F8] px-5">
        <div className="max-w-md border border-gray-200 bg-white p-8 text-center">
          <h1 className="text-xl font-bold">Connection problem</h1>
          <p className="mt-3 text-sm text-gray-500">{errorMessage}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 bg-black px-6 py-3 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F8F8] text-[#171717]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-5 md:px-8">
        <Link href="/admin" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-black text-white">
            <ShieldCheck size={19} />
          </div>

          <span className="text-lg font-bold tracking-tight">
            LocalLink<span className="text-gray-400">.</span>
          </span>

          <span className="ml-1 hidden border-l border-gray-200 pl-3 text-xs text-gray-500 sm:block">
            Admin Panel
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs text-gray-400">Welcome back</p>
            <p className="max-w-36 truncate text-sm font-semibold">
              {displayName}
            </p>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-xs font-bold">
            {displayName.trim().charAt(0).toUpperCase()}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutLoading}
            aria-label="Log out"
            className="flex h-9 items-center gap-2 border border-gray-200 px-3 text-xs font-semibold hover:bg-gray-100 disabled:opacity-50"
          >
            <LogOut size={15} />
            <span className="hidden sm:inline">
              {logoutLoading ? "Logging out..." : "Logout"}
            </span>
          </button>
        </div>
      </header>

      <div className="mx-auto flex min-h-[calc(100vh-64px)] max-w-[1600px] flex-col md:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 border-b border-gray-200 bg-white md:w-64 md:border-r md:border-b-0">
          <div className="px-5 py-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">
              Administration
            </p>

            <nav
              aria-label="Admin navigation"
              className="mt-4 flex gap-2 overflow-x-auto md:flex-col"
            >
              {navigation.map((item) => {
                const isActive =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);

                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    style={{
                      backgroundColor: isActive ? "#000000" : "transparent",
                      color: isActive ? "#ffffff" : "#4b5563",
                    }}
                    className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                      isActive
                        ? "hover:bg-gray-900"
                        : "hover:bg-gray-100 hover:text-black"
                    }`}
                  >
                    <Icon size={18} />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mx-5 hidden border-t border-gray-100 pt-5 md:block">
            <div className="bg-[#F8F8F8] p-4">
              <p className="text-xs font-semibold">Admin workspace</p>
              <p className="mt-2 text-xs leading-5 text-gray-500">
                Monitor marketplace activity and manage LocalLink.
              </p>
              <Link
                href="/"
                className="mt-3 inline-block text-xs font-semibold underline underline-offset-4"
              >
                Visit marketplace
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-5 md:p-8 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
