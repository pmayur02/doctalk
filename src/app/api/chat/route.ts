import { searchChunks } from "@/lib/documents";
import { buildMessages } from "@/lib/prompt";
import { llm, CHAT_MODEL } from "@/lib/llm";

const MIN_SIMILARITY = Number(process.env.MIN_SIMILARITY ?? 0.3);


const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_ANSWER = "I couldn't find that in the document.";

export async function POST(req: Request) {
  let body: { documentId?: unknown; question?: unknown };
  try { body = await req.json(); } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { documentId, question } = body;
  if (typeof documentId !== "string" || !UUID_RE.test(documentId)) {
    return Response.json({ error: "Invalid documentId" }, { status: 400 });
  }
  if (typeof question !== "string" || !question.trim() || question.length > 1000) {
    return Response.json({ error: "Question must be 1-1000 characters" }, { status: 400 });
  }

  let matches;
  try {
    matches = await searchChunks(documentId, question.trim(), 5)
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Search failed" }, { status: 500 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: object) =>
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      try {
        send({
          type: "sources",
          sources: matches.map((m, i) => ({ n: i + 1, page: m.page, similarity: m.similarity })),
        });

        if (matches.length === 0) {
          send({ type: "delta", text: NO_ANSWER }); // nothing relevant, so skip the LLM entirely
        } else {
          const completion = await llm.chat.completions.create(
            { model: CHAT_MODEL, messages: buildMessages(question, matches), stream: true, temperature: 0.2 },
            { signal: req.signal } // stop paying for tokens if the user disconnects
          );
          for await (const part of completion) {
            const text = part.choices[0]?.delta?.content;
            if (text) send({ type: "delta", text });
          }
        }
        send({ type: "done" });
      } catch (err) {
        console.error("Chat failed:", err);
        send({ type: "error", message: "The model failed to answer. Please try again." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache" },
  });
}