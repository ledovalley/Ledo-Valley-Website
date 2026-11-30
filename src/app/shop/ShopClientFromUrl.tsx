"use client";

import type { ComponentProps } from "react";
import { useSearchParams } from "next/navigation";
import ShopClient from "./ShopClient";

/**
 * Reads ?teaType= and ?q= from the address and passes them to the shop.
 * Keyed on them, so following a "Green Tea" link while already on /shop
 * resets the filters to match (before, only the banner changed).
 */
export default function ShopClientFromUrl(
  props: Omit<ComponentProps<typeof ShopClient>, "urlTeaType" | "urlQuery">
) {
  const searchParams = useSearchParams();
  const teaType = searchParams.get("teaType");
  const q = searchParams.get("q") || searchParams.get("search") || "";
  return <ShopClient key={`${teaType ?? ""}|${q}`} {...props} urlTeaType={teaType} urlQuery={q} />;
}
