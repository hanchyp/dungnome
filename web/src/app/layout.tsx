import type { Metadata } from "next";
import { JetBrains_Mono, Press_Start_2P } from "next/font/google";
import { WalletProvider } from "@/components/WalletProvider";
import "./globals.css";

// Font judul bergaya pixel + font mono yang nyaman dibaca untuk teks & kode.
const pressStart = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--font-press-start" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

export const metadata: Metadata = {
  title: "Dungnome: every floor is a realm you deploy",
  description: "A pixel-art dungeon that teaches Gno. Deploy your own realm on each floor; the chain tests your code.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${pressStart.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}
