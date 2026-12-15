export type Chunk = { index: number; page: number; content: string };

export function chunkPages(pages: string[], size = 1000, overlap = 200): Chunk[] {
  const chunks: Chunk[] = [];
  pages.forEach((raw, i) => {
    const text = raw.replace(/\s+/g, " ").trim();
    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + size, text.length);
      
      if (end < text.length) {
        const lastStop = text.lastIndexOf(". ", end);
        if (lastStop > start + size / 2) end = lastStop + 1;
      }
      const content = text.slice(start, end).trim();
      if (content) chunks.push({ index: chunks.length, page: i + 1, content });
      if (end >= text.length) break;
      start = end - overlap; 
    }
  });
  return chunks;
}