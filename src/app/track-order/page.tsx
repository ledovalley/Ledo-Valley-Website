"use client";

/*
 * Track my order, without logging in: order number + the phone number on the
 * order. Shows the same timeline and tracking card as My Orders, without the
 * address or payment details.
 */
import { useState } from "react";
import Link from "next/link";
import { Loader2, PackageSearch } from "lucide-react";
import api from "@/lib/api";
import DeliveryTimeline from "@/components/orders/DeliveryTimeline";
import ShipmentCard from "@/components/orders/ShipmentCard";
import { customerStatusClass, customerStatusLabel } from "@/lib/orderStatus";
import type { ShipmentInfo } from "@/lib/tracking";
import { SITE_INFO } from "@/lib/siteInfo";

interface TrackedOrder {
  orderNumber: string;
  status: string;
  createdAt: string;
  paid: boolean;
  paidAt?: string | null;
  grandTotal: number;
  deliverTo: string;
  items: { productName: string; weight?: { value: number; unit: string }; quantity: number }[];
  shipping: ShipmentInfo;
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOrder(null);
    if (!orderNumber.trim() || phone.replace(/\D/g, "").length < 10) {
      setError("Please enter your order number and the 10-digit phone number used for the order.");
      return;
    }
    try {
      setLoading(true);
      const { data } = await api.post<TrackedOrder>("/public/track-order", {
        orderNumber: orderNumber.trim(),
        phone: phone.trim(),
      });
      setOrder(data);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message || "Couldn't look up the order right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const input =
    "w-full rounded-xl border border-border bg-white px-4 py-3 text-base outline-none transition focus:border-bg-dark focus:ring-2 focus:ring-bg-dark/10";

  return (
    <main className="min-h-[70vh] px-4 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div className="text-center">
          <PackageSearch className="mx-auto h-10 w-10 text-text-primary" />
          <h1 className="mt-3 text-3xl font-semibold font-playfair text-text-primary">Track your order</h1>
          <p className="mt-2 text-sm text-text-muted">
            Enter your order number (in your order email, e.g. ORD100123) and the phone number you ordered with.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4 rounded-3xl border border-border bg-bg-surface/60 p-6 sm:p-8">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-text-primary">Order number</span>
            <input
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="ORD100123"
              autoCapitalize="characters"
              autoComplete="off"
              className={`${input} uppercase`}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-text-primary">Phone number</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              inputMode="tel"
              autoComplete="tel"
              className={input}
            />
          </label>
          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-bg-dark py-3.5 text-sm font-medium text-white transition hover:bg-bg-dark/90 disabled:opacity-70"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Looking it up…" : "Track order"}
          </button>
          <p className="text-center text-xs text-text-muted">
            Have an account? <Link href="/account/orders" className="underline">See all your orders</Link>
          </p>
        </form>

        {order && (
          <section className="space-y-5" aria-live="polite">
            <div className="rounded-3xl border border-border bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-text-primary">Order #{order.orderNumber}</h2>
                  <p className="mt-1 text-sm text-text-muted">
                    Placed {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    {order.deliverTo ? ` · Delivering to ${order.deliverTo}` : ""}
                  </p>
                </div>
                <span className={`rounded-full px-4 py-1 text-sm font-medium ${customerStatusClass(order.status)}`}>
                  {customerStatusLabel(order.status)}
                </span>
              </div>
              <ul className="mt-4 divide-y divide-border text-sm">
                {order.items.map((i, idx) => (
                  <li key={idx} className="flex justify-between gap-3 py-2">
                    <span className="text-text-primary">
                      {i.productName}
                      {i.weight ? ` · ${i.weight.value}${i.weight.unit}` : ""}
                    </span>
                    <span className="text-text-muted">× {i.quantity}</span>
                  </li>
                ))}
              </ul>
            </div>

            {order.paid && (
              <>
                <DeliveryTimeline status={order.status} createdAt={order.createdAt} paidAt={order.paidAt} shipping={order.shipping} />
                <ShipmentCard status={order.status} shipping={order.shipping} />
              </>
            )}

            <p className="text-center text-sm text-text-muted">
              Questions about this order? WhatsApp or call us on <a href={SITE_INFO.phoneHref} className="underline">{SITE_INFO.phoneDisplay}</a>, or{" "}
              <Link href="/contact" className="underline">contact us</Link>.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
