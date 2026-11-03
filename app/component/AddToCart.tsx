"use client";

import { useState } from "react";
import { Minus, Plus, ShoppingBag, CheckCircle } from "lucide-react";
import { useCart } from "../context/CartContext";

type AddToCartProps = {
  product: {
    id: string;
    business_id: string;
    name: string;
    price: number;
    image_url: string | null;
    stock: number;
    business_name: string;
    business_city: string | null;
  };
};

export default function AddToCart({ product }: AddToCartProps) {
  const { items, addItem } = useCart();

  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");

  const existingItem = items.find((item) => item.id === product.id);
  const currentQuantity = existingItem?.quantity ?? 0;

  const remainingStock = Math.max(0, product.stock - currentQuantity);

  // Automatically adjust the displayed quantity when stock changes.
  const selectedQuantity =
    remainingStock > 0 ? Math.min(quantity, remainingStock) : 0;

  const isOutOfStock = product.stock <= 0;
  const isCartLimitReached = !isOutOfStock && remainingStock <= 0;

  function handleAddToCart() {
    if (isOutOfStock) {
      setMessage("This product is currently out of stock.");
      return;
    }

    if (selectedQuantity <= 0 || selectedQuantity > remainingStock) {
      setMessage("No more units are available to add.");
      return;
    }

    addItem(product, selectedQuantity);
    setMessage(`${product.name} added to your cart.`);
  }

  return (
    <div className="mt-7">
      {/* Quantity selector */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">Quantity</span>

        <div className="flex items-center border border-[#EAEAEA]">
          <button
            type="button"
            onClick={() => {
              setQuantity(Math.max(1, selectedQuantity - 1));
              setMessage("");
            }}
            disabled={selectedQuantity <= 1}
            aria-label="Decrease quantity"
            className="flex h-11 w-11 items-center justify-center transition hover:bg-[#F3F3F3] disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Minus size={15} />
          </button>

          <span
            className="min-w-10 text-center text-sm font-semibold"
            aria-live="polite"
          >
            {selectedQuantity}
          </span>

          <button
            type="button"
            onClick={() => {
              setQuantity(Math.min(selectedQuantity + 1, remainingStock));
              setMessage("");
            }}
            disabled={selectedQuantity >= remainingStock}
            aria-label="Increase quantity"
            className="flex h-11 w-11 items-center justify-center transition hover:bg-[#F3F3F3] disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Plus size={15} />
          </button>
        </div>
      </div>

      {/* Add to cart */}
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={isOutOfStock || isCartLimitReached}
        className="mt-5 flex w-full items-center justify-center gap-3 bg-black px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#333333] disabled:cursor-not-allowed disabled:bg-[#999999]"
      >
        <ShoppingBag size={17} />

        {isOutOfStock
          ? "Out of stock"
          : isCartLimitReached
            ? "Stock limit reached"
            : "Add to cart"}
      </button>

      {/* Feedback */}
      {message && (
        <p
          role="status"
          className="mt-3 flex items-center gap-2 text-sm text-[#555555]"
        >
          <CheckCircle size={15} />
          {message}
        </p>
      )}

      {/* Cart quantity information */}
      {currentQuantity > 0 && (
        <p className="mt-2 text-xs text-[#777777]">
          Already in your cart: {currentQuantity}
        </p>
      )}

      {/* Remaining stock */}
      {!isOutOfStock && (
        <p className="mt-2 text-xs text-[#777777]">
          {remainingStock > 0
            ? `${remainingStock} more units available`
            : "You have added all available units to your cart."}
        </p>
      )}
    </div>
  );
}
