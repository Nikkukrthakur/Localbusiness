import Link from "next/link";
import { ArrowRight, MapPin, Package, ShoppingBag } from "lucide-react";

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
  created_at: string;
  businesses: Business | null;
  inventory: Inventory | Inventory[] | null;
};

type ProductsResponse = {
  success: boolean;
  count: number;
  products: Product[];
};

const API_URL = process.env.BACKEND_URL || "http://localhost:5000";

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

async function getFeaturedProducts(): Promise<Product[]> {
  try {
    const response = await fetch(`${API_URL}/api/products`, {
      //   next: { revalidate: 30 },
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Products API returned ${response.status}`);
    }

    const data: ProductsResponse = await response.json();

    if (!data.success || !Array.isArray(data.products)) {
      return [];
    }

    // Temporary protection against known development/test records.
    const productionCandidates = data.products.filter((product) => {
      const searchableText =
        `${product.name} ${product.description ?? ""}`.toLowerCase();

      const isTestRecord =
        /\b(test|testing|concurrency|validation|boundary)\b/i.test(
          searchableText,
        );

      return (
        !isTestRecord &&
        Number.isFinite(product.price) &&
        product.price >= 0 &&
        getStock(product.inventory) > 0 &&
        Boolean(product.businesses?.name)
      );
    });

    // Avoid showing the same product from the same business more than once.
    const uniqueProducts = new Map<string, Product>();

    for (const product of productionCandidates) {
      const key = `${product.business_id}:${product.name.trim().toLowerCase()}`;

      const existing = uniqueProducts.get(key);

      if (
        !existing ||
        new Date(product.created_at).getTime() >
          new Date(existing.created_at).getTime()
      ) {
        uniqueProducts.set(key, product);
      }
    }

    return Array.from(uniqueProducts.values()).slice(0, 4);
  } catch (error) {
    console.error("Featured products could not be loaded:", error);
    return [];
  }
}

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);

export default async function FeaturedProducts() {
  const products = await getFeaturedProducts();

  return (
    <section className="border-t border-[#EAEAEA] bg-white py-20 sm:py-24">
      <div className="container-main">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold tracking-[0.22em] text-[#858585]">
              SELECTED FROM LOCAL STORES
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-[-0.06em] sm:text-5xl">
              Featured products.
            </h2>

            <p className="mt-3 max-w-[470px] text-sm leading-7 text-[#777777]">
              Explore products listed by businesses in your local marketplace.
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#111111] transition hover:text-[#777777]"
          >
            View all products
            <ArrowRight size={16} />
          </Link>
        </div>

        {products.length > 0 ? (
          <div className="mt-11 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => {
              const stock = getStock(product.inventory);
              const hasImage = isSafeImageUrl(product.image_url);

              return (
                <article key={product.id} className="group min-w-0">
                  <Link
                    href={`/products/${product.id}`}
                    aria-label={`Explore ${product.name}`}
                  >
                    <div className="relative aspect-[4/4.5] overflow-hidden bg-[#F2F2F2]">
                      {hasImage ? (
                        <div
                          role="img"
                          aria-label={product.name}
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                          style={{
                            backgroundImage: `url("${product.image_url}")`,
                          }}
                        />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#999999]">
                          <Package size={38} strokeWidth={1.2} />
                          <span className="text-[10px] font-semibold tracking-[0.16em]">
                            PRODUCT IMAGE
                          </span>
                        </div>
                      )}

                      <span className="absolute left-3 top-3 bg-white px-3 py-2 text-[10px] font-semibold tracking-wide text-[#333333]">
                        {stock > 0 ? "AVAILABLE" : "OUT OF STOCK"}
                      </span>

                      <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center bg-white text-black transition group-hover:bg-black group-hover:text-white">
                        <ArrowRight size={17} />
                      </span>
                    </div>

                    <div className="pt-4">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="line-clamp-1 text-base font-semibold text-[#171717]">
                          {product.name}
                        </h3>

                        <p className="shrink-0 text-sm font-bold text-[#171717]">
                          {formatPrice(product.price)}
                        </p>
                      </div>

                      {product.description && (
                        <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-[#858585]">
                          {product.description}
                        </p>
                      )}

                      <div className="mt-4 flex items-center justify-between border-t border-[#EAEAEA] pt-3">
                        <span className="flex min-w-0 items-center gap-1.5 text-xs text-[#777777]">
                          <ShoppingBag size={14} />
                          <span className="truncate">
                            {product.businesses?.name}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-1 text-[11px] text-[#777777]">
                          <MapPin size={13} />
                          {product.businesses?.city || "Local store"}
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-11 border border-[#EAEAEA] bg-[#FAFAFA] px-6 py-14 text-center">
            <Package
              size={30}
              strokeWidth={1.3}
              className="mx-auto text-[#999999]"
            />
            <h3 className="mt-4 text-lg font-semibold">
              Products are being updated.
            </h3>
            <p className="mt-2 text-sm text-[#777777]">
              Please check back soon to explore products from local businesses.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
