-- Additive, nullable fields. Existing owner policies on flashcards apply unchanged.
set local lock_timeout = '4s';
alter table public.flashcards
  add column memo_origin jsonb,
  add column memo_history jsonb,
  add constraint memo_source_coordinates check (
    memo_origin is null or (
      jsonb_typeof(memo_origin) = 'object'
      and memo_origin ?& array['bookId','startWord','endWord']
      and memo_origin - array['bookId','startWord','endWord','textHash'] = '{}'::jsonb
      and octet_length(memo_origin::text) <= 1024
    )
  ),
  add constraint memo_history_window check (
    memo_history is null or (
      jsonb_typeof(memo_history) = 'array'
      and jsonb_array_length(memo_history) between 1 and 128
      and octet_length(memo_history::text) <= 65536
    )
  );
notify pgrst, 'reload schema';
