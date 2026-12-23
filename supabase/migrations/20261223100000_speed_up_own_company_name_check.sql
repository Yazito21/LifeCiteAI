-- Creating a project with hundreds of competitors timed out ("canceling statement due to statement timeout"):
-- every competitor name and alias was compared with every name of the tracked company by recomputing the same
-- text keys each time (about 6 s for 351 competitors, over the 8 s limit once the company has many aliases).
-- Same rules, computed once: the tracked company's keys are cached for the transaction, the candidate's keys are
-- computed once per value, and the pure boolean checks are reordered (cheap key checks before initials_differ).

create or replace function public.names_almost_identical(a text, b text)
returns boolean language plpgsql immutable set search_path to 'public' as $$
declare pa text := public.plain_name_key(a); pb text := public.plain_name_key(b); ca text; cb text;
begin
  if pa <> '' and pa = pb then return true; end if;
  ca := public.core_name_key(a); cb := public.core_name_key(b);
  if ca <> '' and ca = cb then return true; end if;
  if not (public.keys_almost_equal(pa, pb) or public.keys_almost_equal(ca, cb)) then return false; end if;
  return not public.initials_differ(a, b);
end $$;

create or replace function public.own_company_match(p_project_id uuid, p_value text)
returns text language plpgsql volatile set search_path to 'public' as $$
declare
  v_names text[]; v_sig text; v_cached text; v_keys jsonb; v_pa text; v_ca text; r record;
begin
  select coalesce(array_agg(s.n order by s.n), '{}') into v_names from (
    select company_name as n from public.projects where id = p_project_id
    union select unnest(company_terms) from public.projects where id = p_project_id
    union select canonical_name from public.company_registry where project_id = p_project_id and is_tracked_company
    union select unnest(aliases) from public.company_registry where project_id = p_project_id and is_tracked_company
  ) s where s.n is not null;
  if cardinality(v_names) = 0 then return null; end if;

  -- Keys of the company's own names, cached for this transaction and keyed by the names themselves.
  v_sig := 'own_keys.k' || md5(array_to_string(v_names, E'\u001f'));
  v_cached := current_setting(v_sig, true);
  if v_cached is null or v_cached = '' then
    select jsonb_agg(jsonb_build_object('n', n, 'p', public.plain_name_key(n), 'c', public.core_name_key(n)))
      into v_keys from unnest(v_names) n;
    perform set_config(v_sig, v_keys::text, true);
  else
    v_keys := v_cached::jsonb;
  end if;

  v_pa := public.plain_name_key(p_value);
  v_ca := public.core_name_key(p_value);
  for r in select e->>'n' as n, e->>'p' as p, e->>'c' as c from jsonb_array_elements(v_keys) e loop
    if (v_pa <> '' and v_pa = r.p) or (v_ca <> '' and v_ca = r.c) then return r.n; end if;
    if (public.keys_almost_equal(v_pa, r.p) or public.keys_almost_equal(v_ca, r.c))
       and not public.initials_differ(p_value, r.n) then
      return r.n;
    end if;
  end loop;
  return null;
end $$;
