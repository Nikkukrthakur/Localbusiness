"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Boxes,
  Loader2,
  Package,
  Pencil,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type InventoryRecord = {
  id: string;
  stock: number;
  updated_at: string;
};

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  inventory: InventoryRecord | InventoryRecord[] | null;
};

function getInventory(inventory: Product["inventory"]): InventoryRecord | null {
  if (Array.isArray(inventory)) {
    return inventory[0] ?? null;
  }

  return inventory;
}

export default function SellerInventoryPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  type StockFilter = "all" | "in-stock" | "low-stock" | "out-of-stock";

  const [stockFilter, setStockFilter] = useState<StockFilter>("all");

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [stockInput, setStockInput] = useState("");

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

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = await getAccessToken();

      if (!token) return;

      const response = await fetch(`${API_URL}/api/inventory/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (response.status === 401) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Unable to load inventory.");
      }

      setProducts(Array.isArray(result.products) ? result.products : []);
    } catch (err) {
      console.error("Inventory loading error:", err);

      setError(
        err instanceof Error ? err.message : "Unable to load inventory.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void fetchInventory();
  }, [fetchInventory]);

  const openStockEditor = (product: Product) => {
    const inventory = getInventory(product.inventory);

    setSelectedProduct(product);
    setStockInput(String(inventory?.stock ?? 0));
    setError("");
    setSuccess("");
  };

  const closeStockEditor = () => {
    if (saving) return;

    setSelectedProduct(null);
    setStockInput("");
  };

  const updateStock = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedProduct) return;

    const stock = Number(stockInput);

    if (
      stockInput.trim() === "" ||
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      stock > 1_000_000
    ) {
      setError("Stock must be a whole number between 0 and 1000000.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const token = await getAccessToken();

      if (!token) return;

      const response = await fetch(
        `${API_URL}/api/inventory/${selectedProduct.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ stock }),
        },
      );

      if (response.status === 401) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Unable to update stock.");
      }

      setProducts((current) =>
        current.map((product) => {
          if (product.id !== selectedProduct.id) return product;

          const updatedInventory: InventoryRecord = result.inventory;

          return {
            ...product,
            inventory: Array.isArray(product.inventory)
              ? [updatedInventory]
              : updatedInventory,
          };
        }),
      );

      setSelectedProduct(null);
      setStockInput("");
      setSuccess(`Stock updated for ${selectedProduct.name}.`);
    } catch (err) {
      console.error("Stock update error:", err);

      setError(err instanceof Error ? err.message : "Unable to update stock.");
    } finally {
      setSaving(false);
    }
  };

  //   const filteredProducts = products.filter((product) =>
  //     product.name.toLowerCase().includes(search.trim().toLowerCase()),
  //   );

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const stock = getInventory(product.inventory)?.stock;

    const matchesStock =
      stockFilter === "all" ||
      (stockFilter === "in-stock" && stock !== undefined && stock > 5) ||
      (stockFilter === "low-stock" &&
        stock !== undefined &&
        stock > 0 &&
        stock <= 5) ||
      (stockFilter === "out-of-stock" && stock === 0);

    return matchesSearch && matchesStock;
  });

  const totalProducts = products.length;

  const lowStockProducts = products.filter((product) => {
    const stock = getInventory(product.inventory)?.stock;
    return stock !== undefined && stock > 0 && stock <= 5;
  }).length;

  const outOfStockProducts = products.filter(
    (product) => getInventory(product.inventory)?.stock === 0,
  ).length;

  const totalUnits = products.reduce(
    (total, product) => total + (getInventory(product.inventory)?.stock ?? 0),
    0,
  );

  return (
    <div className="mx-auto max-w-7xl">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Seller workspace
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Inventory Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Monitor stock levels and keep your products available.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchInventory}
          disabled={loading}
          className="flex items-center gap-2 border border-gray-200 bg-white px-4 py-3 text-sm font-medium hover:border-black disabled:opacity-50"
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
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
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

      {/* Inventory summary */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Products"
          value={loading ? "—" : totalProducts}
          description="Products in your store"
          icon={<Package size={20} />}
        />

        <SummaryCard
          label="Total Units"
          value={loading ? "—" : totalUnits}
          description="Available stock quantity"
          icon={<Boxes size={20} />}
        />

        <SummaryCard
          label="Low Stock"
          value={loading ? "—" : lowStockProducts}
          description="Products with 1–5 units"
          icon={<AlertCircle size={20} />}
        />

        <SummaryCard
          label="Out of Stock"
          value={loading ? "—" : outOfStockProducts}
          description="Products with zero units"
          icon={<Package size={20} />}
        />
      </div>

      {/* Product inventory */}
      <section className="mt-8 overflow-hidden border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 px-5 py-5">
          <div>
            <h2 className="font-semibold">Stock Overview</h2>
            <p className="mt-1 text-sm text-gray-500">
              View and update stock for your products.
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
              placeholder="Search products..."
              className="w-full border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-black"
            />
          </div>
        </div>

        {/* Stock filters */}
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 px-5 py-4">
          {[
            { label: "All Products", value: "all" },
            { label: "In Stock", value: "in-stock" },
            { label: "Low Stock", value: "low-stock" },
            { label: "Out of Stock", value: "out-of-stock" },
          ].map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStockFilter(filter.value as StockFilter)}
              className={`border px-4 py-2 text-sm font-medium transition-colors ${
                stockFilter === filter.value
                  ? "border-black bg-black text-white"
                  : "border-gray-200 bg-white text-gray-600 hover:border-black hover:text-black"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
            <Loader2 size={20} className="animate-spin" />
            Loading inventory...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Package size={30} className="mx-auto text-gray-400" />

            <h3 className="mt-4 font-semibold">
              {search || stockFilter !== "all"
                ? "No matching products"
                : "No inventory found"}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {search || stockFilter !== "all"
                ? "Try changing your search or stock filter."
                : "Add products to your store to manage their inventory."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Product</th>
                  <th className="px-5 py-4 font-medium">Price</th>
                  <th className="px-5 py-4 font-medium">Available Stock</th>
                  <th className="px-5 py-4 font-medium">Last Updated</th>
                  <th className="px-5 py-4 text-right font-medium">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredProducts.map((product) => {
                  const inventory = getInventory(product.inventory);
                  const stock = inventory?.stock ?? null;

                  return (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden bg-gray-100">
                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package size={20} className="text-gray-400" />
                            )}
                          </div>

                          <div>
                            <p className="text-sm font-semibold text-gray-900">
                              {product.name}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              {product.description || "No description"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold">
                        ₹
                        {Number(product.price).toLocaleString("en-IN", {
                          maximumFractionDigits: 2,
                        })}
                      </td>

                      <td className="px-5 py-4">
                        {stock === null ? (
                          <span className="inline-flex border border-gray-200 bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                            Inventory Missing
                          </span>
                        ) : (
                          <div className="space-y-2">
                            <p className="text-sm font-semibold text-gray-900">
                              {stock} units
                            </p>

                            <span
                              className={`inline-flex items-center border px-2.5 py-1 text-xs font-medium ${
                                stock === 0
                                  ? "border-red-200 bg-red-50 text-red-700"
                                  : stock <= 5
                                    ? "border-amber-200 bg-amber-50 text-amber-700"
                                    : "border-gray-200 bg-gray-100 text-gray-700"
                              }`}
                            >
                              {stock === 0
                                ? "Out of Stock"
                                : stock <= 5
                                  ? "Low Stock"
                                  : "In Stock"}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-500">
                        {inventory?.updated_at
                          ? new Date(inventory.updated_at).toLocaleDateString(
                              "en-IN",
                            )
                          : "Not available"}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openStockEditor(product)}
                          disabled={!inventory}
                          title="Update stock"
                          className="inline-flex items-center justify-center gap-2 whitespace-nowrap border border-gray-200 px-4 py-2.5 text-sm font-medium transition-colors hover:border-black hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Pencil size={15} />
                          Update Stock
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Stock editor */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeStockEditor();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-modal-title"
            className="my-8 w-full max-w-md bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
              <div>
                <h2 id="stock-modal-title" className="text-xl font-bold">
                  Update Stock
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {selectedProduct.name}
                </p>
              </div>

              <button
                type="button"
                onClick={closeStockEditor}
                disabled={saving}
                aria-label="Close"
                className="p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={updateStock} className="space-y-5 p-6">
              <div>
                <label
                  htmlFor="stock"
                  className="mb-2 block text-sm font-medium"
                >
                  New available stock
                </label>

                <input
                  id="stock"
                  type="number"
                  min="0"
                  max="1000000"
                  step="1"
                  required
                  autoFocus
                  value={stockInput}
                  onChange={(event) => setStockInput(event.target.value)}
                  className="w-full border border-gray-200 px-4 py-3 text-sm outline-none focus:border-black"
                />

                <p className="mt-2 text-xs text-gray-500">
                  Enter a whole number from 0 to 1000000.
                </p>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-200 pt-5">
                <button
                  type="button"
                  onClick={closeStockEditor}
                  disabled={saving}
                  className="border border-gray-200 px-5 py-3 text-sm font-medium hover:border-black disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 bg-black px-5 py-3 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {saving ? "Updating..." : "Save Stock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{label}</p>
        <div className="flex h-10 w-10 items-center justify-center bg-gray-100 text-gray-800">
          {icon}
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold tracking-tight">{value}</p>
      <p className="mt-2 text-xs text-gray-500">{description}</p>
    </div>
  );
}
