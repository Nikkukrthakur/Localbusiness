"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Users,
  UserCheck,
  Store,
  ShieldCheck,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  X,
  CalendarDays,
  Mail,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type UserRole = "admin" | "customer" | "seller";
type RoleFilter = "all" | UserRole;

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string | null;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type AdminStats = {
  totalUsers: number;
  customers: number;
  sellers: number;
  admins: number;
};

export default function AdminUsersPage() {
  const router = useRouter();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<RoleFilter>("all");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [stats, setStats] = useState<AdminStats | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(0);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

  const fetchUsers = useCallback(async () => {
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
      });

      if (role !== "all") {
        params.set("role", role);
      }

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const response = await fetch(
        `${API_URL}/api/admin/users?${params.toString()}`,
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
        setError("You do not have permission to view users.");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Unable to load users.");
      }

      if (
        !result.stats ||
        typeof result.stats.totalUsers !== "number" ||
        typeof result.stats.customers !== "number" ||
        typeof result.stats.sellers !== "number" ||
        typeof result.stats.admins !== "number"
      ) {
        throw new Error("Invalid user statistics received from server.");
      }

      setUsers(Array.isArray(result.users) ? result.users : []);

      setPagination(result.pagination);
      setStats(result.stats);
    } catch (err) {
      console.error("Admin users error:", err);

      setError(err instanceof Error ? err.message : "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, [page, role, search, router]);

  // Debounced search and data fetching.
  useEffect(() => {
    const timeout = setTimeout(() => {
      void fetchUsers();
    }, 350);

    return () => clearTimeout(timeout);
  }, [fetchUsers, refreshing]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleRoleChange = (value: RoleFilter) => {
    setRole(value);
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
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Administration
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            User Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            View and monitor all registered LocalLink users.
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

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {/* Global Summary Statistics */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Users"
          value={stats?.totalUsers ?? "—"}
          icon={<Users size={20} />}
        />

        <SummaryCard
          label="Customers"
          value={stats?.customers ?? "—"}
          icon={<UserCheck size={20} />}
        />

        <SummaryCard
          label="Sellers"
          value={stats?.sellers ?? "—"}
          icon={<Store size={20} />}
        />

        <SummaryCard
          label="Administrators"
          value={stats?.admins ?? "—"}
          icon={<ShieldCheck size={20} />}
        />
      </div>

      {/* Users Table */}
      <section className="mt-8 overflow-hidden border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 px-5 py-5">
          <div>
            <h2 className="font-semibold">Registered Users</h2>

            <p className="mt-1 text-sm text-gray-500">
              Search and filter registered accounts.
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
              placeholder="Search name or email..."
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

        {/* Role Filters */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 px-5 py-4">
          {(
            [
              ["all", "All Users"],
              ["customer", "Customers"],
              ["seller", "Sellers"],
              ["admin", "Admins"],
            ] as [RoleFilter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => handleRoleChange(value)}
              className={`border px-4 py-2 text-sm font-medium transition ${
                role === value
                  ? "border-black bg-black text-white"
                  : "border-gray-200 text-gray-600 hover:border-black"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Table Content */}
        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
            <Loader2 size={20} className="animate-spin" />
            Loading users...
          </div>
        ) : error ? (
          <div className="p-12 text-center text-sm text-gray-500">
            User records could not be displayed.
          </div>
        ) : users.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Users size={32} className="mx-auto text-gray-400" />

            <h3 className="mt-4 font-semibold">No users found</h3>

            <p className="mt-2 text-sm text-gray-500">
              Try another search or role filter.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">User</th>

                    <th className="px-5 py-4 font-medium">User ID</th>

                    <th className="px-5 py-4 font-medium">Role</th>

                    <th className="px-5 py-4 font-medium">Joined</th>

                    <th className="px-5 py-4 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold">{user.name}</p>

                        <p className="mt-1 text-xs text-gray-500">
                          {user.email}
                        </p>
                      </td>

                      <td className="max-w-[180px] truncate px-5 py-4 text-xs text-gray-500">
                        {user.id}
                      </td>

                      <td className="px-5 py-4">
                        <RoleBadge role={user.role} />
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-500">
                        {user.created_at
                          ? new Date(user.created_at).toLocaleDateString(
                              "en-IN",
                            )
                          : "—"}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(user)}
                          className="border border-gray-200 px-4 py-2 text-sm font-medium hover:border-black"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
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
                users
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

      {/* User Details Modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedUser(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-details-title"
            className="my-8 w-full max-w-lg bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
              <div>
                <h2 id="user-details-title" className="text-xl font-bold">
                  User Details
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Account information
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close"
                className="p-2 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <p className="text-xs text-gray-500">Full Name</p>

                <p className="mt-1 font-semibold">{selectedUser.name}</p>
              </div>

              <DetailItem
                icon={<Mail size={16} />}
                label="Email Address"
                value={selectedUser.email}
              />

              <DetailItem
                icon={<ShieldCheck size={16} />}
                label="Account Role"
                value={selectedUser.role}
              />

              <DetailItem
                icon={<CalendarDays size={16} />}
                label="Registration Date"
                value={
                  selectedUser.created_at
                    ? new Date(selectedUser.created_at).toLocaleString("en-IN")
                    : "Not available"
                }
              />

              <div>
                <p className="text-xs text-gray-500">User ID</p>

                <p className="mt-1 break-all text-xs text-gray-600">
                  {selectedUser.id}
                </p>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <RoleBadge role={selectedUser.role} />

                <p className="mt-3 text-xs text-gray-500">
                  This is a read-only account view. Role changes and account
                  deletion are not enabled.
                </p>
              </div>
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

function RoleBadge({ role }: { role: UserRole }) {
  const styles: Record<UserRole, string> = {
    admin: "border-gray-900 bg-gray-900 text-white",
    seller: "border-gray-300 bg-gray-100 text-gray-800",
    customer: "border-gray-200 bg-white text-gray-600",
  };

  return (
    <span
      className={`inline-flex border px-2.5 py-1 text-xs font-medium capitalize ${styles[role]}`}
    >
      {role}
    </span>
  );
}

function DetailItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 text-xs text-gray-500">
        {icon}
        {label}
      </div>

      <p className="mt-2 break-all text-sm font-medium">{value}</p>
    </div>
  );
}
