-- Brand name additions for 20261204: names that only matched through a web address before,
-- local-language names, and KFM's too-broad alias. Run after 20261204200000_fewer_false_mentions.sql.
-- Saving registry aliases queues a competitor recalculation for the project.

update public.brand_registry b
set aliases = coalesce(b.aliases, '{}') || array(select x from unnest(a.extra) x where not x = any(coalesce(b.aliases, '{}')))
from (values
  ('1d64a537', 'Guangdong Magwise Precision Technology', '{Magwise}'::text[]),
  ('1d64a537', 'AlumCasting (KingShip Dongguan Precision Manufacturing)', '{AlumCasting}'::text[]),
  ('1d64a537', 'OKDieCast (Shenzhen Leijing Technology)', '{OKDieCast}'::text[]),
  ('1d64a537', 'Seasky Medical', '{SeaskyMedical}'::text[]),
  ('1d64a537', 'Huzhou Rui Magnesium Precision Metal', '{湖州瑞镁精密金属有限公司,瑞镁精密}'::text[]),
  ('45994de2', 'Ding Precision', '{DINGPRECISION}'::text[]),
  ('45994de2', 'MST Fab', '{MSTFAB}'::text[]),
  ('45994de2', 'Mansfield Group', '{Mansfield Manufacturing}'::text[]),
  ('45994de2', 'ACE Sheet Metal Manufacturing', '{Ace Mach}'::text[]),
  ('45994de2', 'Hoorenwell', '{鸿仁模具}'::text[]),
  ('45994de2', 'Deepproto', '{深度原型}'::text[]),
  ('45994de2', 'Weiyadakeji', '{维亚达科技}'::text[]),
  ('45994de2', 'Balford', '{百富都}'::text[]),
  ('45994de2', 'Needmakes', '{多点智造}'::text[]),
  ('181fed02', 'TELUS International AI', '{TELUS Digital}'::text[]),
  ('181fed02', 'RWS Group', '{RWS TrainAI}'::text[]),
  ('181fed02', 'Media.Monks', '{Monks}'::text[]),
  ('58a67e81', 'Sunoh.ai', '{Sunoh}'::text[]),
  ('58a67e81', 'Tali AI', '{Tali}'::text[]),
  ('5e7e3ec9', 'StarTech.com', '{StarTech}'::text[]),
  ('5e7e3ec9', 'Twelve South', '{TwelveSouth}'::text[]),
  ('5e7e3ec9', 'Anker', '{安克,アンカー,앤커}'::text[]),
  ('5e7e3ec9', 'Belkin', '{贝尔金,벨킨}'::text[]),
  ('e5c1e7aa', 'Aqara', '{アカラ}'::text[]),
  ('e5c1e7aa', 'TP-Link', '{ティーピーリンク}'::text[]),
  ('e5c1e7aa', 'UGREEN', '{ユージグリーン}'::text[]),
  ('e5c1e7aa', 'SwitchBot', '{スイッチボット}'::text[])
) as a(project_prefix, brand, extra)
where b.project_id::text like a.project_prefix || '%' and b.canonical_name = a.brand;

-- KFM: the bare name 金德 also matches an unrelated Guangdong company.
update public.projects
set brand_terms = array_remove(brand_terms, '金德') || array['金德科技', '金德控股', '金德精密']
where id = '45994de2-1a38-433e-be8d-fb5358653b91' and '金德' = any(brand_terms);

update public.brand_registry
set aliases = array_remove(aliases, '金德') || array['金德科技', '金德控股', '金德精密']
where project_id = '45994de2-1a38-433e-be8d-fb5358653b91' and is_tracked_brand and '金德' = any(aliases);

update public.category_brand_assignments a
set aliases = array_remove(a.aliases, '金德') || array['金德科技', '金德控股', '金德精密']
from public.brand_registry b
where b.id = a.brand_id and b.is_tracked_brand and a.project_id = '45994de2-1a38-433e-be8d-fb5358653b91' and '金德' = any(a.aliases);
