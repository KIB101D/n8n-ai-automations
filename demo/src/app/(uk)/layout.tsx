import type { Viewport } from "next";
import { Shell, pageMetadata } from "@/components/shell";

export const metadata = pageMetadata("uk");
export const viewport: Viewport = { themeColor: "#e6ebee" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell lang="uk">{children}</Shell>;
}
