import type { Metadata } from "next";
import { IndonesiaDominionMapClient } from "@/components/communities/IndonesiaDominionMapClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Peta Dominion FK Indonesia",
  description: "Peta interaktif 12 area dominion dan daftar Fakultas Kedokteran di seluruh Indonesia.",
};

export default function CommunitiesPage() {
  return <IndonesiaDominionMapClient />;
}
