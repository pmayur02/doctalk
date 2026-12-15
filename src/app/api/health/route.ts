import { supabase } from "@/lib/supabase";

export async function GET() {
  const { count, error } = await supabase
    .from("documents")
    .select("*", { count: "exact", head: true });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ message: "DocTalk is alive", documents: count });
}