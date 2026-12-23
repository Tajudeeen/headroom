import type { Metadata } from "next";
import SiteAnalytics from "./site-analytics";
import "./tailwind.css";
import "../styles.css";

export const metadata: Metadata = {
  title: { default: "Headroom · Stellar treasury", template: "Headroom · %s" },
  description: "Plan USDC payments and see what you can put into savings.",
  icons: { icon: "/brand.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
