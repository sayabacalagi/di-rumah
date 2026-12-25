import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireCompleteProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("handle, display_name, education_stage, academic_affiliation")
    .eq("id", user.id)
    .maybeSingle();

  const affiliation = (profile?.academic_affiliation ?? "").trim();
  const isIncomplete = !affiliation || affiliation.toLowerCase() === "lainnya";

  if (isIncomplete) {
    redirect("/auth?mode=complete-profile");
  }

  return { user, profile };
}
