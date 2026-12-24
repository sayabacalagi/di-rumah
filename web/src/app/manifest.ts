import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "di-rumah — Ruang Belajar Sejawat",
    short_name: "di-rumah",
    description:
      "Ruang belajar kedokteran dan komunitas sejawat untuk mahasiswa preklinik dan koas.",
    start_url: "/",
    display: "standalone",
    background_color: "#F4F1EA",
    theme_color: "#254C43",
    orientation: "portrait",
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
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
