-- Brand registry keys keep letters of every language.
-- Previously only a-z and 0-9 were kept, so "百度 AI" and "腾讯 AI" were both "ai" and "Nestlé" was "nestl".
-- Must agree with normaliseBrandKey() (lib/brand-registry.ts) and brandKey() (visibility-tracking/brand-key.ts).
-- Apply before releasing the matching application code, so a brand import cannot create duplicates.

create or replace function public.brand_key(value text) returns text
language sql immutable set search_path = public as $$
  select regexp_replace(
    replace(lower(regexp_replace(normalize(coalesce(value, ''), NFKC), '^\s+|\s+$', '', 'g')), '&', ' and '),
    '[\u0001-\u002f\u003a-\u0040\u005b-\u0060\u007b-\u00bf\u00d7\u00f7\u037e\u0387\u0589\u058a\u05be\u05c0\u05c3\u05f3\u05f4\u060c\u061b\u061f\u066a-\u066d\u06d4\u0964\u0965\u0e4f\u0e5a\u0e5b\u104a\u104b\u1680\u17d4-\u17da\u180e\u2000-\u2bff\u2e00-\u2e7f\u3000-\u3004\u3008-\u303f\u30a0\u30fb\ufe10-\ufe6f\ufeff\uff00-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65]+',
    '', 'g')
$$;

-- Re-key only brands whose key changes and does not clash with another brand of the same project.
with computed as (
  select id, project_id, normalized_key, public.brand_key(canonical_name) as new_key
  from public.brand_registry
),
safe as (
  select c.id, c.new_key
  from computed c
  where c.new_key <> '' and c.new_key <> c.normalized_key
    and not exists (
      select 1 from computed o
      where o.project_id = c.project_id and o.id <> c.id
        and (o.normalized_key = c.new_key or o.new_key = c.new_key))
)
update public.brand_registry b
set normalized_key = safe.new_key
from safe
where b.id = safe.id;

do $$
declare v_left int;
begin
  select count(*) into v_left from public.brand_registry
  where public.brand_key(canonical_name) not in ('', normalized_key);
  raise notice 'Brands left on their old key (renamed or clashing, review by hand): %', v_left;
end $$;
