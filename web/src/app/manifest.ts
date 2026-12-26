import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "di-rumah — Ruang Belajar Kedokteran",
    short_name: "di-rumah",
    description:
      "Belajar bareng, tumbuh bareng, tanpa harus selalu terlihat sempurna. Ruang belajar kedokteran untuk mahasiswa preklinik dan koas.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F4F1EA",
    theme_color: "#254C43",
    lang: "id",
    icons: [
      {
        src: "/seya-icon.png?v=seya5",
        sizes: "256x256",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/seya-apple-icon.png?v=seya5",
        sizes: "256x256",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
