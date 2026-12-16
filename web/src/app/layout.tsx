import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Press_Start_2P } from "next/font/google";
import { WalletProvider } from "@/components/WalletProvider";
import "./globals.css";
import { AudioBoot } from "@/components/Sound";
import { NetworkGate } from "@/components/NetworkGate";

// Pixel-style title font + a readable mono font for text and code.
const pressStart = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--font-press-start" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

const description =
  "A pixel-art dungeon that teaches Gno. Deploy your own realm on each floor; the chain tests your code.";

// Absolute base for the social images. NEXT_PUBLIC_SITE_URL wins (set it for a
// custom domain); on Vercel the production domain is used automatically.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Dungnome",
  title: {
    default: "Dungnome: every floor is a realm you deploy",
    template: "%s · Dungnome",
  },
  description,
  keywords: ["Gno", "Gno.land", "learn Gno", "realm", "pixel art", "dungeon", "smart contracts", "web3 game"],
  openGraph: {
    type: "website",
    siteName: "Dungnome",
    title: "Dungnome: every floor is a realm you deploy",
    description,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Dungnome: every floor is a realm you deploy",
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#1a1c2c",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${pressStart.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AudioBoot />
        <NetworkGate>
          <WalletProvider>{children}</WalletProvider>
        </NetworkGate>
      </body>
    </html>
  );
}
