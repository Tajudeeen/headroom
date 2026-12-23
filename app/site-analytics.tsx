"use client";

import { usePathname } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";

export default function SiteAnalytics() {
  const path = usePathname();
  if (!path || path.replace(/\/$/, "") === "/try") return null;
  return <Analytics />;
}
