"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { getCustomerToken } from "@/lib/customerAuth";
import { useAuth } from "@/context/AuthContext";
import { useUI } from "@/context/UIContext";
import ProductImages from "@/components/products/ProductImages";
import ProductInfo from "@/components/products/ProductInfo";
import ProductReviews from "@/components/products/ProductReviews";
import FrequentlyBoughtTogether from "@/components/products/FrequentlyBoughtTogether";
import { AxiosError } from "axios";

import { Product } from "@/types/product-api";
import { trackViewItem } from "@/lib/gtm";
import DeliveryCheck from "@/components/products/DeliveryCheck";


interface EligibleOrder {
  orderId: string;
  orderNumber: string;
}

export default function ProductPageClient({ product: initialProduct }: { product: Product }) {
  const [product, setProduct] = useState<Product>(initialProduct);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    initialProduct.variants[0]?._id || ""
  );
  const [eligibleOrders, setEligibleOrders] = useState<EligibleOrder[]>([]);
  const [canReview, setCanReview] = useState(false);
  const { isLoggedIn } = useAuth();
  const { openLogin } = useUI();
  const [fromReviewEmail, setFromReviewEmail] = useState(false);

  // Link from the "How was your tea?" email (?review=1): ask to log in if
  // needed, then scroll to the review form.
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("review") === "1") {
        setFromReviewEmail(true);
        if (!getCustomerToken()) openLogin();
      }
    } catch {
      // ignore malformed URLs
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (fromReviewEmail && canReview) {
      document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [fromReviewEmail, canReview]);

  // Open the pack size named in the link (?variant=…), e.g. from Google Shopping.
  useEffect(() => {
    try {
      const wanted = new URLSearchParams(window.location.search).get("variant");
      if (wanted && initialProduct.variants.some((v) => v._id === wanted)) {
        setSelectedVariantId(wanted);
      }
    } catch {
      // ignore malformed URLs
    }
  }, [initialProduct.variants]);

  // Track product view on mount
  useEffect(() => {
    if (initialProduct) {
      // Create a simplified product object with the base price for tracking
      const trackProduct = {
        ...initialProduct,
        price: initialProduct.variants?.[0]?.finalPrice || 0
      };
      trackViewItem(trackProduct);
    }
  }, [initialProduct]);

  // Fetch review eligibility on mount. Only for logged-in customers: for
  // visitors it always says "no" and needlessly wakes the backend.
  useEffect(() => {
    let cancelled = false;
    async function checkEligibility() {
      if (!getCustomerToken()) {
        setCanReview(false);
        return;
      }
      try {
        const res = await api.get(
          `/customer/products/${initialProduct._id}/review-eligibility`
        );
        if (cancelled) return;
        setCanReview(res.data.eligible);
        setEligibleOrders(res.data.orders || []);
      } catch {
        if (!cancelled) setCanReview(false);
      }
    }
    checkEligibility();
    return () => { cancelled = true; };
    // Re-check after the customer logs in on this page.
  }, [initialProduct._id, isLoggedIn]);

  const handleReviewSubmit = async (
    rating: number,
    review: string,
    orderId: string
  ) => {
    try {
      await api.post(`/customer/products/${product._id}/review`, {
        rating,
        review,
        orderId,
      });

      // Refresh product data to show new review
      const updated = await api.get(`/customer/products/${product.slug}`);
      setProduct(updated.data);
      setCanReview(false);
      setEligibleOrders([]);
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>;
      alert(axiosError.response?.data?.message || "Failed to submit review");
    }
  };

  return (
    <main className="bg-bg-page">
      {/* ================= PRODUCT SECTION ================= */}
      <div
        className="
          max-w-7xl mx-auto
          px-4 sm:px-6 lg:px-8
          pt-24 sm:pt-28 lg:pt-36
          pb-12 sm:pb-16
          grid grid-cols-1 lg:grid-cols-12
          gap-8 lg:gap-16
          min-w-0
        "
      >
        {/* Images */}
        <div className="col-span-12 lg:col-span-6 lg:sticky lg:top-28 h-fit">
          <ProductImages
            variants={product.variants}
            selectedVariantId={selectedVariantId}
            productName={product.name}
          />
        </div>

        {/* Info */}
        <div className="col-span-12 lg:col-span-6">
          <ProductInfo
            product={product}
            selectedVariantId={selectedVariantId}
            onVariantChange={setSelectedVariantId}
          />
          <DeliveryCheck />
        </div>
      </div>

      {/* ================= FREQUENTLY BOUGHT TOGETHER ================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FrequentlyBoughtTogether
          currentProduct={product}
          selectedVariantId={selectedVariantId}
        />
      </div>

      {/* ================= REVIEWS ================= */}
      <div className="border-t border-border-muted/20 mt-10 sm:mt-16">
        <ProductReviews
          reviews={product.reviews}
          rating={product.rating}
          reviewCount={product.reviewCount}
          canReview={canReview}
          eligibleOrders={eligibleOrders}
          onSubmit={handleReviewSubmit}
        />
      </div>
    </main>
  );
}
