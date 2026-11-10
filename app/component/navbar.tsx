"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import {
  ShoppingCart,
  ShoppingBag,
  LogOut,
  Store,
  Menu,
  X,
  UserRound,
  ShieldCheck,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";
import { useCart } from "@/app/context/CartContext";

const navigation = [
  { name: "Home", href: "/" },
  { name: "Products", href: "/products" },
  { name: "Stores", href: "/stores" },
  { name: "How it works", href: "/#how-it-works" },
];

type UserRole = "customer" | "seller" | "admin" | null;

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<UserRole>(null);

  const [loading, setLoading] = useState(true);
  const [roleLoading, setRoleLoading] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { itemCount } = useCart();

  // Fetch authenticated user's role from Supabase.
  useEffect(() => {
    let mounted = true;
    let requestId = 0;

    const syncUser = async (currentUser: User | null) => {
      const currentRequest = ++requestId;

      if (!mounted) return;

      setUser(currentUser);
      setUserRole(null);
      setLoading(false);

      if (!currentUser) {
        setRoleLoading(false);
        return;
      }

      setRoleLoading(true);

      try {
        const { data, error } = await supabase
          .from("users")
          .select("role")
          .eq("id", currentUser.id)
          .maybeSingle();

        if (error) throw error;

        if (!mounted || currentRequest !== requestId) return;

        const role = data?.role;

        if (role === "customer" || role === "seller" || role === "admin") {
          setUserRole(role);
        } else {
          setUserRole(null);
        }
      } catch (error) {
        console.error("Failed to fetch user role:", error);

        if (mounted && currentRequest === requestId) {
          setUserRole(null);
        }
      } finally {
        if (mounted && currentRequest === requestId) {
          setRoleLoading(false);
        }
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncUser(session?.user ?? null);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.error("Session check failed:", error.message);
      }

      void syncUser(data.session?.user ?? null);
    });

    return () => {
      mounted = false;
      requestId++;
      subscription.unsubscribe();
    };
  }, []);

  // Close mobile menu when route changes.
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Logout.
  const handleLogout = async () => {
    if (logoutLoading) return;

    setLogoutLoading(true);
    setLogoutError("");

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setUser(null);
      setUserRole(null);
      setMobileMenuOpen(false);

      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
      setLogoutError("Unable to log out. Please try again.");
    } finally {
      setLogoutLoading(false);
    }
  };

  const displayName =
    user?.user_metadata?.name || user?.email?.split("@")[0] || "My Account";

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase() ?? "")
    .join("");

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  // Role-based dashboard link.
  const dashboardHref =
    userRole === "seller" ? "/seller" : userRole === "admin" ? "/admin" : null;

  const dashboardLabel =
    userRole === "seller"
      ? "Seller Dashboard"
      : userRole === "admin"
        ? "Admin Panel"
        : null;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
        {/* Logo */}
        <Link
          href="/"
          aria-label="LocalLink homepage"
          className="group flex shrink-0 items-center gap-2.5"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-black text-white transition duration-300 group-hover:rotate-[-5deg] group-hover:scale-105">
            <Store size={21} strokeWidth={2.2} />
          </span>

          <span className="text-[21px] font-bold tracking-tight text-black">
            LocalLink<span className="text-gray-400">.</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-8 md:flex lg:gap-10"
        >
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`relative py-2 text-[13px] font-medium transition-colors duration-200 ${
                isActive(item.href)
                  ? "text-black"
                  : "text-gray-500 hover:text-black"
              }`}
            >
              {item.name}

              {isActive(item.href) && (
                <span className="absolute -bottom-[3px] left-0 h-[2px] w-full rounded-full bg-black" />
              )}
            </Link>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Cart */}
          <Link
            href="/cart"
            aria-label={`Shopping cart, ${itemCount} items`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-gray-800 transition hover:bg-gray-100"
          >
            <ShoppingCart size={21} strokeWidth={1.9} />

            {itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-black px-1 text-[10px] font-bold text-white ring-2 ring-white">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </Link>

          <div className="hidden h-8 w-px bg-gray-200 sm:block" />

          {/* Authentication */}
          {loading ? (
            <div className="h-10 w-28 animate-pulse rounded-full bg-gray-100" />
          ) : user ? (
            <div className="hidden items-center gap-3 sm:flex">
              {/* User Avatar */}
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-black">
                {initials || "U"}
              </div>

              {/* Role-based Dashboard Button */}
              {!roleLoading && dashboardHref && dashboardLabel && (
                <Link
                  href={dashboardHref}
                  className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2.5 text-xs font-semibold text-black transition hover:bg-gray-100"
                >
                  {userRole === "admin" ? (
                    <ShieldCheck size={15} />
                  ) : (
                    <Store size={15} />
                  )}
                  {dashboardLabel}
                </Link>
              )}

              {/* Customer My Orders Button */}
              {!roleLoading && userRole === "customer" && (
                <Link
                  href="/orders"
                  aria-current={
                    pathname.startsWith("/orders") ? "page" : undefined
                  }
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
                    pathname.startsWith("/orders")
                      ? "border-black bg-black text-white!"
                      : "border-gray-200 text-black hover:bg-gray-100"
                  }`}
                >
                  <ShoppingBag size={15} />
                  My Orders
                </Link>
              )}

              {/* User Information */}
              <div className="max-w-[130px]">
                <p className="text-[10px] font-medium text-gray-400">
                  Welcome back
                </p>
                <p className="truncate text-sm font-semibold text-black">
                  {displayName}
                </p>
              </div>

              {/* Logout */}
              <button
                type="button"
                onClick={handleLogout}
                disabled={logoutLoading}
                className="flex items-center gap-2 rounded-full bg-black px-5 py-3 text-xs font-semibold text-white transition duration-200 hover:bg-gray-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogOut size={15} />
                {logoutLoading ? "Logging out..." : "Logout"}
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className="rounded-full px-4 py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 hover:text-black"
              >
                Login
              </Link>

              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-full bg-black px-5 py-3 text-xs font-semibold !text-white transition-all duration-200 hover:bg-gray-800 active:scale-95"
              >
                <span className="!text-white">Get started</span>
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((previous) => !previous)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            className="flex h-10 w-10 items-center justify-center rounded-full text-black transition hover:bg-gray-100 md:hidden"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Logout Error */}
      {logoutError && (
        <p role="alert" className="px-4 pb-2 text-center text-xs text-red-600">
          {logoutError}
        </p>
      )}

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-gray-100 bg-white px-5 py-5 shadow-lg md:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`rounded-lg px-4 py-3 text-sm font-medium transition ${
                  isActive(item.href)
                    ? "bg-gray-100 text-black"
                    : "text-gray-600 hover:bg-gray-50 hover:text-black"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="my-4 border-t border-gray-100" />

          {loading ? (
            <div className="h-10 animate-pulse rounded-lg bg-gray-100" />
          ) : user ? (
            <div className="space-y-3">
              {/* Mobile User Information */}
              <div className="flex items-center gap-3 px-3 py-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-sm font-bold">
                  {initials || "U"}
                </div>

                <div className="min-w-0">
                  <p className="text-xs text-gray-400">Signed in as</p>
                  <p className="truncate text-sm font-semibold text-black">
                    {displayName}
                  </p>
                </div>
              </div>

              {/* Mobile Customer My Orders */}
              {!roleLoading && userRole === "customer" && (
                <Link
                  href="/orders"
                  aria-current={
                    pathname.startsWith("/orders") ? "page" : undefined
                  }
                  className={`flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition ${
                    pathname.startsWith("/orders")
                      ? "border-black bg-black text-white"
                      : "border-gray-200 text-black hover:bg-gray-100"
                  }`}
                >
                  <ShoppingBag size={17} />
                  My Orders
                </Link>
              )}

              {/* Mobile Role-based Dashboard Button */}
              {!roleLoading && dashboardHref && dashboardLabel && (
                <Link
                  href={dashboardHref}
                  className="flex w-full items-center justify-center gap-2 border border-gray-200 px-4 py-3 text-sm font-semibold text-black transition hover:bg-gray-100"
                >
                  {userRole === "admin" ? (
                    <ShieldCheck size={17} />
                  ) : (
                    <Store size={17} />
                  )}
                  {dashboardLabel}
                </Link>
              )}

              {/* Mobile Logout */}
              <button
                type="button"
                onClick={handleLogout}
                disabled={logoutLoading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
              >
                <LogOut size={16} />
                {logoutLoading ? "Logging out..." : "Logout"}
              </button>
            </div>
          ) : (
            <div className="flex gap-3">
              <Link
                href="/login"
                className="flex flex-1 items-center justify-center gap-2 rounded-full border border-gray-200 px-4 py-3 text-sm font-semibold"
              >
                <UserRound size={16} />
                Login
              </Link>

              <Link
                href="/register"
                className="flex flex-1 items-center justify-center rounded-full bg-black px-4 py-3 text-sm font-semibold text-white"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
