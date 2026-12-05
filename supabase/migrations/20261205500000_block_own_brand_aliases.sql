-- Competitors may not be given a name or alias that is almost the same as the tracked brand's.

-- Lower case, no accents, spacing or punctuation.
create or replace function public.plain_name_key(value text) returns text
language sql immutable set search_path = public as $$
  select public.brand_key(normalize(regexp_replace(normalize(coalesce(value, ''), NFKD), '[̀-ͯ]', '', 'g'), NFKC))
$$;

-- The same, also without a web address ending or a company ending such as "Sdn Bhd" or "Ltd".
create or replace function public.core_name_key(value text) returns text
language plpgsql immutable set search_path = public as $$
declare v text := btrim(lower(normalize(coalesce(value, ''), NFKC))); previous text;
begin
  v := regexp_replace(v, '^(https?://)?(www\.)?([^\s/]+?)\.(com|net|org|co|my|cn|hk|tw|sg|io|ai|biz|info)(\.(my|cn|hk|tw|sg|au|uk|jp))?/?$', '\3');
  loop
    previous := v;
    v := regexp_replace(v, '[\s,.(]+(sendirian\s+berhad|sdn\.?\s*bhd|sdn|bhd|berhad|pte\.?\s*ltd|co\.?,?\s*ltd|ltd|limited|inc|incorporated|llc|llp|plc|corp|corporation|gmbh|company|co)[\s.)]*$', '');
    v := regexp_replace(v, '(股份有限公司|有限责任公司|有限公司)$', '');
    exit when v = previous;
  end loop;
  return coalesce(nullif(public.plain_name_key(v), ''), public.plain_name_key(value));
end;
$$;

-- Equal, or one character apart (added, missing, changed or two swapped). The one-character rule
-- applies only to Latin names of five or more characters, and never to a difference in numbers.
create or replace function public.keys_almost_equal(a text, b text) returns boolean
language plpgsql immutable set search_path = public as $$
declare longer text; shorter text; i integer := 0;
begin
  if a = '' or b = '' then return false; end if;
  if a = b then return true; end if;
  if length(a) >= length(b) then longer := a; shorter := b; else longer := b; shorter := a; end if;
  if length(longer) < 5 or length(shorter) < 4 or length(longer) - length(shorter) > 1 then return false; end if;
  if longer !~ '^[a-z0-9ß-ɏ]+$' or shorter !~ '^[a-z0-9ß-ɏ]+$' then return false; end if;
  if regexp_replace(longer, '[0-9]', '', 'g') = regexp_replace(shorter, '[0-9]', '', 'g') then return false; end if;
  while i < length(shorter) and substr(longer, i + 1, 1) = substr(shorter, i + 1, 1) loop i := i + 1; end loop;
  if length(longer) > length(shorter) then return substr(longer, i + 2) = substr(shorter, i + 1); end if;
  return substr(longer, i + 2) = substr(shorter, i + 2)
    or (substr(longer, i + 1, 1) = substr(shorter, i + 2, 1) and substr(longer, i + 2, 1) = substr(shorter, i + 1, 1)
        and substr(longer, i + 3) = substr(shorter, i + 3));
end;
$$;

-- True when two names differ in a word of one or two characters, such as an initial:
-- "Dr D Clinic" and "Dr K Clinic" are different businesses, not a misspelling.
create or replace function public.initials_differ(a text, b text) returns boolean
language sql immutable set search_path = public as $$
  with w as (
    select regexp_split_to_array(btrim(regexp_replace(lower(normalize(coalesce(a, ''), NFKC)), '[\s.,_/()&''-]+', ' ', 'g')), ' ') as x,
           regexp_split_to_array(btrim(regexp_replace(lower(normalize(coalesce(b, ''), NFKC)), '[\s.,_/()&''-]+', ' ', 'g')), ' ') as y)
  select cardinality(x) = cardinality(y)
     and exists (select 1 from generate_subscripts(x, 1) i where x[i] <> y[i] and greatest(length(x[i]), length(y[i])) <= 2)
  from w
$$;

create or replace function public.names_almost_identical(a text, b text) returns boolean
language sql immutable set search_path = public as $$
  select case
    when (public.plain_name_key(a) <> '' and public.plain_name_key(a) = public.plain_name_key(b))
      or (public.core_name_key(a) <> '' and public.core_name_key(a) = public.core_name_key(b)) then true
    when public.initials_differ(a, b) then false
    else public.keys_almost_equal(public.plain_name_key(a), public.plain_name_key(b))
      or public.keys_almost_equal(public.core_name_key(a), public.core_name_key(b))
  end
$$;

-- The tracked brand's name or alias that a value is almost the same as, or null.
create or replace function public.own_brand_match(p_project_id uuid, p_value text) returns text
language sql stable set search_path = public as $$
  select own.name from (
    select brand_name as name from public.projects where id = p_project_id
    union all select unnest(brand_terms) from public.projects where id = p_project_id
    union all select canonical_name from public.brand_registry where project_id = p_project_id and is_tracked_brand
    union all select unnest(aliases) from public.brand_registry where project_id = p_project_id and is_tracked_brand
  ) own
  where public.names_almost_identical(p_value, own.name)
  limit 1
$$;

-- Only names being added are checked, so unrelated edits to older entries still save.
create or replace function public.refuse_own_brand_names() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_brand text; v_added text[]; v_value text; v_match text; v_old jsonb := '{}';
begin
  if tg_op = 'UPDATE' then v_old := to_jsonb(old); end if;
  if tg_table_name = 'brand_registry' then
    if new.is_tracked_brand then return new; end if;
    v_brand := new.canonical_name;
    v_added := array(select unnest(array[new.canonical_name] || coalesce(new.aliases, '{}'))
                     except select jsonb_array_elements_text(coalesce(v_old->'aliases', '[]'))
                     except select v_old->>'canonical_name' where v_old ? 'canonical_name');
  else
    if new.role <> 'competitor' then return new; end if;
    select canonical_name into v_brand from public.brand_registry where id = new.brand_id;
    v_added := array(select unnest(coalesce(new.aliases, '{}'))
                     except select jsonb_array_elements_text(coalesce(v_old->'aliases', '[]')));
  end if;
  foreach v_value in array v_added loop
    v_match := public.own_brand_match(new.project_id, v_value);
    if v_match is not null then
      raise exception '%: "%" is almost the same as your own brand name "%", so a competitor cannot use it.', v_brand, v_value, v_match;
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function public.refuse_own_brand_names() from public, anon, authenticated;

drop trigger if exists refuse_own_brand_names_row on public.brand_registry;
create trigger refuse_own_brand_names_row before insert or update of canonical_name, aliases on public.brand_registry
  for each row execute function public.refuse_own_brand_names();
drop trigger if exists refuse_own_brand_names_row on public.category_brand_assignments;
create trigger refuse_own_brand_names_row before insert or update of aliases on public.category_brand_assignments
  for each row execute function public.refuse_own_brand_names();
