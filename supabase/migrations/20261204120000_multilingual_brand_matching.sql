-- Multilingual brand-name matching.
-- Builds the same regular expression as aliasPatternSource() in
-- supabase/functions/visibility-tracking/brand-matching.ts. Change both together.
--
-- Only the pattern builder changes; callers keep applying the pattern to the stored text.
-- Note: any competitor recompute that runs after this migration rewrites that project's
-- competitor metrics with the new rules, including past dates.

create or replace function public.brand_term_variants(term text) returns text[]
language plpgsql immutable set search_path = public as $fn$
declare
  c_unspaced constant text := '\u0e00-\u0e4e\u0e50-\u0e59\u0e80-\u0eff\u0f00-\u0fff\u1000-\u1049\u1050-\u109f\u1780-\u17d3\u17e0-\u17e9\u3005-\u3007\u3040-\u309f\u30a1-\u30fa\u30fc-\u30ff\u31f0-\u31ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff66-\uff9f';
  c_hangul constant text := '\u1100-\u11ff\u3130-\u318f\uac00-\ud7af';
  c_arabic constant text := '\u0620-\u065f\u066e-\u06d3\u06d5-\u06ff\u0750-\u077f';
  c_hebrew constant text := '\u0591-\u05bd\u05d0-\u05ea';
  c_indic constant text := '\u0900-\u0963\u0966-\u0dff';
  c_latin constant text := '[A-Za-z\u00c0-\u024f\u1e00-\u1eff]';
  v_other text;
  v_out text[] := array[term];
  v_match text[];
  v_part text;
  v_latin text[] := '{}';
  v_foreign text[] := '{}';
  v_asian text;
begin
  v_other := '[' || c_unspaced || c_hangul || c_arabic || c_hebrew || c_indic || '\u0400-\u052f]';
  v_match := regexp_match(term, '^([^()]*[^()\s])\s*\(([^()]+)\)$');
  if v_match is not null then
    foreach v_part in array array[btrim(v_match[1]), btrim(v_match[2])] loop
      if v_part ~ c_latin and v_part !~ v_other then v_latin := v_latin || v_part; end if;
      if v_part ~ v_other and v_part !~ c_latin then v_foreign := v_foreign || v_part; end if;
    end loop;
    if cardinality(v_latin) = 1 and cardinality(v_foreign) = 1 then
      v_out := v_out || v_latin[1];
      -- Two-character bracketed text is too often a place name.
      if char_length(v_foreign[1]) >= 3 then v_out := v_out || v_foreign[1]; end if;
    end if;
    return v_out;
  end if;
  v_asian := '[' || c_unspaced || c_hangul || ']+';
  v_match := coalesce(
    regexp_match(term, '^([A-Za-z0-9][A-Za-z0-9 .&''-]*)\s*' || v_asian || '$'),
    regexp_match(term, '^' || v_asian || '\s*([A-Za-z0-9][A-Za-z0-9 .&''-]*)$'));
  v_part := btrim(v_match[1]);
  if char_length(v_part) >= 2 and v_part ~ '[A-Za-z]' and lower(v_part) <> 'ai' then
    v_out := v_out || v_part;
  end if;
  return v_out;
end
$fn$;

create or replace function public.brand_char_pattern(ch text) returns text
language plpgsql immutable set search_path = public as $fn$
declare
  v_lower text;
  v_base text;
  v_code int;
begin
  if ch ~ '^[A-Za-z0-9]$' then
    v_lower := lower(ch);
    v_code := ascii(v_lower) + 65248;
    if v_lower ~ '^[a-z]$' then
      return '[' || v_lower || chr(v_code) || chr(ascii(upper(v_lower)) + 65248) || ']';
    end if;
    return '[' || v_lower || chr(v_code) || ']';
  end if;
  case ch
    when 'ø', 'Ø' then return '[øo]';
    when 'ł', 'Ł' then return '[łl]';
    when 'đ', 'Đ' then return '[đd]';
    when 'ß' then return '(?:ß|ss)';
    when 'æ', 'Æ' then return '(?:æ|ae)';
    when 'œ', 'Œ' then return '(?:œ|oe)';
    when 'ё', 'Ё' then return '(?:ё|е)';
    when 'İ' then return '[İi]';
    else null;
  end case;
  v_base := normalize(ch, NFD);
  if char_length(v_base) > 1 and v_base ~ '^[A-Za-z][\u0300-\u036f]+$' then
    return '(?:' || ch || '|' || public.brand_char_pattern(left(v_base, 1)) || '[\u0300-\u036f]*)';
  end if;
  return ch;
end
$fn$;

