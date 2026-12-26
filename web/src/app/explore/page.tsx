export const metadata = { title: "Jelajah catatan sejawat" };

import { permanentRedirect } from "next/navigation";

export default function ExplorePage() {
  permanentRedirect("/feed");
}
