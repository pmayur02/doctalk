import { DocTalk } from "@/components/Doctalk";
 
// Stays a Server Component; it just renders the interactive client part.
export default function Home() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="mb-6 text-2xl font-bold">DocTalk</h1>
      <DocTalk />
    </main>
  );
}
 