create or replace function public.alias_match_pattern(terms text[]) returns text
language plpgsql immutable set search_path = public as $fn$
declare
  c_separator constant text := '[\u0001-\u002f\u003a-\u0040\u005b-\u0060\u007b-\u00bf\u00d7\u00f7\u037e\u0387\u0589\u058a\u05be\u05c0\u05c3\u05f3\u05f4\u060c\u061b\u061f\u066a-\u066d\u06d4\u0964\u0965\u0e4f\u0e5a\u0e5b\u104a\u104b\u1680\u17d4-\u17da\u180e\u2000-\u2bff\u2e00-\u2e7f\u3000-\u3004\u3008-\u303f\u30a0\u30fb\ufe10-\ufe6f\ufeff\uff00-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65]';
  c_spaced constant text := '0-9A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u024f\u0300-\u036f\u0370-\u037d\u037f-\u0386\u0388-\u03ff\u0400-\u052f\u0531-\u0556\u0561-\u0587\u10a0-\u10ff\u1200-\u135a\u1e00-\u1fff\uff10-\uff19\uff21-\uff3a\uff41-\uff5a';
  c_indic constant text := '\u0900-\u0963\u0966-\u0dff';
  c_hangul constant text := '\u1100-\u11ff\u3130-\u318f\uac00-\ud7af';
  c_arabic constant text := '\u0620-\u065f\u066e-\u06d3\u06d5-\u06ff\u0750-\u077f';
  c_hebrew constant text := '\u0591-\u05bd\u05d0-\u05ea';
  c_unspaced constant text := '\u0e00-\u0e4e\u0e50-\u0e59\u0e80-\u0eff\u0f00-\u0fff\u1000-\u1049\u1050-\u109f\u1780-\u17d3\u17e0-\u17e9\u3005-\u3007\u3040-\u309f\u30a1-\u30fa\u30fc-\u30ff\u31f0-\u31ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff66-\uff9f';
  v_row record;
  v_result text;
  v_start text;
  v_end text;
  v_bodies text;
begin
  for v_row in
    with names as (
      select distinct v.name
      from unnest(terms) t
      cross join lateral (select regexp_replace(normalize(t, NFKC), '^\s+|\s+$', '', 'g') as clean) c
      cross join lateral (select regexp_replace(x, '^\s+|\s+$', '', 'g') as name
                          from unnest(public.brand_term_variants(c.clean)) x) v
      where char_length(c.clean) > 1 and char_length(v.name) > 1
    ),
    tokenised as (
      select n.name, array(
        select s.tok from regexp_split_to_table(n.name, c_separator || '+') with ordinality s(tok, i)
        where s.tok <> '' order by s.i) as tokens
      from names n
    ),
    built as (
      select t.name, b.body, left(t.tokens[1], 1) as first_char,
             right(t.tokens[cardinality(t.tokens)], 1) as last_char
      from tokenised t
      cross join lateral (
        select string_agg(
          case when i = 1 then ''
               when right(t.tokens[i - 1], 1) ~ ('^[' || c_unspaced || ']')
                 or left(t.tokens[i], 1) ~ ('^[' || c_unspaced || ']') then c_separator || '*'
               else c_separator || '+' end
          || (select string_agg(public.brand_char_pattern(substr(t.tokens[i], j, 1)), '' order by j)
              from generate_series(1, char_length(t.tokens[i])) j),
          '' order by i) as body
        from generate_series(1, cardinality(t.tokens)) i
      ) b
      where cardinality(t.tokens) > 0
    ),
    bounded as (
      select b.name, b.body,
        case
          when b.first_char ~ ('^[' || c_spaced || ']') then '(?<![' || c_spaced || '])'
          when b.first_char ~ ('^[' || c_indic || ']') then '(?<![' || c_indic || '])'
          when b.first_char ~ ('^[' || c_hangul || ']') then '(?<![' || c_hangul || '])'
          when b.first_char ~ ('^[' || c_arabic || ']') then '(?<=(?:^|[^' || c_arabic || '])(?:[\u0648\u0641]?(?:[\u0628\u0643]?\u0627\u0644|\u0644\u0644|[\u0628\u0643\u0644])?))'
          when b.first_char ~ ('^[' || c_hebrew || ']') then '(?<=(?:^|[^' || c_hebrew || '])[\u05d5\u05d4\u05d1\u05dc\u05de\u05e9\u05db]{0,2})'
          else '' end as head,
        case
          when b.last_char ~ ('^[' || c_spaced || ']') then '(?![' || c_spaced || '])'
          when b.last_char ~ ('^[' || c_indic || ']') then '(?![' || c_indic || '])'
          when b.last_char ~ ('^[' || c_arabic || ']') then '(?![' || c_arabic || '])'
          when b.last_char ~ ('^[' || c_hebrew || ']') then '(?![' || c_hebrew || '])'
          else '' end as tail
      from built b
    )
    select head, body, tail, max(char_length(name)) as len
    from bounded group by head, body, tail
    order by max(char_length(name)) desc, (head || body || tail) collate "C"
  loop
    if v_bodies is not null and v_row.head = v_start and v_row.tail = v_end then
      v_bodies := v_bodies || '|' || v_row.body;
    else
      if v_bodies is not null then
        v_result := concat_ws('|', v_result, v_start || '(?:' || v_bodies || ')' || v_end);
      end if;
      v_start := v_row.head;
      v_end := v_row.tail;
      v_bodies := v_row.body;
    end if;
  end loop;
  if v_bodies is not null then
    v_result := concat_ws('|', v_result, v_start || '(?:' || v_bodies || ')' || v_end);
  end if;
  return v_result;
end
$fn$;
