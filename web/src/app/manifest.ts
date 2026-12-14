import type { MetadataRoute } from "next";

// Web app manifest: name, colors and icons when the game is installed or pinned.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Dungnome",
    short_name: "Dungnome",
    description: "A pixel-art dungeon that teaches Gno. Every floor is a realm you deploy.",
    start_url: "/",
    display: "standalone",
    background_color: "#1a1c2c",
    theme_color: "#1a1c2c",
    icons: [
      { src: "/favicon.ico", sizes: "any", type: "image/x-icon" },
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "192x192", type: "image/png" },
    ],
  };
}
