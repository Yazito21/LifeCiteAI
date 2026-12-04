-- Removes the Third-party Mentions feature: its table, staged rows, readers and the
-- parts of the replacement functions that carried it. Permanently deletes that data.
do $migration$
declare
  v_def text;

  v_from integer;
  v_until integer;
  r record;
begin
  -- Candidate staging: stop accepting the table key.
  v_def := replace(pg_get_functiondef('public.stage_tracking_candidate_rows(uuid,text,jsonb)'::regprocedure), E'\r', '');
  v_def := regexp_replace(v_def, E'\n[ \t]*''third_party_mentions'',', '', 'g');
  if v_def ilike '%third_party%' then raise exception 'staging function still refers to third-party mentions'; end if;
  execute v_def;

  -- Candidate validation: drop the response and brand reference checks for those rows.
  v_def := replace(pg_get_functiondef('public.validate_tracking_run_candidate(uuid)'::regprocedure), E'\r', '');
  v_def := replace(v_def, ', ''third_party_mentions'')', ')');
  v_from := strpos(v_def, E'    union all\n    select associated.brand_id');
  v_until := strpos(v_def, 's.table_key = ''third_party_mentions''');
  if v_from = 0 or v_until < v_from then raise exception 'validation brand-reference block not found'; end if;
  v_def := rtrim(substr(v_def, 1, v_from - 1), E' \n') || substr(v_def, v_until + length('s.table_key = ''third_party_mentions'''));
  if v_def ilike '%third_party%' then raise exception 'validation function still refers to third-party mentions'; end if;
  execute v_def;

  -- Replacement preview and promotion: cut each block up to the statement that follows it.
  for r in
    select * from (values
      (1, 'public.preview_tracking_run_replacement(uuid)', '''third_party_mentions'', (', '''legacy_citations_in_scope'''),
      (2, 'public.promote_tracking_run_candidate(uuid,uuid)', '''third_party_mentions'', (', '''citations'', ('),
      (3, 'public.promote_tracking_run_candidate(uuid,uuid)', 'delete from public.third_party_mentions', 'delete from public.citation_occurrences'),
      (4, 'public.promote_tracking_run_candidate(uuid,uuid)', 'insert into public.third_party_mentions', 'insert into public.category_brand_observations')
    ) as t(step, fn, first_text, next_text) order by step
  loop
    v_def := replace(pg_get_functiondef(r.fn::regprocedure), E'\r', '');
    v_from := strpos(v_def, r.first_text);
    if v_from = 0 then raise exception 'step %: block not found in %', r.step, r.fn; end if;
    v_until := strpos(substr(v_def, v_from), r.next_text);
    if v_until = 0 then raise exception 'step %: following statement not found in %', r.step, r.fn; end if;
    execute substr(v_def, 1, v_from - 1) || substr(v_def, v_from + v_until - 1);
  end loop;

  if exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace
             and p.proname in ('preview_tracking_run_replacement', 'promote_tracking_run_candidate')
             and p.prosrc ilike '%third_party%') then
    raise exception 'replacement functions still refer to third-party mentions';
  end if;
end $migration$;

drop function if exists public.get_third_party_mentions(uuid, date, date, text, text[], text);
drop function if exists public.build_profound_third_party_mentions(uuid, date, date);

delete from public.tracking_run_candidate_rows where table_key = 'third_party_mentions';
alter table public.tracking_run_candidate_rows drop constraint if exists tracking_run_candidate_rows_table_key_check;
alter table public.tracking_run_candidate_rows add constraint tracking_run_candidate_rows_table_key_check
  check (table_key in ('citations', 'citation_occurrences', 'response_brand_evidence',
    'category_brand_observations', 'visibility_daily', 'competitors', 'direct_competitor_observations'));

drop table if exists public.third_party_mentions;
