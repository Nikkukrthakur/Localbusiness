"use client";

import Link from "next/link";
import {
  ArrowRight,
  Clock3,
  MapPin,
  Percent,
  ShoppingBag,
  Tag,
  Zap,
} from "lucide-react";

const deals = [
  {
    id: 1,
    title: "Fresh Grocery Deals",
    description: "Save on everyday grocery essentials.",
    discount: "30% OFF",
    store: "Fresh Mart",
    location: "1.2 km away",
    valid: "Ends today",
    icon: ShoppingBag,
  },
  {
    id: 2,
    title: "Fashion Weekend Sale",
    description: "Special prices on selected local fashion.",
    discount: "50% OFF",
    store: "Style Corner",
    location: "2.4 km away",
    valid: "Limited time",
    icon: Tag,
  },
  {
    id: 3,
    title: "Local Store Specials",
    description: "Exclusive offers from businesses near you.",
    discount: "20% OFF",
    store: "Nearby Stores",
    location: "Around you",
    valid: "This week",
    icon: Zap,
  },
];

export default function DealsOffers() {
  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Percent size={16} className="text-green-600" />

              <span className="text-xs font-semibold uppercase tracking-wide text-green-600">
                Local savings
              </span>
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-gray-900">
              Deals & Offers
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Save more with offers from businesses near you.
            </p>
          </div>

          <Link
            href="/offers"
            className="group flex items-center gap-2 text-sm font-semibold text-gray-700 transition hover:text-green-600"
          >
            View all offers
            <ArrowRight
              size={16}
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>

        {/* Deals */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {deals.map((deal) => {
            const Icon = deal.icon;

            return (
              <div
                key={deal.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md"
              >
                {/* Top */}
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
                    <Icon size={19} className="text-gray-700" />
                  </div>

                  <span className="rounded-md bg-green-50 px-2.5 py-1 text-xs font-bold text-green-700">
                    {deal.discount}
                  </span>
                </div>

                {/* Content */}
                <div className="mt-5">
                  <h3 className="text-lg font-bold text-gray-900">
                    {deal.title}
                  </h3>

                  <p className="mt-1.5 text-sm leading-5 text-gray-500">
                    {deal.description}
                  </p>
                </div>

                {/* Store Info */}
                <div className="mt-5 border-t border-gray-100 pt-4">
                  <p className="text-xs text-gray-400">Available at</p>

                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {deal.store}
                  </p>

                  <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                    <span className="flex items-center gap-1.5">
                      <MapPin size={13} />
                      {deal.location}
                    </span>

                    <span className="flex items-center gap-1.5">
                      <Clock3 size={13} />
                      {deal.valid}
                    </span>
                  </div>
                </div>

                {/* Button */}
                <Link
                  href={`/offers/${deal.id}`}
                  className="mt-5 flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-800 transition hover:border-gray-900 hover:bg-gray-900 hover:text-white"
                >
                  View Offer
                  <ArrowRight size={15} />
                </Link>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-gray-50 px-6 py-6 sm:flex-row">
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              More savings, closer to home.
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Explore offers from local businesses around you.
            </p>
          </div>

          <Link
            href="/offers"
            className="flex shrink-0 items-center gap-2 rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-600"
          >
            Explore Offers
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
