"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Store,
  MapPin,
  MapPinned,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  User,
  Phone,
  Mail,
  Building2,
  CalendarDays,
  Navigation,
  Eye,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type LocationFilter = "all" | "complete" | "missing";

type BusinessOwner = {
  id: string;
  name: string;
  email: string;
};

type AdminBusiness = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  image_url: string | null;
  created_at: string | null;
  owner: BusinessOwner | BusinessOwner[] | null;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type BusinessStats = {
  totalBusinesses: number;
  businessesWithLocation: number;
  businessesMissingLocation: number;
};

function getOwner(owner: AdminBusiness["owner"]): BusinessOwner | null {
  if (Array.isArray(owner)) {
    return owner[0] ?? null;
  }

  return owner;
}

export default function AdminBusinessesPage() {
  const router = useRouter();

  const [businesses, setBusinesses] = useState<AdminBusiness[]>([]);
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState<LocationFilter>("all");

  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [stats, setStats] = useState<BusinessStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(0);

  const [selectedBusiness, setSelectedBusiness] =
    useState<AdminBusiness | null>(null);

  const fetchBusinesses = useCallback(async () => {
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
        location: locationFilter,
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const response = await fetch(
        `${API_URL}/api/admin/businesses?${params.toString()}`,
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
        setError("You do not have permission to view businesses.");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Unable to load businesses.");
      }

      if (
        !result.stats ||
        typeof result.stats.totalBusinesses !== "number" ||
        typeof result.stats.businessesWithLocation !== "number" ||
        typeof result.stats.businessesMissingLocation !== "number"
      ) {
        throw new Error("Invalid business statistics received from server.");
      }

      setBusinesses(Array.isArray(result.businesses) ? result.businesses : []);

      setPagination(result.pagination);
      setStats(result.stats);
    } catch (err) {
      console.error("Admin businesses error:", err);

      setError(
        err instanceof Error ? err.message : "Unable to load businesses.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, locationFilter, search, router]);

  // Debounced search and data fetching.
  useEffect(() => {
    const timeout = setTimeout(() => {
      void fetchBusinesses();
    }, 350);

    return () => clearTimeout(timeout);
  }, [fetchBusinesses, refreshing]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleLocationFilter = (value: LocationFilter) => {
    setLocationFilter(value);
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
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Administration
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Business Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Monitor registered businesses and their location information.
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

      {/* Global statistics */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          label="Total Businesses"
          value={stats?.totalBusinesses ?? "—"}
          icon={<Store size={20} />}
        />

        <SummaryCard
          label="Location Complete"
          value={stats?.businessesWithLocation ?? "—"}
          icon={<MapPinned size={20} />}
        />

        <SummaryCard
          label="Location Missing"
          value={stats?.businessesMissingLocation ?? "—"}
          icon={<MapPin size={20} />}
        />
      </div>

      {/* Business table */}
      <section className="mt-8 overflow-hidden border border-gray-200 bg-white">
        {/* Search */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 px-5 py-5">
          <div>
            <h2 className="font-semibold">Registered Businesses</h2>

            <p className="mt-1 text-sm text-gray-500">
              View business profiles, owners and location details.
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
              placeholder="Search business name..."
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

        {/* Location filters */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 px-5 py-4">
          {(
            [
              ["all", "All Businesses"],
              ["complete", "Location Complete"],
              ["missing", "Location Missing"],
            ] as [LocationFilter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => handleLocationFilter(value)}
              className={`border px-4 py-2 text-sm font-medium transition ${
                locationFilter === value
                  ? "border-black bg-black text-white"
                  : "border-gray-200 text-gray-600 hover:border-black"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Table states */}
        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
            <Loader2 size={20} className="animate-spin" />
            Loading businesses...
          </div>
        ) : error ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Business records could not be displayed.
          </div>
        ) : businesses.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Building2 size={32} className="mx-auto text-gray-400" />

            <h3 className="mt-4 font-semibold">No businesses found</h3>

            <p className="mt-2 text-sm text-gray-500">
              Try another search or location filter.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">Business</th>

                    <th className="px-5 py-4 font-medium">Owner</th>

                    <th className="px-5 py-4 font-medium">Location</th>

                    <th className="px-5 py-4 font-medium">Coordinates</th>

                    <th className="px-5 py-4 font-medium">Status</th>

                    <th className="px-5 py-4 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {businesses.map((business) => {
                    const owner = getOwner(business.owner);

                    const hasLocation =
                      business.latitude !== null && business.longitude !== null;

                    return (
                      <tr key={business.id} className="hover:bg-gray-50">
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold">
                            {business.name}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {business.phone || "No phone provided"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-medium">
                            {owner?.name || "Owner unavailable"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {owner?.email || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm text-gray-700">
                            {business.city || "—"}
                          </p>

                          <p className="mt-1 max-w-[180px] truncate text-xs text-gray-500">
                            {business.address || "No address"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-xs text-gray-600">
                          {hasLocation ? (
                            <div>
                              <p>{business.latitude?.toFixed(5)}</p>
                              <p>{business.longitude?.toFixed(5)}</p>
                            </div>
                          ) : (
                            "Not available"
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <LocationBadge complete={hasLocation} />
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedBusiness(business)}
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
                businesses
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

      {/* Business details modal */}
      {selectedBusiness && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedBusiness(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="business-details-title"
            className="my-8 w-full max-w-xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
              <div>
                <h2 id="business-details-title" className="text-xl font-bold">
                  Business Details
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Business profile and owner information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBusiness(null)}
                aria-label="Close"
                className="p-2 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <p className="text-xs text-gray-500">Business Name</p>

                <p className="mt-1 text-lg font-semibold">
                  {selectedBusiness.name}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Description</p>

                <p className="mt-1 text-sm text-gray-700">
                  {selectedBusiness.description || "No description provided."}
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <DetailItem
                  icon={<User size={16} />}
                  label="Owner"
                  value={
                    getOwner(selectedBusiness.owner)?.name ||
                    "Owner unavailable"
                  }
                />

                <DetailItem
                  icon={<Mail size={16} />}
                  label="Owner Email"
                  value={getOwner(selectedBusiness.owner)?.email || "—"}
                />

                <DetailItem
                  icon={<Phone size={16} />}
                  label="Phone"
                  value={selectedBusiness.phone || "Not provided"}
                />

                <DetailItem
                  icon={<Building2 size={16} />}
                  label="City"
                  value={selectedBusiness.city || "Not provided"}
                />
              </div>

              <div>
                <p className="text-xs text-gray-500">Business Address</p>

                <p className="mt-1 text-sm text-gray-700">
                  {selectedBusiness.address || "Not provided"}
                </p>
              </div>

              <div className="border-t border-gray-200 pt-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">Location Information</h3>

                  <LocationBadge
                    complete={
                      selectedBusiness.latitude !== null &&
                      selectedBusiness.longitude !== null
                    }
                  />
                </div>

                {selectedBusiness.latitude !== null &&
                selectedBusiness.longitude !== null ? (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="bg-gray-50 p-3">
                      <p className="text-xs text-gray-500">Latitude</p>
                      <p className="mt-1 text-sm font-medium">
                        {selectedBusiness.latitude}
                      </p>
                    </div>

                    <div className="bg-gray-50 p-3">
                      <p className="text-xs text-gray-500">Longitude</p>
                      <p className="mt-1 text-sm font-medium">
                        {selectedBusiness.longitude}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-gray-500">
                    Business coordinates have not been saved.
                  </p>
                )}

                {selectedBusiness.latitude !== null &&
                  selectedBusiness.longitude !== null && (
                    <a
                      href={`https://www.google.com/maps?q=${encodeURIComponent(
                        `${selectedBusiness.latitude},${selectedBusiness.longitude}`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 border border-gray-200 px-4 py-2 text-sm font-medium hover:border-black"
                    >
                      <Navigation size={15} />
                      Open in Google Maps
                    </a>
                  )}
              </div>

              <div className="border-t border-gray-200 pt-4">
                <DetailItem
                  icon={<CalendarDays size={16} />}
                  label="Registered On"
                  value={
                    selectedBusiness.created_at
                      ? new Date(selectedBusiness.created_at).toLocaleString(
                          "en-IN",
                        )
                      : "Not available"
                  }
                />

                <p className="mt-4 text-xs text-gray-500">
                  Business ID: {selectedBusiness.id}
                </p>

                <p className="mt-2 break-all text-xs text-gray-500">
                  Owner ID: {selectedBusiness.owner_id}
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

function LocationBadge({ complete }: { complete: boolean }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap border px-2.5 py-1 text-xs font-medium ${
        complete
          ? "border-gray-300 bg-gray-100 text-gray-800"
          : "border-amber-200 bg-amber-50 text-amber-700"
      }`}
    >
      {complete ? "Location Complete" : "Location Missing"}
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
    <div className="min-w-0">
      <div className="flex items-center gap-2 text-xs text-gray-500">
        {icon}
        {label}
      </div>

      <p className="mt-2 break-all text-sm font-medium">{value}</p>
    </div>
  );
}
