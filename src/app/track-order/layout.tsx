import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track Your Order",
  description: "Track your Ledo Valley order with your order number and phone number. No login needed.",
  alternates: { canonical: "https://www.ledovalley.com/track-order" },
};

export default function TrackOrderLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
