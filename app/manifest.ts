import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "GLOBAL NET FUND",
    short_name: "GNF",
    description: "Community savings, clear member tools, and direct support.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    background_color: "#f8f7f3",
    theme_color: "#102e42",
    orientation: "portrait-primary",
    categories: ["finance", "business"],
    icons: [
      { src: "/gnf-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/gnf-icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
