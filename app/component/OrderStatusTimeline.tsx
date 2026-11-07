"use client";

import {
  Check,
  Clock3,
  PackageCheck,
  CookingPot,
  ShoppingBag,
  XCircle,
} from "lucide-react";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";

interface OrderStatusTimelineProps {
  status: string;
}

const steps = [
  {
    key: "pending",
    label: "Order placed",
    description: "Your order has been received.",
    icon: ShoppingBag,
  },
  {
    key: "confirmed",
    label: "Confirmed",
    description: "The seller has accepted your order.",
    icon: Check,
  },
  {
    key: "preparing",
    label: "Preparing",
    description: "Your items are being prepared.",
    icon: CookingPot,
  },
  {
    key: "ready",
    label: "Ready",
    description: "Your order is ready.",
    icon: PackageCheck,
  },
  {
    key: "completed",
    label: "Completed",
    description: "Your order has been completed.",
    icon: Check,
  },
] as const;

const statusOrder = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
] as const;

export default function OrderStatusTimeline({
  status,
}: OrderStatusTimelineProps) {
  if (status === "cancelled") {
    return (
      <div className="flex items-start gap-3 border border-red-200 bg-red-50 p-4">
        <XCircle className="mt-0.5 shrink-0 text-red-600" size={20} />
        <div>
          <p className="text-sm font-semibold text-red-700">Order cancelled</p>
          <p className="mt-1 text-xs text-red-600">
            This order has been cancelled.
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = statusOrder.indexOf(
    status as (typeof statusOrder)[number],
  );

  if (currentIndex === -1) {
    return (
      <p className="text-sm text-gray-500">
        Order status is currently unavailable.
      </p>
    );
  }

  return (
    <div className="w-full">
      <h3 className="mb-5 text-sm font-semibold text-black">Order progress</h3>

      <div className="space-y-0">
        {steps.map((step, index) => {
          const completed = index <= currentIndex;
          const active = index === currentIndex;
          const Icon = step.icon;

          return (
            <div key={step.key} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    completed
                      ? "bg-black text-white"
                      : "border border-gray-200 bg-white text-gray-400"
                  }`}
                >
                  {index < currentIndex ? (
                    <Check size={15} />
                  ) : (
                    <Icon size={15} />
                  )}
                </div>

                {index !== steps.length - 1 && (
                  <div
                    className={`my-1 min-h-8 w-px ${
                      index < currentIndex ? "bg-black" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>

              <div className="pb-5">
                <p
                  className={`text-sm font-semibold ${
                    active
                      ? "text-black"
                      : completed
                        ? "text-gray-700"
                        : "text-gray-400"
                  }`}
                >
                  {step.label}
                  {active && (
                    <span className="ml-2 text-xs font-medium text-gray-500">
                      Current
                    </span>
                  )}
                </p>

                <p className="mt-1 text-xs text-gray-500">{step.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
