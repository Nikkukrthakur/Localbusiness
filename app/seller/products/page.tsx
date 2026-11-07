"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Package,
  Pencil,
  Trash2,
  RefreshCw,
  Loader2,
  X,
  AlertCircle,
  Image as ImageIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Inventory = {
  stock: number;
  updated_at?: string;
};

type Product = {
  id: string;
  business_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  created_at: string;
  inventory: Inventory | Inventory[] | null;
};

type ProductForm = {
  name: string;
  description: string;
  price: string;
  imageUrl: string;
  stock: string;
};

const emptyForm: ProductForm = {
  name: "",
  description: "",
  price: "",
  imageUrl: "",
  stock: "0",
};

function getStock(inventory: Product["inventory"]): number {
  if (Array.isArray(inventory)) {
    return Number(inventory[0]?.stock ?? 0);
  }

  return Number(inventory?.stock ?? 0);
}

export default function SellerProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);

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

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = await getAccessToken();

      if (!token) return;

      const response = await fetch(`${API_URL}/api/products/me`, {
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
        throw new Error(result.message || "Unable to load products.");
      }

      setProducts(Array.isArray(result.products) ? result.products : []);
    } catch (err) {
      console.error("Seller products error:", err);

      setError(err instanceof Error ? err.message : "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const openAddModal = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);

    setForm({
      name: product.name,
      description: product.description ?? "",
      price: String(product.price),
      imageUrl: product.image_url ?? "",
      stock: String(getStock(product.inventory)),
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingProduct(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const name = form.name.trim();
    const price = Number(form.price);
    const stock = Number(form.stock);

    if (!name || name.length > 150) {
      setError("Product name must be between 1 and 150 characters.");
      return;
    }

    if (
      form.price.trim() === "" ||
      !Number.isFinite(price) ||
      price < 0 ||
      price > 99999999.99
    ) {
      setError("Enter a valid product price.");
      return;
    }

    if (
      !editingProduct &&
      (!Number.isSafeInteger(stock) || stock < 0 || stock > 1000000)
    ) {
      setError("Stock must be a whole number between 0 and 1000000.");
      return;
    }

    if (form.description.length > 5000) {
      setError("Description must be at most 5000 characters.");
      return;
    }

    if (form.imageUrl.trim()) {
      try {
        const imageUrl = new URL(form.imageUrl.trim());

        if (
          imageUrl.protocol !== "https:" ||
          !imageUrl.hostname ||
          imageUrl.username ||
          imageUrl.password
        ) {
          setError("Image URL must use HTTPS and cannot contain credentials.");
          return;
        }
      } catch {
        setError("Enter a valid HTTPS image URL.");
        return;
      }
    }

    setSaving(true);

    try {
      const token = await getAccessToken();

      if (!token) return;

      const payload = {
        name,
        description: form.description.trim() || null,
        price,
        imageUrl: form.imageUrl.trim() || null,
        ...(!editingProduct ? { stock } : {}),
      };

      const url = editingProduct
        ? `${API_URL}/api/products/${editingProduct.id}`
        : `${API_URL}/api/products`;

      const response = await fetch(url, {
        method: editingProduct ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Unable to save product.");
      }

      setSuccess(
        editingProduct
          ? "Product updated successfully."
          : "Product created successfully.",
      );

      setModalOpen(false);
      setEditingProduct(null);
      setForm(emptyForm);

      await fetchProducts();
    } catch (err) {
      console.error("Save product error:", err);

      setError(err instanceof Error ? err.message : "Unable to save product.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: Product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setDeletingId(product.id);
    setError("");
    setSuccess("");

    try {
      const token = await getAccessToken();

      if (!token) return;

      const response = await fetch(`${API_URL}/api/products/${product.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Unable to delete product.");
      }

      setProducts((current) =>
        current.filter((item) => item.id !== product.id),
      );

      setSuccess("Product deleted successfully.");
    } catch (err) {
      console.error("Delete product error:", err);

      setError(
        err instanceof Error ? err.message : "Unable to delete product.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-7xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Seller workspace
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Product Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage your store products, pricing and product information.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={fetchProducts}
            disabled={loading}
            className="flex items-center gap-2 border border-gray-200 bg-white px-4 py-3 text-sm font-medium hover:border-black disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center gap-2 bg-black px-4 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
          >
            <Plus size={17} />
            Add Product
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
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

      {/* Summary and search */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="border border-gray-200 bg-white px-5 py-4">
          <p className="text-sm text-gray-500">Total products</p>
          <p className="mt-1 text-2xl font-bold">
            {loading ? "—" : products.length}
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

      {/* Product list */}
      <div className="mt-6 overflow-hidden border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold">Your Products</h2>
          <p className="mt-1 text-xs text-gray-500">
            Products registered under your business.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
            <Loader2 size={20} className="animate-spin" />
            Loading products...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center bg-gray-100">
              <Package size={25} className="text-gray-500" />
            </div>

            <h3 className="mt-4 font-semibold">
              {search ? "No matching products" : "No products yet"}
            </h3>

            <p className="mt-2 max-w-sm text-sm text-gray-500">
              {search
                ? "Try another product name."
                : "Add your first product to start managing your store inventory."}
            </p>

            {!search && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-5 bg-black px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
              >
                Add your first product
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Product</th>
                  <th className="px-5 py-4 font-medium">Price</th>
                  <th className="px-5 py-4 font-medium">Stock</th>
                  <th className="px-5 py-4 font-medium">Created</th>
                  <th className="px-5 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredProducts.map((product) => {
                  const stock = getStock(product.inventory);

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
                              <ImageIcon size={20} className="text-gray-400" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-xs truncate text-sm font-semibold text-gray-900">
                              {product.name}
                            </p>

                            <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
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
                        <span
                          className={`text-sm font-medium ${
                            stock === 0
                              ? "text-red-600"
                              : stock <= 5
                                ? "text-amber-600"
                                : "text-gray-800"
                          }`}
                        >
                          {stock}
                        </span>
                        <p className="mt-1 text-xs text-gray-400">
                          {stock === 0
                            ? "Out of stock"
                            : stock <= 5
                              ? "Low stock"
                              : "In stock"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-500">
                        {new Date(product.created_at).toLocaleDateString(
                          "en-IN",
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            title="Edit product"
                            aria-label={`Edit ${product.name}`}
                            className="border border-gray-200 p-2 hover:border-black"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            disabled={deletingId === product.id}
                            title="Delete product"
                            aria-label={`Delete ${product.name}`}
                            className="border border-gray-200 p-2 text-red-600 hover:border-red-500 disabled:opacity-50"
                          >
                            {deletingId === product.id ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            className="my-8 w-full max-w-xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
              <div>
                <h2 id="product-modal-title" className="text-xl font-bold">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {editingProduct
                    ? "Update your product information."
                    : "Enter the details of your new product."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
                className="p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {error && (
                <div
                  role="alert"
                  className="border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Product Name *
                </label>

                <input
                  required
                  maxLength={150}
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="e.g. Fresh Milk"
                  className="w-full border border-gray-200 px-4 py-3 text-sm outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Description
                </label>

                <textarea
                  rows={3}
                  maxLength={5000}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Describe your product..."
                  className="w-full resize-y border border-gray-200 px-4 py-3 text-sm outline-none focus:border-black"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Price (₹) *
                  </label>

                  <input
                    required
                    type="number"
                    min="0"
                    max="99999999.99"
                    step="0.01"
                    value={form.price}
                    onChange={(event) =>
                      setForm({ ...form, price: event.target.value })
                    }
                    placeholder="0.00"
                    className="w-full border border-gray-200 px-4 py-3 text-sm outline-none focus:border-black"
                  />
                </div>

                {!editingProduct && (
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Initial Stock *
                    </label>

                    <input
                      required
                      type="number"
                      min="0"
                      max="1000000"
                      step="1"
                      value={form.stock}
                      onChange={(event) =>
                        setForm({ ...form, stock: event.target.value })
                      }
                      className="w-full border border-gray-200 px-4 py-3 text-sm outline-none focus:border-black"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Product Image URL
                </label>

                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(event) =>
                    setForm({ ...form, imageUrl: event.target.value })
                  }
                  placeholder="https://example.com/product.jpg"
                  className="w-full border border-gray-200 px-4 py-3 text-sm outline-none focus:border-black"
                />

                <p className="mt-2 text-xs text-gray-400">
                  Use a publicly accessible HTTPS image URL.
                </p>
              </div>

              {editingProduct && (
                <p className="border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
                  Stock is managed separately in the Inventory section.
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-gray-200 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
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

                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save Changes"
                      : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
