import "server-only";
import {pipeline,FeatureExtractionPipeline} from "@huggingface/transformers";

const MODEL = process.env.EMBEDDING_MODEL

const g = globalThis as unknown as {
    embedder?:
    Promise<FeatureExtractionPipeline> };
    function getEmbedder(){
        g.embedder ??= pipeline("feature-extraction", MODEL, {dtype:"fp32"});
        return g.embedder
}

export async function embed(texts:string[]):Promise<number[][]>{
    const embedder = await getEmbedder();
    const out:number[][]=[]
    for (let i = 0; i < texts.length; i += 32) {          // small batches keep memory steady
    const batch = texts.slice(i, i + 32);
    const tensor = await embedder(batch, { pooling: "mean", normalize: true });
    out.push(...(tensor.tolist() as number[][]));
  }
  return out;
}