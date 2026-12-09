import type { Metadata } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";
import Script from "next/script";

import Footer from "@/components/layout/Footer";
import AppShell from "@/components/layout/AppShell";
import { Toaster } from "sonner";

import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { UIProvider } from "@/context/UIContext";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import InitialLoader from "@/components/layout/InitialLoader";
import ServerWakingUpOverlay from "@/components/layout/ServerWakingUpOverlay";
import Image from "next/image";
import { Suspense } from "react";
import RouteTracker from "@/components/layout/RouteTracker";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import BotpressChat from "@/components/layout/BotpressChat";
import { getPublicData } from "@/lib/serverData";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  // Only used for a few codes (AWB, coupon codes): don't make every page wait for it.
  preload: false,
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const BASE_URL = "https://www.ledovalley.com";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),

  title: {
    default: "Ledo Valley | Premium Assam Tea — Buy Online",
    template: "%s | Ledo Valley",
  },

  description:
    "Buy premium Assam tea online from Ledo Valley. Sourced directly from the heart of Assam since 1968. Shop Black Tea, Green Tea, Organic Tea & more. Free shipping available.",

  keywords: [
    "assam tea", "buy assam tea online", "ledo valley tea",
    "premium black tea india", "organic assam tea", "green tea assam",
    "tinsukia tea brand", "assam tea online shopping",
  ],

  authors: [{ name: "Ledo Valley", url: BASE_URL }],
  creator: "Ledo Valley",
  publisher: "Ledo Valley",

  alternates: {
    canonical: BASE_URL,
  },

  openGraph: {
    type: "website",
    locale: "en_IN",
    url: BASE_URL,
    siteName: "Ledo Valley",
    title: "Ledo Valley | Premium Assam Tea — Buy Online",
    description:
      "Buy premium Assam tea online from Ledo Valley. Sourced directly from the heart of Assam since 1968. Shop Black Tea, Green Tea, Organic Tea & more.",
    images: [
      {
        url: "/og-banner1.jpeg",
        width: 1200,
        height: 630,
        alt: "Ledo Valley — Premium Assam Tea Since 1968",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Ledo Valley | Premium Assam Tea — Buy Online",
    description:
      "Buy premium Assam tea online from Ledo Valley. Sourced directly from the heart of Assam since 1968.",
    images: ["/og-banner1.jpeg"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  icons: {
    icon: "/favicon.ico",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Top banner messages come with the page (cached), so the bar doesn't
  // appear late and push everything down.
  const topBanners = await getPublicData<unknown[]>("/customer/top-banner/banner", 300);

  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        {/* Show the splash only on the first page of a visit (runs before anything is drawn). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var k='lv_initial_loaded';if(sessionStorage.getItem(k)){document.documentElement.classList.add('lv-seen')}else{sessionStorage.setItem(k,'1')}}catch(e){}",
          }}
        />
      </head>
      <body
        className={`
          ${geistSans.variable}
          ${geistMono.variable}
          ${playfair.variable}
          font-sans
          antialiased
          bg-bg-page
        `}
      >
          {/* Google Tag Manager (also loads GA4 and the Meta pixel).
              Loaded on the visitor's first tap / scroll / key / mouse move, or
              4 seconds after the page has loaded, whichever comes first, so the
              page appears and responds before the trackers start. Events pushed
              before then wait in dataLayer and are sent when GTM loads.
              Payment pages load it at once (sale reporting). */}
          {process.env.NEXT_PUBLIC_GTM_ID && (
            <Script id="google-tag-manager" strategy="afterInteractive">
              {`
                (function(w,d,l,i){
                  w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});
                  var ev=['pointerdown','keydown','touchstart','scroll','mousemove'],done=false;
                  function load(){
                    if(done)return;done=true;
                    ev.forEach(function(e){w.removeEventListener(e,load,{passive:true})});
                    var j=d.createElement('script');j.async=true;
                    j.src='https://www.googletagmanager.com/gtm.js?id='+i;
                    d.head.appendChild(j);
                  }
                  w.lvLoadGtm=load;
                  if(location.pathname.indexOf('/payment/')===0){load();return;}
                  ev.forEach(function(e){w.addEventListener(e,load,{passive:true})});
                  function later(){setTimeout(load,4000)}
                  if(d.readyState==='complete')later();else w.addEventListener('load',later);
                })(window,document,'dataLayer','${process.env.NEXT_PUBLIC_GTM_ID}');
              `}
            </Script>
          )}
        <SpeedInsights />
        <Analytics />
          <AuthProvider>
          <InitialLoader>
            <CartProvider>
              <UIProvider>
                <Toaster position="top-right" richColors />
                <ServerWakingUpOverlay />

                {/* Google Tag Manager (noscript) */}
                {process.env.NEXT_PUBLIC_GTM_ID && (
                  <noscript>
                    <iframe
                      src={`https://www.googletagmanager.com/ns.html?id=${process.env.NEXT_PUBLIC_GTM_ID}`}
                      height="0"
                      width="0"
                      style={{ display: "none", visibility: "hidden" }}
                    />
                  </noscript>
                )}

                <AppShell topBanners={Array.isArray(topBanners) ? topBanners : undefined}>{children}</AppShell>
                <Suspense fallback={null}>
                  <RouteTracker />
                </Suspense>
                <Footer />
                <WhatsAppButton />
                <BotpressChat />
              </UIProvider>
            </CartProvider>
          </InitialLoader>
        </AuthProvider>
      </body>
    </html>
  );
}
