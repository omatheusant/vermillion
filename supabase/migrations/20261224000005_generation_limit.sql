alter table public.character_details
  drop constraint character_details_generation_check,
  add constraint character_details_generation_check check (generation between 1 and 12);
