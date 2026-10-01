"use client";

import Link from "next/link";
import {
  Store,
  Package,
  TrendingUp,
  Users,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

const benefits = [
  {
    icon: Users,
    title: "Reach Local Customers",
    description: "Connect your business with customers in your area.",
  },
  {
    icon: Package,
    title: "Manage Products",
    description: "Add products, update prices, and manage inventory easily.",
  },
  {
    icon: TrendingUp,
    title: "Grow Your Business",
    description: "Track orders and grow your local customer base.",
  },
];

export default function BecomeSeller() {
  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gray-900 px-6 py-12 sm:px-10 lg:px-14 lg:py-14">
          {/* Background Decorations */}
          <div className="absolute -right-32 -top-32 h-80 w-80 rounded-full bg-green-500/20 blur-3xl" />

          <div className="absolute -bottom-40 left-20 h-80 w-80 rounded-full bg-green-500/10 blur-3xl" />

          <div className="relative grid items-center gap-12 lg:grid-cols-2">
            {/* Left Content */}
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-green-400">
                <Store size={17} />
                For Local Businesses
              </div>

              <h2 className="max-w-xl text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Grow Your Business With LocalKart
              </h2>

              <p className="mt-5 max-w-xl text-base leading-7 text-gray-400">
                Bring your local store online, reach nearby customers, manage
                your products, and receive orders from one simple platform.
              </p>

              {/* Benefits */}
              <div className="mt-8 space-y-5">
                {benefits.map((benefit) => {
                  const Icon = benefit.icon;

                  return (
                    <div key={benefit.title} className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-500/10 text-green-400">
                        <Icon size={20} />
                      </div>

                      <div>
                        <h3 className="font-semibold text-white">
                          {benefit.title}
                        </h3>

                        <p className="mt-1 text-sm leading-6 text-gray-400">
                          {benefit.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* CTA */}
              <Link
                href="/become-seller"
                className="mt-9 inline-flex items-center gap-2 rounded-xl bg-green-500 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-green-400"
              >
                Start Selling
                <ArrowRight size={18} />
              </Link>
            </div>

            {/* Right Card */}
            <div className="relative">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm sm:p-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-500 text-white">
                      <Store size={23} />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-white">
                        Your Store
                      </p>
                      <p className="text-xs text-gray-500">Seller Dashboard</p>
                    </div>
                  </div>

                  <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-400">
                    Active
                  </span>
                </div>

                {/* Stats */}
                <div className="mt-7 grid grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-white/5 p-5">
                    <p className="text-xs text-gray-500">Products</p>
                    <p className="mt-2 text-2xl font-bold text-white">128</p>
                  </div>

                  <div className="rounded-2xl bg-white/5 p-5">
                    <p className="text-xs text-gray-500">Orders</p>
                    <p className="mt-2 text-2xl font-bold text-white">86</p>
                  </div>

                  <div className="rounded-2xl bg-white/5 p-5">
                    <p className="text-xs text-gray-500">Customers</p>
                    <p className="mt-2 text-2xl font-bold text-white">342</p>
                  </div>

                  <div className="rounded-2xl bg-white/5 p-5">
                    <p className="text-xs text-gray-500">Rating</p>
                    <p className="mt-2 text-2xl font-bold text-white">4.8</p>
                  </div>
                </div>

                {/* Checklist */}
                <div className="mt-6 space-y-3 border-t border-white/10 pt-6">
                  <div className="flex items-center gap-3 text-sm text-gray-300">
                    <CheckCircle2 size={17} className="text-green-400" />
                    Manage products and inventory
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-300">
                    <CheckCircle2 size={17} className="text-green-400" />
                    Receive and manage customer orders
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-300">
                    <CheckCircle2 size={17} className="text-green-400" />
                    Track your business performance
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
