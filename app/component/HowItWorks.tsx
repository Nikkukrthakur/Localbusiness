"use client";

import {
  MapPin,
  Search,
  ShoppingCart,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

const steps = [
  {
    id: 1,
    title: "Choose Your Location",
    description:
      "Set your location to discover local businesses and products available near you.",
    icon: MapPin,
  },
  {
    id: 2,
    title: "Find What You Need",
    description:
      "Search products, compare nearby stores, prices, availability, and delivery options.",
    icon: Search,
  },
  {
    id: 3,
    title: "Order Locally",
    description:
      "Add products to your cart, place your order, and get it delivered from a nearby business.",
    icon: ShoppingCart,
  },
];

export default function HowItWorks() {
  return (
    <section className="bg-gray-50 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <div className="mb-3 flex items-center justify-center gap-2">
            <CheckCircle2 size={18} className="text-green-600" />

            <span className="text-sm font-semibold text-green-600">
              Simple & Convenient
            </span>
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            How It Works
          </h2>

          <p className="mt-3 text-gray-500">
            Shop from local businesses in just a few simple steps.
          </p>
        </div>

        {/* Steps */}
        <div className="relative grid gap-10 md:grid-cols-3">
          {/* Connecting Line */}
          <div className="absolute left-[16.67%] right-[16.67%] top-12 hidden h-px bg-gray-200 md:block" />

          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <div
                key={step.id}
                className="relative z-10 flex flex-col items-center text-center"
              >
                {/* Icon */}
                <div className="relative mb-6 flex h-24 w-24 items-center justify-center rounded-full border-8 border-gray-50 bg-white shadow-lg">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 text-green-600">
                    <Icon size={27} />
                  </div>

                  {/* Step Number */}
                  <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white">
                    {step.id}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-gray-900">
                  {step.title}
                </h3>

                <p className="mt-3 max-w-sm text-sm leading-6 text-gray-500">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Customer Flow */}
        <div className="mt-14 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-200 sm:p-8">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div>
              <p className="text-sm font-semibold text-green-600">
                Local shopping made easy
              </p>

              <h3 className="mt-1 text-2xl font-bold text-gray-900">
                From discovery to doorstep
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Find nearby products, order from local businesses, and track
                your order from one platform.
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              <span className="rounded-lg bg-gray-100 px-3 py-2">Location</span>

              <ArrowRight size={16} className="text-green-600" />

              <span className="rounded-lg bg-gray-100 px-3 py-2">Discover</span>

              <ArrowRight size={16} className="text-green-600" />

              <span className="rounded-lg bg-green-600 px-3 py-2 text-white">
                Order
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
