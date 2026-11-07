"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  MapPin,
  Save,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";

// Load Leaflet map only in the browser (disable server-side rendering).
const MapPicker = dynamic(() => import("./MapPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[360px] items-center justify-center border border-gray-200 bg-gray-50 text-sm text-gray-500">
      <Loader2 size={18} className="mr-2 animate-spin" />
      Loading location map...
    </div>
  ),
});

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Business = {
  id: string;
  name: string;
  description: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  image_url: string | null;
};

type BusinessForm = {
  name: string;
  description: string;
  phone: string;
  address: string;
  city: string;
  latitude: string;
  longitude: string;
  imageUrl: string;
};

const emptyForm: BusinessForm = {
  name: "",
  description: "",
  phone: "",
  address: "",
  city: "",
  latitude: "",
  longitude: "",
  imageUrl: "",
};

export default function SellerSettingsPage() {
  const router = useRouter();

  const [form, setForm] = useState<BusinessForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Get the authenticated Supabase access token.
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

  // Fetch the seller's existing business information.
  const fetchBusiness = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const token = await getAccessToken();

      if (!token) return;

      const response = await fetch(`${API_URL}/api/business/me`, {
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

      if (!response.ok || result.success !== true || !result.business) {
        throw new Error(
          result.message || "Unable to load business information.",
        );
      }

      const business: Business = result.business;

      setForm({
        name: business.name ?? "",
        description: business.description ?? "",
        phone: business.phone ?? "",
        address: business.address ?? "",
        city: business.city ?? "",
        latitude:
          business.latitude !== null && business.latitude !== undefined
            ? String(business.latitude)
            : "",
        longitude:
          business.longitude !== null && business.longitude !== undefined
            ? String(business.longitude)
            : "",
        imageUrl: business.image_url ?? "",
      });
    } catch (err) {
      console.error("Fetch business profile error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your business.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void fetchBusiness();
  }, [fetchBusiness]);

  // Handle normal form field changes.
  const handleChange = (field: keyof BusinessForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
    setSuccess("");
  };

  // Receive the selected coordinates from the map.
  const handleLocationSelect = (latitude: number, longitude: number) => {
    setForm((previous) => ({
      ...previous,
      latitude: String(latitude),
      longitude: String(longitude),
    }));

    setError("");
    setSuccess("");
  };

  // Validate and save the business profile.
  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const name = form.name.trim();

    if (!name) {
      setError("Business name is required.");
      return;
    }

    // A valid map location is mandatory for every seller business.
    const latitudeProvided = form.latitude.trim() !== "";
    const longitudeProvided = form.longitude.trim() !== "";

    if (!latitudeProvided || !longitudeProvided) {
      setError("Please select your business location on the map.");
      return;
    }

    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);

    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      setError("Latitude must be between -90 and 90.");
      return;
    }

    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      setError("Longitude must be between -180 and 180.");
      return;
    }

    // Validate the business image URL.
    const imageUrl = form.imageUrl.trim();

    if (imageUrl) {
      try {
        const parsedUrl = new URL(imageUrl);

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          setError("Business image URL must use HTTP or HTTPS.");
          return;
        }
      } catch {
        setError("Please enter a valid business image URL.");
        return;
      }
    }

    setSaving(true);

    try {
      const token = await getAccessToken();

      if (!token) return;

      const response = await fetch(`${API_URL}/api/business/me`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          description: form.description.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          latitude,
          longitude,
          imageUrl: imageUrl || null,
        }),
      });

      if (response.status === 401) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success !== true || !result.business) {
        throw new Error(
          result.message || "Unable to update business information.",
        );
      }

      const business: Business = result.business;

      // Update the form using the values returned by the backend.
      setForm({
        name: business.name ?? "",
        description: business.description ?? "",
        phone: business.phone ?? "",
        address: business.address ?? "",
        city: business.city ?? "",
        latitude:
          business.latitude !== null && business.latitude !== undefined
            ? String(business.latitude)
            : "",
        longitude:
          business.longitude !== null && business.longitude !== undefined
            ? String(business.longitude)
            : "",
        imageUrl: business.image_url ?? "",
      });

      setSuccess("Your business profile has been updated successfully.");
    } catch (err) {
      console.error("Update business profile error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving your changes.",
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "mt-2 w-full border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-black disabled:bg-gray-50";

  const labelClass = "text-sm font-medium text-gray-700";

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <Loader2 size={20} className="animate-spin" />
          Loading business profile...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl pb-10">
      {/* Back to dashboard */}
      <button
        type="button"
        onClick={() => router.push("/seller")}
        className="mb-8 flex items-center gap-2 text-sm text-gray-500 transition hover:text-black"
      >
        <ArrowLeft size={16} />
        Back to dashboard
      </button>

      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
            Seller workspace
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Store Settings
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage your business profile and store information.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchBusiness}
          disabled={loading || saving}
          className="flex items-center gap-2 border border-gray-200 bg-white px-4 py-3 text-sm font-medium transition hover:border-black disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Success message */}
      {success && (
        <div
          role="status"
          className="mt-6 flex items-start gap-3 border border-gray-200 bg-white p-4 text-sm text-gray-700"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      <form onSubmit={handleSave} className="mt-8 space-y-6">
        {/* Business information */}
        <section className="border border-gray-200 bg-white">
          <div className="flex items-center gap-3 border-b border-gray-200 p-6">
            <Building2 size={20} />

            <div>
              <h2 className="font-semibold">Business Information</h2>
              <p className="mt-1 text-xs text-gray-500">
                Basic information about your store.
              </p>
            </div>
          </div>

          <div className="grid gap-5 p-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelClass}>
                Business Name *
                <input
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  className={inputClass}
                  placeholder="Enter your business name"
                />
              </label>
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>
                Business Description
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={form.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  className={inputClass}
                  placeholder="Describe your business and products..."
                />
              </label>
            </div>

            <div>
              <label className={labelClass}>
                Phone Number
                <input
                  type="tel"
                  maxLength={20}
                  value={form.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  className={inputClass}
                  placeholder="Enter contact number"
                />
              </label>
            </div>

            <div>
              <label className={labelClass}>
                City
                <input
                  maxLength={100}
                  value={form.city}
                  onChange={(e) => handleChange("city", e.target.value)}
                  className={inputClass}
                  placeholder="Enter city"
                />
              </label>
            </div>
          </div>
        </section>

        {/* Store location */}
        <section className="border border-gray-200 bg-white">
          <div className="flex items-center gap-3 border-b border-gray-200 p-6">
            <MapPin size={20} />

            <div>
              <h2 className="font-semibold">Store Location</h2>
              <p className="mt-1 text-xs text-gray-500">
                Your business address and exact map location.
              </p>
            </div>
          </div>

          <div className="grid gap-5 p-6 sm:grid-cols-2">
            {/* Business address */}
            <div className="sm:col-span-2">
              <label className={labelClass}>
                Business Address
                <textarea
                  rows={3}
                  maxLength={500}
                  value={form.address}
                  onChange={(e) => handleChange("address", e.target.value)}
                  className={inputClass}
                  placeholder="Enter complete business address"
                />
              </label>
            </div>

            {/* Interactive map picker */}
            <div className="sm:col-span-2 space-y-3">
              <div>
                <h3 className={labelClass}>Select Store Location *</h3>

                <p className="mt-1 text-xs text-gray-500">
                  Click on the map or drag the marker to select your exact
                  business location. This location is required for nearby store
                  and product discovery.
                </p>
              </div>

              <MapPicker
                latitude={
                  form.latitude.trim() !== "" ? Number(form.latitude) : null
                }
                longitude={
                  form.longitude.trim() !== "" ? Number(form.longitude) : null
                }
                onLocationSelect={handleLocationSelect}
              />
            </div>

            {/* Selected coordinates */}
            <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Selected Latitude
                  <input
                    type="text"
                    readOnly
                    value={form.latitude}
                    placeholder="Select a location on the map"
                    className={`${inputClass} cursor-not-allowed bg-gray-50`}
                  />
                </label>
              </div>

              <div>
                <label className={labelClass}>
                  Selected Longitude
                  <input
                    type="text"
                    readOnly
                    value={form.longitude}
                    placeholder="Select a location on the map"
                    className={`${inputClass} cursor-not-allowed bg-gray-50`}
                  />
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* Store image */}
        <section className="border border-gray-200 bg-white">
          <div className="flex items-center gap-3 border-b border-gray-200 p-6">
            <ImageIcon size={20} />

            <div>
              <h2 className="font-semibold">Store Image</h2>
              <p className="mt-1 text-xs text-gray-500">
                Add a publicly accessible image URL for your business.
              </p>
            </div>
          </div>

          <div className="p-6">
            <label className={labelClass}>
              Business Image URL
              <input
                type="url"
                maxLength={2048}
                value={form.imageUrl}
                onChange={(e) => handleChange("imageUrl", e.target.value)}
                className={inputClass}
                placeholder="https://example.com/store-image.jpg"
              />
            </label>

            {form.imageUrl && (
              <div className="mt-4">
                <p className="mb-2 text-xs text-gray-500">Image preview</p>

                <img
                  src={form.imageUrl}
                  alt="Business preview"
                  className="h-32 w-48 border border-gray-200 object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            )}
          </div>
        </section>

        {/* Save changes */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-black px-6 py-3 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}

            {saving ? "Saving changes..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
