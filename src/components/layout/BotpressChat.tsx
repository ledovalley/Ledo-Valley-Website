"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const BASE_URL = "https://vdk-viber-runtime-prod.bot.botpress.host";
const BOT_ID = "b756729c-62e3-41a1-b94e-528dd3299ee9";
const HIDDEN_ON = ["/checkout", "/payment", "/auth", "/verify-email", "/invalid-link"];

declare global {
  interface Window {
    VdkEdgeWebchat?: {
      mount: (config: Record<string, unknown>) => void;
    };
  }
}

export default function BotpressChat() {
  const pathname = usePathname() || "/";
  const initialized = useRef(false);

  const isHidden = HIDDEN_ON.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (isHidden || initialized.current) return;
    initialized.current = true;

    // 1. Inject webchat.css once
    const cssHref = `${BASE_URL}/edge/webchat.css`;
    if (!document.querySelector(`link[href="${cssHref}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = cssHref;
      document.head.appendChild(link);
    }

    // 2. Fetch config & load webchat.js
    const mountWidget = async () => {
      try {
        const res = await fetch(`${BASE_URL}/edge/bots/${BOT_ID}/config`);
        if (!res.ok) return;
        const { webchat } = await res.json();
        if (window.VdkEdgeWebchat?.mount) {
          window.VdkEdgeWebchat.mount({
            ...webchat,
            avatarUrl: `${window.location.origin}/circle_icon.svg`,
            mode: "bubble",
            baseUrl: BASE_URL,
            botId: BOT_ID,
          });
        }
      } catch {
        // Chatbot is optional; fail silently so it never breaks the store
      }
    };

    const jsSrc = `${BASE_URL}/edge/webchat.js`;
    const existingScript = document.querySelector(`script[src="${jsSrc}"]`) as HTMLScriptElement | null;

    if (existingScript && window.VdkEdgeWebchat) {
      mountWidget();
    } else if (!existingScript) {
      const script = document.createElement("script");
      script.src = jsSrc;
      script.async = true;
      script.onload = () => {
        mountWidget();
      };
      document.body.appendChild(script);
    }
  }, [isHidden]);

  return null;
}
