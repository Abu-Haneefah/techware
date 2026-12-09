"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ChevronRight,
  Heart,
  ShoppingBag,
  Share2,
  Shield,
  Award,
  Truck,
  Video,
  RefreshCcw,
  Star,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  CheckCircle,
  Minus,
  Plus,
  MessageCircle,
  X,
} from "lucide-react";
import { getLiveProductBySlug, getLiveProducts, getLiveVendors } from "@/lib/supabase-service";
import type { LiveProduct } from "@/lib/supabase-service";
import type { LiveVendor } from "@/lib/supabase-service";
import { createClient } from "@/lib/supabase/client";
import ProductCard from "@/components/ui/ProductCard";
import Product3DViewer, {
  type ModelType,
} from "@/components/3d/Product3DViewer";
import ProductReviewForm, {
  type SavedProductReview,
} from "@/components/product/ProductReviewForm";
import SignInPromptModal from "@/components/account/SignInPromptModal";
import { useShop } from "@/context/ShopContext";
import { Sparkles, Eye as EyeIcon } from "lucide-react";

function getModelType(cat: string): ModelType {
  const c = cat.toLowerCase();
  if (c.includes("laptop")) return "laptop-generic";
  if (c.includes("keyboard")) return "keyboard-generic";
  if (c.includes("mice") || c.includes("mouse")) return "mouse-generic";
  if (c.includes("charger") || c.includes("power")) return "charger-generic";
  if (c.includes("earbud") || c.includes("headphone")) return "earbuds-generic";
  if (c.includes("case")) return "phone-case-generic";
  return "laptop-generic";
}

function formatPrice(kobo: number) {
  return "₦" + (kobo / 100).toLocaleString("en-NG");
}

type ProductReview = SavedProductReview;

