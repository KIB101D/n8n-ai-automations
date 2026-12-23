import "@fontsource-variable/golos-text";
import type { Metadata, Viewport } from "next";
import "./globals.css";

const title = "AI-агент розбирає заявку";
const description = "Віддайте агенту заявку і подивіться, що він перевірить, як складеться бал і що отримає менеджер.";

export const metadata: Metadata = { title, description, openGraph: { title, description, type: "website", locale: "uk_UA" } };
export const viewport: Viewport = { themeColor: "#e6ebee" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk">
      <body>{children}</body>
    </html>
  );
}
