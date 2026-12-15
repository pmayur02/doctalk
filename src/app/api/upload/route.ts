import { PDFParse } from "pdf-parse";
import { chunkPages } from "@/lib/chunking";
import {saveDocument} from "@/lib/documents";
import {embed} from "@/lib/embedding";

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");


  if (!(file instanceof File)) {
    return Response.json({ error: "No file uploaded" }, { status: 400 });
  }
  if (file.type !== "application/pdf") {
    return Response.json({ error: "Only PDF files are allowed" }, { status: 415 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "File is larger than 10 MB" }, { status: 413 });
  }

  try {

    const buffer = Buffer.from(await file.arrayBuffer());

    const parser = new PDFParse({ data: buffer })

    let pages = await parser.getText();
    let mappedpages = pages.pages.map(page => page.text)

    const chunks = chunkPages(mappedpages);

    if (chunks.length === 0) {
      return Response.json(
        { error: "No text found. It may be a scanned PDF (images only)." },
        { status: 422 }
      );
    }

    const chunk_content = chunks.map(c=>c.content)

    const embeddings = await embed(chunk_content);

    const docId = await saveDocument(file.name, chunks, embeddings)

    return Response.json({ docId, name: file.name, pages: mappedpages, chunks: chunks.length, preview: chunks.slice(0, 3) });
  } catch (err) {
    console.error("Upload failed:", err);
    return Response.json({ error: "Could not read this PDF" }, { status: 400 });
  }
}  
