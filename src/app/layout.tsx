import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import Providers from "@/components/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sistem Manajemen Properti",
  description: "Sistem manajemen properti untuk kost, villa, guest house, dan kontrakan",
  keywords: ["properti", "manajemen", "kost", "villa", "guest house", "kontrakan"],
  authors: [{ name: "Property Management Team" }],
  icons: {
    icon: "/logo.svg",
    shortcut: "/logo.svg",
    apple: "/logo.svg",
  },
  openGraph: {
    title: "Sistem Manajemen Properti",
    description: "Sistem manajemen properti lengkap dengan dashboard admin dan owner",
    url: "/",
    siteName: "Property Management",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sistem Manajemen Properti",
    description: "Sistem manajemen properti lengkap dengan dashboard admin dan owner",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <Providers>
          {children}
          <Toaster />
          <SonnerToaster position="top-right" richColors closeButton />
        </Providers>
      </body>
    </html>
  );
}
