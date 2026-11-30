"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Star,
  MapPin,
  ChevronRight,
  Search,
  CheckCircle2,
  ArrowRight,
  Package,
  Phone,
} from "lucide-react";
import { ALL_VENDORS } from "@/lib/mock-data";

export default function VendorsPage() {
  const [search, setSearch] = useState("");
  const [selectedState, setSelectedState] = useState("All");

  const states = ["All", "Lagos", "Abuja", "Rivers"];

  const filteredVendors = ALL_VENDORS.filter((vendor) => {
    const matchesSearch =
      vendor.name.toLowerCase().includes(search.toLowerCase()) ||
      vendor.specialties.some((s) =>
        s.toLowerCase().includes(search.toLowerCase()),
      ) ||
      vendor.location.toLowerCase().includes(search.toLowerCase());
    const matchesState =
      selectedState === "All" || vendor.state === selectedState;
    return matchesSearch && matchesState;
  });

  return (
    <div className="min-h-screen bg-tw-grey pb-20">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-100">
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-tw-blue transition-colors">
              Home
            </Link>
            <ChevronRight size={14} />
            <span className="text-tw-navy font-medium">Verified Vendors</span>
          </nav>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-tw-navy via-tw-blue to-tw-navy py-14 md:py-18 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 80%, white 1px, transparent 1px)",
            backgroundSize: "30px 30px",
          }}
        />
        <div className="container-max mx-auto px-4 md:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-tw-green/20 border border-tw-green/30 text-tw-green text-xs font-bold mb-4">
            <ShieldCheck size={16} /> 100% CAC Verified Tech Merchants
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white mb-3 tracking-tight">
            Techware Marketplace <span className="text-tw-green">Vendors</span>
          </h1>
          <p className="text-white/75 text-sm md:text-base max-w-xl mx-auto mb-8 leading-relaxed">
            Discover authentic computer stores, direct importers, and certified
            accessory sellers across Nigeria.
          </p>

          {/* Search bar */}
          <div className="max-w-xl mx-auto relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vendor name, laptops, accessories, or location..."
              className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white text-tw-navy placeholder-gray-400 text-sm outline-none shadow-lg focus:ring-2 focus:ring-tw-blue"
            />
          </div>
        </div>
      </div>

      <div className="container-max mx-auto px-4 md:px-6 lg:px-8 pt-8">
        {/* State filters & Count */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-xl font-bold text-tw-navy">
              Approved Vendors ({filteredVendors.length})
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Every vendor is vetted by Techware super admins before products
              are published.
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            <span className="text-xs text-gray-400 font-medium mr-1">
              Filter:
            </span>
            {states.map((st) => (
              <button
                key={st}
                onClick={() => setSelectedState(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedState === st
                    ? "bg-tw-navy text-white shadow-sm"
                    : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
                }`}
              >
                {st === "All" ? "All States" : st}
              </button>
            ))}
          </div>
        </div>

        {/* Vendors Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {filteredVendors.map((vendor) => (
            <div
              key={vendor.id}
              className="bg-white rounded-3xl p-6 shadow-card hover:shadow-card-hover transition-all duration-300 border border-gray-100 flex flex-col justify-between group"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-13 h-13 rounded-2xl bg-tw-navy flex items-center justify-center p-3 relative flex-shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                      <span className="text-white font-black text-xl">T</span>
                      <span className="w-2.5 h-2.5 rounded-full bg-tw-green absolute top-2 right-2 border-2 border-tw-navy" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-bold text-tw-navy text-base group-hover:text-tw-blue transition-colors">
                          {vendor.name}
                        </h3>
                        {vendor.is_official && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-tw-blue text-[10px] font-bold border border-blue-200">
                            Flagship
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                        <MapPin size={13} className="text-gray-400" />
                        <span>
                          {vendor.location}, {vendor.state}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Rating & Stats */}
                <div className="flex items-center gap-3 py-2 px-3 rounded-xl bg-tw-grey mb-4 text-xs">
                  <div className="flex items-center gap-1 font-bold text-tw-navy">
                    <Star size={14} className="text-amber-400 fill-amber-400" />
                    <span>{vendor.rating}</span>
                    <span className="text-gray-400 font-normal">
                      ({vendor.review_count})
                    </span>
                  </div>
                  <span className="text-gray-300">|</span>
                  <div className="flex items-center gap-1 text-gray-600">
                    <Package size={13} className="text-tw-blue" />
                    <span>{vendor.total_products} Products</span>
                  </div>
                  <span className="text-gray-300">|</span>
                  <span className="text-tw-green font-semibold flex items-center gap-1">
                    <CheckCircle2 size={12} /> Verified
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs text-gray-600 line-clamp-2 mb-4 leading-relaxed">
                  {vendor.description}
                </p>

                {/* Specialties / Tags */}
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {vendor.specialties.map((spec) => (
                    <span
                      key={spec}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-gray-50 border border-gray-100 text-gray-600"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                <Link
                  href={`/vendors/${vendor.slug}`}
                  className="btn-primary py-2 px-4 text-xs flex-1 text-center justify-center inline-flex items-center gap-1.5"
                >
                  Visit Storefront <ArrowRight size={14} />
                </Link>
                <a
                  href={`https://wa.me/2349069115484?text=Hi%20${encodeURIComponent(vendor.name)}%2C%20I%20found%20you%20on%20Techware`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl bg-tw-green/10 hover:bg-tw-green/20 text-tw-green flex items-center justify-center transition-colors flex-shrink-0"
                  title="Contact on WhatsApp"
                >
                  <Phone size={15} />
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Join as Vendor Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-tw-blue via-tw-navy to-tw-blue p-8 md:p-12 text-white relative overflow-hidden shadow-card">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold mb-3">
              Grow With Techware
            </span>
            <h2 className="text-2xl md:text-3xl font-black mb-3">
              Want to see your tech business listed here?
            </h2>
            <p className="text-white/80 text-sm leading-relaxed mb-6">
              Join Techware as an approved vendor. Upload laptops and
              accessories with 3D product views, manage orders with ease, and
              reach tech buyers nationwide.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/vendor/register/apply"
                className="btn-green text-sm px-6 py-3"
              >
                Apply for Vendor Storefront <ArrowRight size={16} />
              </Link>
              <Link
                href="/vendor/register"
                className="btn-outline-white text-sm px-6 py-3"
              >
                Learn About Programme
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
