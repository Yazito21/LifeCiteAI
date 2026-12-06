-- Wording: metric definitions say "company" (not "tracked brand" or "entity") and "category" (not "topic").
-- Only the text of the definitions changes; keys, versions and units stay as they are.
do $$
declare
  col text;
begin
  foreach col in array array['definition', 'numerator', 'denominator', 'scope', 'tie_policy', 'missing_data_policy'] loop
    execute format($f$
      update public.metric_definitions set %1$I =
        replace(replace(replace(replace(replace(replace(replace(replace(replace(
          %1$I,
          'Tracked brand and competitors use', 'The company and competitors use'),
          'The tracked brand''s', 'The company''s'),
          'the tracked brand', 'the company'),
          'tracked brand', 'company'),
          'topics', 'categories'),
          'topic', 'category'),
          'entities', 'companies'),
          'entity', 'company'),
          'The same calculation is used for the company and every competitor.', 'The same calculation is used for the company and every competitor.')
      where %1$I ~* '(brand|topic|entity|entities)'
    $f$, col);
  end loop;
end
$$;
