import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ulo",
    short_name: "Ulo",
    description: "Grina staff home",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f4faf6",
    theme_color: "#1A9A3C",
    icons: [
      { src: "/brand/ulo-app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/ulo-app-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
