"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Package,
  Boxes,
  AlertTriangle,
  CircleX,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  Store,
  User,
  Mail,
  CalendarDays,
  Eye,
  IndianRupee,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type StockFilter = "all" | "in-stock" | "low-stock" | "out-of-stock";

type ProductOwner = {
  id: string;
  name: string;
  email: string;
};

type ProductBusiness = {
  id: string;
  name: string;
  city: string | null;
  owner: ProductOwner | ProductOwner[] | null;
};

type ProductInventory = {
  id: string;
  stock: number;
  updated_at: string | null;
};

type AdminProduct = {
  id: string;
  business_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  created_at: string | null;
  business: ProductBusiness | ProductBusiness[] | null;
  inventory: ProductInventory | ProductInventory[] | null;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type ProductStats = {
  totalProducts: number;
  inStock: number;
  lowStock: number;
  outOfStock: number;
};

function getBusiness(
  business: AdminProduct["business"],
): ProductBusiness | null {
  return Array.isArray(business) ? (business[0] ?? null) : business;
}

function getInventory(
  inventory: AdminProduct["inventory"],
): ProductInventory | null {
  return Array.isArray(inventory) ? (inventory[0] ?? null) : inventory;
}

function getOwner(
  owner: ProductBusiness["owner"] | null | undefined,
): ProductOwner | null {
  if (!owner) return null;

  return Array.isArray(owner) ? (owner[0] ?? null) : owner;
}

function getStockStatus(stock: number | null) {
  if (stock === null) return "Unavailable";
  if (stock === 0) return "Out of Stock";
  if (stock <= 5) return "Low Stock";
  return "In Stock";
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(price);
}

export default function AdminProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");

  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [stats, setStats] = useState<ProductStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(0);

  const [selectedProduct, setSelectedProduct] = useState<AdminProduct | null>(
    null,
  );

  const fetchProducts = useCallback(async () => {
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
        stock: stockFilter,
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const response = await fetch(
        `${API_URL}/api/admin/products?${params.toString()}`,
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
        setError("You do not have permission to view products.");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Unable to load products.");
      }

      if (
        !result.stats ||
        typeof result.stats.totalProducts !== "number" ||
        typeof result.stats.inStock !== "number" ||
        typeof result.stats.lowStock !== "number" ||
        typeof result.stats.outOfStock !== "number"
      ) {
        throw new Error("Invalid product statistics received from server.");
      }

      setProducts(Array.isArray(result.products) ? result.products : []);

      setPagination(result.pagination);
      setStats(result.stats);
    } catch (err) {
      console.error("Admin products error:", err);

      setError(err instanceof Error ? err.message : "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }, [page, stockFilter, search, router]);

  // Debounced search and data fetching.
  useEffect(() => {
    const timeout = setTimeout(() => {
      void fetchProducts();
    }, 350);

    return () => clearTimeout(timeout);
  }, [fetchProducts, refreshing]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStockFilter = (value: StockFilter) => {
    setStockFilter(value);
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
            Product Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Monitor marketplace products, sellers and inventory.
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

      {/* Global Statistics */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Products"
          value={stats?.totalProducts ?? "—"}
          icon={<Package size={20} />}
        />

        <SummaryCard
          label="In Stock"
          value={stats?.inStock ?? "—"}
          icon={<Boxes size={20} />}
        />

        <SummaryCard
          label="Low Stock"
          value={stats?.lowStock ?? "—"}
          icon={<AlertTriangle size={20} />}
        />

        <SummaryCard
          label="Out of Stock"
          value={stats?.outOfStock ?? "—"}
          icon={<CircleX size={20} />}
        />
      </div>

      {/* Products Table */}
      <section className="mt-8 overflow-hidden border border-gray-200 bg-white">
        {/* Search */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 px-5 py-5">
          <div>
            <h2 className="font-semibold">Marketplace Products</h2>

            <p className="mt-1 text-sm text-gray-500">
              View product information, seller details and stock levels.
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
              placeholder="Search product name..."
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

        {/* Stock Filters */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 px-5 py-4">
          {(
            [
              ["all", "All Products"],
              ["in-stock", "In Stock"],
              ["low-stock", "Low Stock"],
              ["out-of-stock", "Out of Stock"],
            ] as [StockFilter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => handleStockFilter(value)}
              className={`border px-4 py-2 text-sm font-medium transition ${
                stockFilter === value
                  ? "border-black bg-black text-white"
                  : "border-gray-200 text-gray-600 hover:border-black"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Table States */}
        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
            <Loader2 size={20} className="animate-spin" />
            Loading products...
          </div>
        ) : error ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Product records could not be displayed.
          </div>
        ) : products.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Package size={32} className="mx-auto text-gray-400" />

            <h3 className="mt-4 font-semibold">No products found</h3>

            <p className="mt-2 text-sm text-gray-500">
              Try another search or stock filter.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">Product</th>

                    <th className="px-5 py-4 font-medium">Business / Seller</th>

                    <th className="px-5 py-4 font-medium">Price</th>

                    <th className="px-5 py-4 font-medium">Stock</th>

                    <th className="px-5 py-4 font-medium">Status</th>

                    <th className="px-5 py-4 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {products.map((product) => {
                    const business = getBusiness(product.business);
                    const owner = getOwner(business?.owner);
                    const inventory = getInventory(product.inventory);
                    const stock = inventory?.stock ?? null;

                    return (
                      <tr key={product.id} className="hover:bg-gray-50">
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold">
                            {product.name}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {product.id.slice(0, 12)}...
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-medium">
                            {business?.name || "Business unavailable"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {owner?.name || "Owner unavailable"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm font-medium">
                          {formatPrice(Number(product.price))}
                        </td>

                        <td className="px-5 py-4 text-sm">
                          {stock === null ? "—" : stock}
                          {stock === null && (
                            <p className="mt-1 text-xs text-gray-500">
                              No inventory record
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <StockBadge stock={stock} />
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedProduct(product)}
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
                products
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

      {/* Product Details Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedProduct(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-details-title"
            className="my-8 w-full max-w-xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
              <div>
                <h2 id="product-details-title" className="text-xl font-bold">
                  Product Details
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Product, seller and inventory information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Close"
                className="p-2 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              {selectedProduct.image_url && (
                <div className="flex justify-center bg-gray-50 p-4">
                  <img
                    src={selectedProduct.image_url}
                    alt={selectedProduct.name}
                    className="max-h-48 max-w-full object-contain"
                    loading="lazy"
                  />
                </div>
              )}

              <div>
                <p className="text-xs text-gray-500">Product Name</p>

                <p className="mt-1 text-lg font-semibold">
                  {selectedProduct.name}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Description</p>

                <p className="mt-1 text-sm text-gray-700">
                  {selectedProduct.description || "No description provided."}
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <DetailItem
                  icon={<IndianRupee size={16} />}
                  label="Price"
                  value={formatPrice(Number(selectedProduct.price))}
                />

                <DetailItem
                  icon={<Package size={16} />}
                  label="Available Stock"
                  value={
                    getInventory(selectedProduct.inventory)?.stock.toString() ??
                    "No inventory record"
                  }
                />

                <DetailItem
                  icon={<Store size={16} />}
                  label="Business"
                  value={
                    getBusiness(selectedProduct.business)?.name ||
                    "Business unavailable"
                  }
                />

                <DetailItem
                  icon={<User size={16} />}
                  label="Seller"
                  value={
                    getOwner(getBusiness(selectedProduct.business)?.owner)
                      ?.name || "Owner unavailable"
                  }
                />

                <DetailItem
                  icon={<Mail size={16} />}
                  label="Seller Email"
                  value={
                    getOwner(getBusiness(selectedProduct.business)?.owner)
                      ?.email || "—"
                  }
                />

                <DetailItem
                  icon={<CalendarDays size={16} />}
                  label="Created On"
                  value={
                    selectedProduct.created_at
                      ? new Date(selectedProduct.created_at).toLocaleString(
                          "en-IN",
                        )
                      : "Not available"
                  }
                />
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">Inventory Status</h3>

                  <StockBadge
                    stock={
                      getInventory(selectedProduct.inventory)?.stock ?? null
                    }
                  />
                </div>

                <p className="mt-3 text-xs text-gray-500">
                  Inventory last updated:{" "}
                  {getInventory(selectedProduct.inventory)?.updated_at
                    ? new Date(
                        getInventory(selectedProduct.inventory)!.updated_at!,
                      ).toLocaleString("en-IN")
                    : "Not available"}
                </p>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <p className="break-all text-xs text-gray-500">
                  Product ID: {selectedProduct.id}
                </p>

                <p className="mt-2 break-all text-xs text-gray-500">
                  Business ID: {selectedProduct.business_id}
                </p>
              </div>

              <p className="text-xs text-gray-500">
                This is a read-only product view. Product and inventory
                modifications are not enabled in the admin panel.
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

function StockBadge({ stock }: { stock: number | null }) {
  const status = getStockStatus(stock);

  const styles = {
    "In Stock": "border-gray-300 bg-gray-100 text-gray-800",
    "Low Stock": "border-amber-200 bg-amber-50 text-amber-700",
    "Out of Stock": "border-red-200 bg-red-50 text-red-700",
    Unavailable: "border-gray-200 bg-white text-gray-500",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap border px-2.5 py-1 text-xs font-medium ${styles[status]}`}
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
    <div className="min-w-0">
      <div className="flex items-center gap-2 text-xs text-gray-500">
        {icon}
        {label}
      </div>

      <p className="mt-2 break-all text-sm font-medium">{value}</p>
    </div>
  );
}
