import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spacegram — One universe. Every conversation.",
  description: "A unified space for messaging, communities and the open social web.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
