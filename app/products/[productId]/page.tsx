import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCart from "../../component/AddToCart";
import {
  ArrowLeft,
  MapPin,
  Package,
  Store,
  ShoppingBag,
  ShieldCheck,
} from "lucide-react";

type Business = {
  id: string;
  name: string;
  city: string | null;
  address: string | null;
};

type Inventory = {
  stock: number;
};

type Product = {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  businesses: Business | Business[] | null;
  inventory: Inventory | Inventory[] | null;
};

type ProductResponse = {
  success: boolean;
  product: Product;
};

const API_URL = process.env.BACKEND_URL || "http://localhost:5000";

function getBusiness(business: Product["businesses"]): Business | null {
  if (Array.isArray(business)) {
    return business[0] ?? null;
  }

  return business;
}

function getStock(inventory: Product["inventory"]): number {
  if (Array.isArray(inventory)) {
    return inventory[0]?.stock ?? 0;
  }

  return inventory?.stock ?? 0;
}

function isSafeImageUrl(url: string | null): boolean {
  if (!url) return false;

  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(price);
}

async function getProduct(productId: string): Promise<Product | null> {
  try {
    const response = await fetch(
      `${API_URL}/api/products/${encodeURIComponent(productId)}`,
      {
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      },
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Product API returned ${response.status}`);
    }

    const data: ProductResponse = await response.json();

    if (!data.success || !data.product) {
      return null;
    }

    return data.product;
  } catch (error) {
    console.error("Unable to load product:", error);
    throw error;
  }
}

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;

  const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!UUID_REGEX.test(productId)) {
    notFound();
  }

  const product = await getProduct(productId);

  if (!product) {
    notFound();
  }

  const business = getBusiness(product.businesses);
  const stock = getStock(product.inventory);
  const hasImage = isSafeImageUrl(product.image_url);

  return (
    <main className="min-h-screen bg-white text-[#171717]">
      <div className="container-main py-8 sm:py-12">
        {/* Back navigation */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-[#777777] transition hover:text-black"
        >
          <ArrowLeft size={16} />
          Back to marketplace
        </Link>

        {/* Product details */}
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Product image */}
          <div className="relative aspect-square overflow-hidden bg-[#F3F3F3]">
            {hasImage ? (
              <div
                role="img"
                aria-label={product.name}
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundImage: `url("${product.image_url}")`,
                }}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-[#999999]">
                <Package size={64} strokeWidth={1} />
                <span className="text-xs font-semibold tracking-[0.2em]">
                  PRODUCT IMAGE
                </span>
              </div>
            )}

            <span className="absolute left-4 top-4 bg-white px-4 py-2 text-[10px] font-bold tracking-[0.15em]">
              LOCAL PRODUCT
            </span>
          </div>

          {/* Product information */}
          <div className="flex flex-col justify-center">
            <p className="text-[10px] font-bold tracking-[0.22em] text-[#858585]">
              PRODUCT DETAILS
            </p>

            <h1 className="mt-4 text-3xl font-bold tracking-[-0.06em] sm:text-5xl">
              {product.name}
            </h1>

            <p className="mt-5 text-2xl font-bold">
              {formatPrice(product.price)}
            </p>

            <div className="mt-6 border-y border-[#EAEAEA] py-6">
              <h2 className="text-sm font-semibold">Product description</h2>

              <p className="mt-3 text-sm leading-7 text-[#777777]">
                {product.description || "No product description is available."}
              </p>
            </div>

            {/* Stock information */}
            <div className="mt-6 flex items-center gap-3">
              <span
                className={`h-2 w-2 rounded-full ${
                  stock > 0 ? "bg-black" : "bg-[#999999]"
                }`}
              />

              <span className="text-sm font-medium">
                {stock > 0
                  ? `${stock} units available`
                  : "Currently out of stock"}
              </span>
            </div>

            {/* Seller information */}
            <div className="mt-7 border border-[#EAEAEA] p-5">
              <p className="text-[10px] font-bold tracking-[0.18em] text-[#858585]">
                SOLD BY
              </p>

              <div className="mt-4 flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#F2F2F2]">
                  <Store size={18} />
                </div>

                <div>
                  <h3 className="text-sm font-semibold">
                    {business?.name || "Local business"}
                  </h3>

                  <p className="mt-1 text-xs text-[#777777]">
                    {business?.address ||
                      business?.city ||
                      "Location unavailable"}
                  </p>

                  {business?.city && (
                    <p className="mt-2 flex items-center gap-1 text-xs text-[#777777]">
                      <MapPin size={13} />
                      {business.city}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Add to cart will be connected in the next step */}
            <AddToCart
              product={{
                id: product.id,
                business_id: product.business_id,
                name: product.name,
                price: product.price,
                image_url: product.image_url,
                stock,
                business_name: business?.name || "Local business",
                business_city: business?.city ?? null,
              }}
            />

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-[#777777]">
              <ShieldCheck size={15} />
              Local business marketplace
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
