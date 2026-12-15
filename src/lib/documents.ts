import "server-only";
import {supabase} from "@/lib/supabase";
import type { Chunk } from "@/lib/chunking";
import {embed} from "@/lib/embedding"
import { quantize_embeddings } from "@huggingface/transformers";

export async function saveDocument(name:string, chunks:Chunk[], embeddings:number[][]) {
    const {data:document, error} = await supabase.from("documents").insert({name}).select("id").single();

    if(error){
        throw new Error(`Insert document failed: ${error.message}`)
    }

 const rows = chunks.map((c, i) => ({
    document_id: document.id,
    chunk_index: c.index,
    page: c.page,
    content: c.content,
    embedding: embeddings[i],
  }));

     // insert in batches; if anything fails, delete the document (cascade removes its chunks)
  for (let i = 0; i < rows.length; i += 100) {
    const { error: chunkErr } = await supabase.from("chunks").insert(rows.slice(i, i + 100));
    if (chunkErr) {
      await supabase.from("documents").delete().eq("id", document.id);
      throw new Error(`Insert chunks failed: ${chunkErr.message}`);
    }
  }
    return document.id as string;
    
}

export type MatchedChunk = {
    id: number;
    chunk_index: number;
    page: number;
    content: string;
    similarity:number;
}

export async function searchChunks(documentId:string, question:string, k=5) {
    const [queryEmbedding] = await embed([question]);
    
    const {data, error} = await supabase.rpc("match_chunks", {
        query_embedding : queryEmbedding,
        doc_id: documentId,
        match_count: k
    })

    if(error){
        throw new Error(`Search failed: ${error?.message}`)
    }

    return data;
}
