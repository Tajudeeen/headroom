import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Workspace from "../workspace";

const screens = {
  try: "Practice with sample USDC",
  overview: "Overview",
  savings: "Savings",
  payments: "Payments",
  simulator: "Simulator",
  activity: "Activity",
  settings: "Settings",
  escrow: "Escrow",
  wallet: "Wallet",
} as const;

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(screens).map((screen) => ({ screen }));
}

type Props = { params: Promise<{ screen: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { screen } = await params;
  return { title: screens[screen as keyof typeof screens] };
}

export default async function ScreenPage({ params }: Props) {
  const { screen } = await params;
  if (!Object.hasOwn(screens, screen)) notFound();
  return <Workspace screen={screen} />;
}