export default function ProductDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [product, setProduct] = useState<LiveProduct | null>(null);
  const [productVendor, setProductVendor] = useState<LiveVendor | null>(null);
  const [vendorLookupDone, setVendorLookupDone] = useState(false);
  const [whatsAppError, setWhatsAppError] = useState("");
  const [productLoading, setProductLoading] = useState(true);
  const [related, setRelated] = useState<LiveProduct[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    setProduct(null);
    setProductLoading(true);
    if (slug) {
      void getLiveProductBySlug(slug).then((live) => {
        if (mounted) {
          setProduct(live);
          setProductLoading(false);
        }
      });
    } else {
      setProductLoading(false);
    }
    return () => {
      mounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    let mounted = true;
    setProductVendor(null);
    setVendorLookupDone(!product.vendorId);
    setWhatsAppError("");
    if (product.vendorId) {
      void getLiveVendors().then((vendors) => {
        if (!mounted) return;
        setProductVendor(vendors.find((vendor) => vendor.id === product.vendorId) || null);
        setVendorLookupDone(true);
      });
    }
    void getLiveProducts().then((products) => {
      if (mounted) {
        setRelated(
          products
            .filter(
              (item) =>
                item.id !== product.id && item.category === product.category,
            )
            .slice(0, 4),
        );
      }
    });
    setReviewsLoading(true);
    void createClient()
      .from("reviews")
      .select(
        "id, product_id, user_id, rating, comment, created_at, order_item_id",
      )
      .eq("product_id", product.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (mounted) {
          setReviews((data || []) as ProductReview[]);
          setReviewsLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, [product]);

  const [currentImage, setCurrentImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"specs" | "reviews" | "warranty">(
    "specs",
  );
  const [addedToCart, setAddedToCart] = useState(false);
  const [viewMode, setViewMode] = useState<"photos" | "3d" | "video">("photos");
  const [showSignInPrompt, setShowSignInPrompt] = useState(false);

  const { addToCart, toggleWishlist, isInWishlist } = useShop();
  const isWishlisted = product ? isInWishlist(product.id) : false;

  if (!product && productLoading) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm text-gray-500">
        Loading product…
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-tw-grey">
        <div className="text-center space-y-4">
          <div className="text-6xl">😕</div>
          <h1 className="text-2xl font-bold text-tw-navy">Product not found</h1>
          <p className="text-gray-500">
            This product may no longer be available.
          </p>
          <Link href="/products" className="btn-primary inline-flex">
            Browse All Products
          </Link>
        </div>
      </div>
    );
  }

  const discount = product.compare_at_price
    ? Math.round((1 - product.price / product.compare_at_price) * 100)
    : null;

  const handleAddToCart = () => {
    if (product) {
      addToCart(product, quantity);
      setAddedToCart(true);
      setTimeout(() => setAddedToCart(false), 2500);
    }
  };

  async function orderViaWhatsApp() {
    const currentProduct = product;
    if (!currentProduct) return;
    const {
      data: { user },
    } = await createClient().auth.getUser();
    if (!user) {
      setShowSignInPrompt(true);
      return;
    }
    const vendorName = currentProduct.vendorId ? productVendor?.store_name : "Techware";
    const vendorPhone = currentProduct.vendorId ? productVendor?.whatsapp_phone : "2349069115484";
    if (!vendorLookupDone || !vendorName || !vendorPhone) {
      setWhatsAppError("This vendor has not added a WhatsApp number yet. Please contact Techware support.");
      return;
    }
    const phone = vendorPhone.replace(/\D/g, "").replace(/^0/, "234");
    const message = `Hi ${vendorName}, I would like to order ${currentProduct.title}. Please confirm availability, delivery, and payment details.`;
    window.location.href = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }

  const reloadReviewData = async () => {
    if (!product) return;
    const supabase = createClient();
    setReviewsLoading(true);
    const [{ data }, liveProduct] = await Promise.all([
      supabase
        .from("reviews")
        .select(
          "id, product_id, user_id, rating, comment, created_at, order_item_id",
        )
        .eq("product_id", product.id)
        .order("created_at", { ascending: false }),
      getLiveProductBySlug(slug),
    ]);
    setReviews((data || []) as ProductReview[]);
    if (liveProduct) setProduct(liveProduct);
    setReviewsLoading(false);
  };

  return (
    <>
      <div className="min-h-screen bg-tw-grey">
        {/* Breadcrumb */}
        <div className="bg-white border-b border-gray-100">
          <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-3">
            <nav className="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
              <Link href="/" className="hover:text-tw-blue transition-colors">
                Home
              </Link>
              <ChevronRight size={14} />
              <Link
                href="/products"
                className="hover:text-tw-blue transition-colors"
              >
                Products
              </Link>
              <ChevronRight size={14} />
              <Link
                href={`/category/${product.category}`}
                className="hover:text-tw-blue transition-colors capitalize"
              >
                {product.category.replace("-", " ")}
              </Link>
              <ChevronRight size={14} />
              <span className="text-tw-navy font-medium truncate max-w-[200px]">
                {product.title}
              </span>
            </nav>
          </div>
        </div>

        <div className="container-max mx-auto px-4 md:px-6 lg:px-8 py-8">
          {/* Main product section */}
          <div className="bg-white rounded-3xl shadow-card overflow-hidden mb-8">
            <div className="grid lg:grid-cols-2 gap-0">
              {/* Image gallery */}
              <div className="bg-gray-50 p-3 sm:p-5 md:p-8 border-b lg:border-b-0 lg:border-r border-gray-100">
                {/* Product media modes */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-gray-200/80 bg-white p-1 shadow-sm">
                    <button
                      onClick={() => setViewMode("photos")}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        viewMode === "photos"
                          ? "bg-tw-navy text-white shadow-sm"
                          : "text-gray-600 hover:text-tw-navy"
                      }`}
                    >
                      <EyeIcon size={14} /> Photo Gallery
                    </button>
                    <button
                      onClick={() => setViewMode("3d")}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        viewMode === "3d"
                          ? "bg-tw-blue text-white shadow-blue"
                          : "text-tw-blue hover:bg-blue-50"
                      }`}
                    >
                      <Sparkles size={14} /> 3D View (360°)
                    </button>
                    {product.video_url && (
                      <button
                        aria-label={`Preview video for ${product.title}`}
                        onClick={() => setViewMode("video")}
                        className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${viewMode === "video" ? "bg-tw-blue text-white shadow-blue" : "text-tw-blue hover:bg-blue-50"}`}
                      >
                        <Video size={14} />
                        Preview video
                      </button>
                    )}
                  </div>
                  <span className="text-[11px] text-gray-400 font-medium italic hidden sm:inline">
                    &quot;See it from every side&quot;
                  </span>
                </div>

                {viewMode === "video" && product.video_url ? (
                  <div className="mb-4 overflow-hidden rounded-2xl bg-slate-950 shadow-sm">
                    <video
                      src={product.video_url}
                      poster={product.images[currentImage]}
                      controls
                      playsInline
                      preload="metadata"
                      className="aspect-square w-full object-contain"
                      aria-label={`${product.title} product video`}
                    />
                  </div>
                ) : viewMode === "3d" ? (
                  <div className="mb-4">
                    <Product3DViewer
                      modelType={getModelType(product.category)}
                      height="460px"
                      showControls={true}
                    />
                  </div>
                ) : (
                  <>
                    {/* Main image */}
                    <div className="relative rounded-2xl overflow-hidden bg-white aspect-square mb-4 shadow-sm group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {product.images[currentImage] ? (
                        <img
                          src={product.images[currentImage]}
                          alt={product.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="grid h-full place-items-center text-sm text-gray-400">
                          No product image available
                        </div>
                      )}

                      {/* Nav arrows */}
                      {product.images.length > 1 && (
                        <>
                          <button
                            onClick={() =>
                              setCurrentImage(
                                (i) =>
                                  (i - 1 + product.images.length) %
                                  product.images.length,
                              )
                            }
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 backdrop-blur-sm rounded-xl shadow-md flex items-center justify-center hover:bg-white transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <ChevronLeft size={18} />
                          </button>
                          <button
                            onClick={() =>
                              setCurrentImage(
                                (i) => (i + 1) % product.images.length,
                              )
                            }
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 backdrop-blur-sm rounded-xl shadow-md flex items-center justify-center hover:bg-white transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <ChevronRightIcon size={18} />
                          </button>
                        </>
                      )}

                      {/* Badges */}
                      {product.badge && (
                        <span
                          className={`absolute top-4 left-4 text-xs font-bold px-3 py-1.5 rounded-full ${product.badge_color}`}
                        >
                          {product.badge}
                        </span>
                      )}
                      {discount && (
                        <span className="absolute top-4 right-4 text-sm font-black px-3 py-1.5 rounded-full bg-red-500 text-white">
                          -{discount}%
                        </span>
                      )}
                    </div>

                    {/* Thumbnail strip */}
                    {product.images.length > 1 && (
                      <div className="flex gap-3 overflow-x-auto scrollbar-hide">
                        {product.images.map((img, i) => (
                          <button
                            key={i}
                            onClick={() => setCurrentImage(i)}
                            className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all duration-150 ${
                              currentImage === i
                                ? "border-tw-blue shadow-blue scale-105"
                                : "border-gray-200 hover:border-tw-blue/50"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={img}
                              alt={`View ${i + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Product info */}
              <div className="p-6 md:p-8 flex flex-col gap-5">
                {/* Brand + title */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-bold text-tw-blue uppercase tracking-wider">
                      {product.brand}
                    </span>
                    {product.condition !== "new" && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 capitalize">
                        {product.condition_label ||
                          product.condition.replace("_", " ")}
                      </span>
                    )}
                  </div>
                  <h1 className="text-xl md:text-2xl font-black text-tw-navy leading-tight">
                    {product.title}
                  </h1>
                  {product.specs && (
                    <p className="text-sm text-gray-500 mt-1">
                      {product.specs}
                    </p>
                  )}
                </div>

                {/* Rating */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={16}
                        className={
                          star <= Math.round(product.average_rating)
                            ? "text-amber-400 fill-amber-400"
                            : "text-gray-200 fill-gray-200"
                        }
                      />
                    ))}
                  </div>
                  <span className="text-sm font-semibold text-tw-navy">
                    {product.average_rating.toFixed(1)}
                  </span>
                  <span className="text-sm text-gray-500">
                    ({product.review_count} reviews)
                  </span>
                </div>

                {/* Price */}
                <div className="bg-tw-grey rounded-2xl p-4">
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <span className="text-3xl font-black text-tw-navy">
                      {formatPrice(product.price)}
                    </span>
                    {product.compare_at_price && (
                      <>
                        <span className="text-base text-gray-400 line-through">
                          {formatPrice(product.compare_at_price)}
                        </span>
                        <span className="text-sm font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                          Save {discount}%
                        </span>
                      </>
                    )}
                  </div>
                  {product.stock_quantity <= 5 &&
                    product.stock_quantity > 0 && (
                      <p className="text-xs text-red-500 font-medium mt-1.5">
                        ⚠️ Only {product.stock_quantity} left in stock!
                      </p>
                    )}
                  {product.stock_quantity > 5 && (
                    <p className="text-xs text-tw-green font-medium mt-1.5">
                      ✓ In stock ({product.stock_quantity} available)
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Payment options
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                      <CheckCircle size={14} />
                      One-time payment
                    </span>
                    {product.pss_available && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                        <CheckCircle size={14} />
                        PSS installments available
                      </span>
                    )}
                  </div>
                  {!product.pss_available && (
                    <p className="mt-2 text-xs text-slate-500">
                      Installment payment is not available for this product.
                    </p>
                  )}
                </div>

                {/* Description */}
                <p className="text-sm text-gray-600 leading-relaxed">
                  {product.description}
                </p>

                {/* Quantity */}
                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold text-tw-navy">
                    Quantity:
                  </span>
                  <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-3 py-2.5 hover:bg-gray-50 transition-colors text-gray-600 hover:text-tw-navy"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="px-4 py-2.5 font-semibold text-tw-navy min-w-[3rem] text-center border-x border-gray-200">
                      {quantity}
                    </span>
                    <button
                      onClick={() =>
                        setQuantity(
                          Math.min(product.stock_quantity, quantity + 1),
                        )
                      }
                      className="px-3 py-2.5 hover:bg-gray-50 transition-colors text-gray-600 hover:text-tw-navy"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                {/* CTA Buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={handleAddToCart}
                    disabled={product.stock_quantity === 0}
                    className={`btn-primary h-10 flex-1 rounded-lg px-3 py-2 text-xs transition-all duration-300 sm:h-12 sm:rounded-xl sm:px-5 sm:py-3 sm:text-sm ${addedToCart ? "bg-tw-green hover:bg-tw-green-dark" : ""}`}
                  >
                    {addedToCart ? (
                      <>
                        <CheckCircle size={18} /> Added to Cart!
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={18} /> Add to Cart
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => product && toggleWishlist(product.id)}
                    className={`w-12 h-12 rounded-xl flex items-center justify-center border-2 transition-all duration-200 flex-shrink-0 ${
                      isWishlisted
                        ? "bg-red-50 border-red-300 text-red-500"
                        : "border-gray-200 text-gray-500 hover:border-red-300 hover:text-red-400"
                    }`}
                    aria-label={
                      isWishlisted ? "Remove from wishlist" : "Add to wishlist"
                    }
                  >
                    <Heart
                      size={20}
                      className={isWishlisted ? "fill-current" : ""}
                    />
                  </button>
                  <button
                    className="w-12 h-12 rounded-xl flex items-center justify-center border-2 border-gray-200 text-gray-500 hover:border-tw-blue hover:text-tw-blue transition-all duration-200 flex-shrink-0"
                    aria-label="Share product"
                  >
                    <Share2 size={18} />
                  </button>
                </div>

                {/* WhatsApp order */}
                <button
                  type="button"
                  onClick={() => void orderViaWhatsApp()}
                  disabled={Boolean(product.vendorId && !vendorLookupDone)}
                  className="flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-tw-green/30 bg-tw-green/5 text-tw-green-dark font-semibold text-sm hover:bg-tw-green/10 transition-colors duration-150"
                >
                  <MessageCircle size={18} />
                  {product.vendorId && !vendorLookupDone ? "Loading vendor…" : "Order via WhatsApp"}
                </button>
                {whatsAppError && <p role="alert" className="-mt-3 text-xs text-rose-600">{whatsAppError}</p>}

                {/* Trust badges */}
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                  {[
                    {
                      icon: Shield,
                      label: "Genuine Product",
                      sub: "Verified authentic",
                    },
                    {
                      icon: Award,
                      label: product.warranty_info || "1 Year Warranty",
                      sub: "Post-purchase support",
                    },
                    {
                      icon: Truck,
                      label: "Fast Delivery",
                      sub: "Across Nigeria",
                    },
                    {
                      icon: RefreshCcw,
                      label: "7-Day Returns",
                      sub: "If not as described",
                    },
                  ].map(({ icon: Icon, label, sub }) => (
                    <div key={label} className="flex items-center gap-2">
                      <Icon size={16} className="text-tw-green flex-shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-tw-navy">
                          {label}
                        </p>
                        <p className="text-xs text-gray-500">{sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Specs / Reviews / Warranty tabs */}
          <div className="bg-white rounded-3xl shadow-card overflow-hidden mb-8">
            {/* Tab nav */}
            <div className="flex border-b border-gray-100">
              {(["specs", "reviews", "warranty"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-4 text-sm font-semibold capitalize transition-colors duration-150 border-b-2 -mb-px ${
                    activeTab === tab
                      ? "border-tw-blue text-tw-blue"
                      : "border-transparent text-gray-500 hover:text-tw-navy"
                  }`}
                >
                  {tab === "specs"
                    ? "Specifications"
                    : tab === "reviews"
                      ? `Reviews (${reviews.length})`
                      : "Warranty"}
                </button>
              ))}
            </div>

            <div className="p-6 md:p-8">
              {/* Specifications */}
              {activeTab === "specs" && product.specifications && (
                <div className="grid md:grid-cols-2 gap-x-12 gap-y-0">
                  {Object.entries(product.specifications).map(
                    ([key, value], i) => (
                      <div
                        key={key}
                        className={`flex items-start justify-between py-3 ${i < Object.entries(product.specifications!).length - 1 ? "border-b border-gray-100" : ""}`}
                      >
                        <span className="text-sm font-medium text-gray-500 w-36 flex-shrink-0">
                          {key}
                        </span>
                        <span className="text-sm font-semibold text-tw-navy text-right">
                          {value}
                        </span>
                      </div>
                    ),
                  )}
                </div>
              )}

              {/* Reviews */}
              {activeTab === "reviews" && (
                <div className="space-y-6">
                  <ProductReviewForm
                    productId={product.id}
                    returnTo={`/product/${slug}#reviews`}
                    onSaved={() => void reloadReviewData()}
                  />
                  {/* Summary */}
                  <div className="flex items-center gap-6 p-5 bg-tw-grey rounded-2xl">
                    <div className="text-center">
                      <div className="text-5xl font-black text-tw-navy">
                        {product.average_rating.toFixed(1)}
                      </div>
                      <div className="flex gap-0.5 justify-center mt-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={16}
                            className={
                              s <= Math.round(product.average_rating)
                                ? "text-amber-400 fill-amber-400"
                                : "text-gray-200 fill-gray-200"
                            }
                          />
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {product.review_count} reviews
                      </p>
                    </div>
                    <div className="flex-1 space-y-1">
                      {[5, 4, 3, 2, 1].map((s) => (
                        <div key={s} className="flex items-center gap-2">
                          <span className="text-xs text-gray-500 w-4">{s}</span>
                          <Star
                            size={10}
                            className="text-amber-400 fill-amber-400"
                          />
                          <div className="flex-1 h-2 rounded-full bg-gray-200">
                            <div
                              className="h-2 rounded-full bg-amber-400"
                              style={{
                                width: reviews.length
                                  ? `${(reviews.filter((review) => review.rating === s).length / reviews.length) * 100}%`
                                  : "0%",
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {reviewsLoading ? (
                    <p className="text-sm text-gray-500">Loading reviews…</p>
                  ) : reviews.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      There are no reviews for this product yet.
                    </p>
                  ) : (
                    reviews.map((review) => (
                      <div
                        key={review.id}
                        className="border-b border-gray-100 pb-6 last:border-0 last:pb-0"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-tw-navy">
                                {review.order_item_id
                                  ? "Verified customer"
                                  : "Customer"}
                              </span>
                              {review.order_item_id && (
                                <span className="inline-flex items-center gap-1 text-xs text-tw-green font-medium">
                                  <CheckCircle size={12} /> Verified
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <div className="flex gap-0.5">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    size={12}
                                    className={
                                      s <= review.rating
                                        ? "text-amber-400 fill-amber-400"
                                        : "text-gray-200 fill-gray-200"
                                    }
                                  />
                                ))}
                              </div>
                              <span className="text-xs text-gray-400">
                                {new Date(review.created_at).toLocaleDateString(
                                  "en-NG",
                                  { month: "short", year: "numeric" },
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                        {review.comment && (
                          <p className="text-sm text-gray-600 leading-relaxed">
                            {review.comment}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Warranty */}
              {activeTab === "warranty" && (
                <div className="space-y-5">
                  <div className="flex items-start gap-4 p-5 rounded-2xl bg-green-50 border border-green-100">
                    <Award
                      size={24}
                      className="text-tw-green flex-shrink-0 mt-0.5"
                    />
                    <div>
                      <h3 className="font-bold text-tw-navy mb-1">
                        {product.warranty_info}
                      </h3>
                      <p className="text-sm text-gray-600">
                        This product comes with a valid manufacturer or seller
                        warranty. All warranty claims are supported by Techware.
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3 text-sm text-gray-600">
                    <h4 className="font-semibold text-tw-navy">
                      What&apos;s covered:
                    </h4>
                    <ul className="space-y-2">
                      {[
                        "Manufacturing defects",
                        "Hardware component failures",
                        "Battery defects (within warranty)",
                        "Software and firmware issues",
                      ].map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <CheckCircle size={14} className="text-tw-green" />
                          {item}
                        </li>
                      ))}
                    </ul>
                    <h4 className="font-semibold text-tw-navy mt-4">
                      Not covered:
                    </h4>
                    <ul className="space-y-2">
                      {[
                        "Physical damage (drops, cracks)",
                        "Water damage",
                        "Unauthorised modifications",
                      ].map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <X size={14} className="text-red-400" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Related products */}
          {related.length > 0 && (
            <div>
              <div className="flex items-end justify-between mb-6">
                <h2 className="text-xl md:text-2xl font-black text-tw-navy">
                  Related Products
                </h2>
                <Link
                  href="/products"
                  className="text-sm font-semibold text-tw-blue hover:text-tw-blue-dark flex items-center gap-1"
                >
                  View all <ChevronRightIcon size={16} />
                </Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">
                {related.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <SignInPromptModal
        open={showSignInPrompt}
        returnTo={`/product/${slug}`}
        onClose={() => setShowSignInPrompt(false)}
      />
    </>
  );
}
