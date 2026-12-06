-- One tracking run per project, day and answer engine (it was one per project and day, which only worked with a single engine).
alter table public.tracking_run_daily_claims add column if not exists provider text not null default 'chatgpt';
alter table public.tracking_run_daily_claims drop constraint if exists tracking_run_daily_claims_pkey;
alter table public.tracking_run_daily_claims add constraint tracking_run_daily_claims_pkey primary key (project_id, run_date, provider);

-- A saved batch remembers its engine so a resumed batch keeps using it.
alter table public.tracking_batches add column if not exists provider text not null default 'chatgpt';

drop function if exists public.claim_daily_tracking_run(uuid, uuid, uuid, integer);
create or replace function public.claim_daily_tracking_run(p_project_id uuid, p_started_by uuid, p_run_id uuid, p_total_prompts integer, p_provider text default 'chatgpt')
 returns table(claimed boolean, run_id uuid, status text, started_at timestamp with time zone, run_date date)
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare
  v_date date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
  v_inserted_run_id uuid;
  v_existing_run_id uuid;
  v_existing_started_at timestamptz;
  v_existing_status text;
begin
  if p_total_prompts is null or p_total_prompts < 1 then
    raise exception 'p_total_prompts must be positive';
  end if;

  insert into public.tracking_runs (id, project_id, started_by, provider, status, total_prompts, completed_prompts, failed_prompts, started_at)
  values (p_run_id, p_project_id, p_started_by, p_provider, 'running', p_total_prompts, 0, 0, now());

  insert into public.tracking_run_daily_claims (project_id, run_date, run_id, started_by, provider)
  values (p_project_id, v_date, p_run_id, p_started_by, p_provider)
  on conflict on constraint tracking_run_daily_claims_pkey do nothing
  returning tracking_run_daily_claims.run_id into v_inserted_run_id;

  if v_inserted_run_id is not null then
    return query select true, p_run_id, 'running'::text, now(), v_date;
    return;
  end if;

  delete from public.tracking_runs where id = p_run_id;

  select c.run_id, c.created_at, tr.status
    into v_existing_run_id, v_existing_started_at, v_existing_status
  from public.tracking_run_daily_claims c
  left join public.tracking_runs tr on tr.id = c.run_id
  where c.project_id = p_project_id and c.run_date = v_date and c.provider = p_provider;

  return query select false, v_existing_run_id, coalesce(v_existing_status, 'unknown'), v_existing_started_at, v_date;
end;
$function$;
revoke all on function public.claim_daily_tracking_run(uuid, uuid, uuid, integer, text) from public, anon, authenticated;
grant execute on function public.claim_daily_tracking_run(uuid, uuid, uuid, integer, text) to service_role;
