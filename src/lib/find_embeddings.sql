create index on chunks(document_id);

create or replace function match_chunks(
    query_embedding vector(384),
    doc_id uuid,
    match_count int default 5
)
returns table (
    id bigint,
    chunk_index int,
    page int,
    content text,
    similarty float
)
language sql stable
set search_path = public, extensions as $$
    select c.id, c.chunk_index, c.page, c.content,
    1 - (c.embedding <=> query_embedding) as similarity from chunks c
    where c.document_id = doc_id
    order by c.embedding <=>
    query_embedding limit match_count
    
    $$;