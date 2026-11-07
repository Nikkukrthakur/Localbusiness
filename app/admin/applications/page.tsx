"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApplicationStatus = "pending" | "approved" | "rejected";
type StatusFilter = "all" | ApplicationStatus;

type SellerApplication = {
  id: string;
  user_id: string;
  business_name: string;
  business_description: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  status: ApplicationStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export default function SellerApplicationsPage() {
  const router = useRouter();

  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [selectedApplication, setSelectedApplication] =
    useState<SellerApplication | null>(null);

  const getAccessToken = async () => {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      router.replace("/login");
      return null;
    }

    return session.access_token;
  };

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = await getAccessToken();
      if (!token) return;

      const query = filter === "all" ? "" : `?status=${filter}`;

      const response = await fetch(
        `${API_URL}/api/admin/seller-applications${query}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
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
        router.replace("/");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(
          result.message || "Unable to load seller applications.",
        );
      }

      setApplications(
        Array.isArray(result.applications) ? result.applications : [],
      );
    } catch (err) {
      console.error("Seller applications loading error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load applications.",
      );
    } finally {
      setLoading(false);
    }
  }, [filter, router]);

  useEffect(() => {
    void fetchApplications();
  }, [fetchApplications]);

  const approveApplication = async (application: SellerApplication) => {
    const confirmed = window.confirm(
      `Approve ${application.business_name} as a LocalLink seller?`,
    );

    if (!confirmed) return;

    setApprovingId(application.id);
    setError("");
    setSuccess("");

    try {
      const token = await getAccessToken();
      if (!token) return;

      const response = await fetch(
        `${API_URL}/api/admin/seller-applications/${application.id}/approve`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.status === 401) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        router.replace("/");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Unable to approve application.");
      }

      setSuccess(
        `${application.business_name} has been approved successfully.`,
      );

      setSelectedApplication(null);
      await fetchApplications();
    } catch (err) {
      console.error("Seller approval error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to approve application.",
      );
    } finally {
      setApprovingId(null);
    }
  };

  const counts = useMemo(
    () => ({
      all: applications.length,
      pending: applications.filter((item) => item.status === "pending").length,
      approved: applications.filter((item) => item.status === "approved")
        .length,
      rejected: applications.filter((item) => item.status === "rejected")
        .length,
    }),
    [applications],
  );

  const filteredApplications = applications.filter((application) => {
    const term = search.trim().toLowerCase();

    return (
      application.business_name.toLowerCase().includes(term) ||
      (application.city || "").toLowerCase().includes(term) ||
      (application.phone || "").toLowerCase().includes(term)
    );
  });

  return (
    <div className="mx-auto max-w-7xl">
      {/* Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Administration
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Seller Applications
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Review and manage businesses requesting to join LocalLink.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchApplications}
          disabled={loading}
          className="inline-flex items-center gap-2 border border-gray-200 bg-white px-4 py-3 text-sm font-medium hover:border-black disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-6 border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800"
        >
          {success}
        </div>
      )}

      {/* Summary cards */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Applications"
          value={loading ? "—" : counts.all}
          icon={<Building2 size={20} />}
        />
        <SummaryCard
          label="Pending"
          value={loading ? "—" : counts.pending}
          icon={<Clock size={20} />}
        />
        <SummaryCard
          label="Approved"
          value={loading ? "—" : counts.approved}
          icon={<CheckCircle2 size={20} />}
        />
        <SummaryCard
          label="Rejected"
          value={loading ? "—" : counts.rejected}
          icon={<X size={20} />}
        />
      </div>

      {/* Applications table */}
      <section className="mt-8 overflow-hidden border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 px-5 py-5">
          <div>
            <h2 className="font-semibold">All Applications</h2>
            <p className="mt-1 text-sm text-gray-500">
              Review submitted seller applications.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search business, city, phone..."
              className="w-full border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-black"
            />
          </div>
        </div>

        {/* Status filters */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 px-5 py-4">
          {(
            [
              ["all", "All"],
              ["pending", "Pending"],
              ["approved", "Approved"],
              ["rejected", "Rejected"],
            ] as [StatusFilter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`border px-4 py-2 text-sm font-medium ${
                filter === value
                  ? "border-black bg-black text-white"
                  : "border-gray-200 text-gray-600 hover:border-black"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
            <Loader2 size={20} className="animate-spin" />
            Loading applications...
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Building2 size={32} className="mx-auto text-gray-400" />
            <h3 className="mt-4 font-semibold">No applications found</h3>
            <p className="mt-2 text-sm text-gray-500">
              Try changing your search or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Business</th>
                  <th className="px-5 py-4 font-medium">Location</th>
                  <th className="px-5 py-4 font-medium">Submitted</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredApplications.map((application) => (
                  <tr key={application.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold">
                        {application.business_name}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {application.phone || "No phone provided"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {application.city || "—"}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-500">
                      {new Date(application.created_at).toLocaleDateString(
                        "en-IN",
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={application.status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedApplication(application)}
                          className="inline-flex items-center gap-2 border border-gray-200 px-3 py-2 text-sm font-medium hover:border-black"
                        >
                          <Eye size={15} />
                          View
                        </button>

                        {application.status === "pending" && (
                          <button
                            type="button"
                            onClick={() => void approveApplication(application)}
                            disabled={approvingId !== null}
                            className="whitespace-nowrap bg-black px-3 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                          >
                            {approvingId === application.id
                              ? "Approving..."
                              : "Approve"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Application details modal */}
      {selectedApplication && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedApplication(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="application-title"
            className="my-8 w-full max-w-lg bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
              <div>
                <h2 id="application-title" className="text-xl font-bold">
                  Application Details
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Review business information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedApplication(null)}
                aria-label="Close"
                className="p-2 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <p className="text-xs text-gray-500">Business Name</p>
                <p className="mt-1 font-semibold">
                  {selectedApplication.business_name}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Description</p>
                <p className="mt-1 text-sm text-gray-700">
                  {selectedApplication.business_description ||
                    "No description provided"}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <DetailItem
                  icon={<Phone size={16} />}
                  label="Phone"
                  value={selectedApplication.phone || "Not provided"}
                />
                <DetailItem
                  icon={<MapPin size={16} />}
                  label="City"
                  value={selectedApplication.city || "Not provided"}
                />
              </div>

              <div>
                <p className="text-xs text-gray-500">Address</p>
                <p className="mt-1 text-sm text-gray-700">
                  {selectedApplication.address || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Application ID</p>
                <p className="mt-1 break-all text-xs text-gray-600">
                  {selectedApplication.id}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-gray-200 pt-5">
                <StatusBadge status={selectedApplication.status} />

                {selectedApplication.status === "pending" && (
                  <button
                    type="button"
                    disabled={approvingId !== null}
                    onClick={() => void approveApplication(selectedApplication)}
                    className="bg-black px-5 py-3 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                  >
                    Approve Application
                  </button>
                )}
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

function StatusBadge({ status }: { status: ApplicationStatus }) {
  const styles = {
    pending: "border-amber-200 bg-amber-50 text-amber-700",
    approved: "border-gray-200 bg-gray-100 text-gray-700",
    rejected: "border-red-200 bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex border px-2.5 py-1 text-xs font-medium capitalize ${styles[status]}`}
    >
      {status}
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
      <p className="mt-2 text-sm font-medium">{value}</p>
    </div>
  );
}
