import type { Metadata, Viewport } from "next";
import "./globals.css";
import WalletContextProvider from "@/components/ui/WalletProvider";
import Navbar from "@/components/ui/Navbar";

export const metadata: Metadata = {
  title: "AnyPay — Pay With Any Token",
  description:
    "Price in any currency, get paid in USDC, accept any Solana token. Gasless, instant, global.",
  openGraph: {
    title: "AnyPay — Pay With Any Token",
    description:
      "Price in any currency, get paid in USDC, accept any Solana token.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0d1217",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
      </head>
      <body className="min-h-screen antialiased">
        <WalletContextProvider>
          <Navbar />
          {children}
        </WalletContextProvider>
      </body>
    </html>
  );
}
