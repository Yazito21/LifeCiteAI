-- Competitors cannot take a name or alias almost the same as the tracked brand's.
begin;
set local client_min_messages = warning;
do $$
declare r record; v_project uuid := gen_random_uuid(); v_brand uuid;
begin
  for r in select * from (values
    ('LOVNS.','Lovns',true),
    ('Lövns','LOVNS',true),
    ('Lovn','LOVNS',true),
    ('Louns','LOVNS',true),
    ('Lonvs','LOVNS',true),
    ('Lovns Sdn Bhd','LOVNS',true),
    ('www.lovnscoffee.com.my','Lovns Coffee',true),
    ('Lovns Co., Ltd.','Lovns',true),
    ('Momex','momax',true),
    ('金德有限公司','金德',true),
    ('LOVNS Coffee','Lovns Coffee',true),
    ('Dr K Clinic','Dr D Clinic',false),
    ('Dr K Clinic','DR.D Clinic',false),
    ('金牛管业','金德管业',false),
    ('Brand 2','Brand 3',false),
    ('ZUS','LOVNS',false),
    ('Lovns Coffee Malaysia','Lovns Coffee',false),
    ('Love','LOVNS Coffee',false),
    ('百度','腾讯',false)) t(a, b, expected) loop
    if public.names_almost_identical(r.a, r.b) is distinct from r.expected then
      raise exception 'names_almost_identical(%, %) should be %', r.a, r.b, r.expected;
    end if;
  end loop;

  insert into public.projects (id, brand_name, brand_terms, categories) values (v_project, 'LOVNS Coffee', array['Lovns'], array['Milk']);
  insert into public.brand_registry (project_id, canonical_name, normalized_key, aliases, primary_website, is_tracked_brand)
  values (v_project, 'LOVNS Coffee', 'lovnscoffee', array['Lovns'], 'own.example', true);

  begin
    insert into public.brand_registry (project_id, canonical_name, normalized_key, aliases, primary_website)
    values (v_project, 'Rival', 'rival', array['Louns'], 'rival.example');
    raise exception 'a near-identical alias was accepted';
  exception when others then if sqlerrm not like '%almost the same%' then raise; end if;
  end;
  begin
    insert into public.brand_registry (project_id, canonical_name, normalized_key, primary_website)
    values (v_project, 'Lovns Sdn Bhd', 'lovnssdnbhd', 'rival.example');
    raise exception 'a near-identical name was accepted';
  exception when others then if sqlerrm not like '%almost the same%' then raise; end if;
  end;

  insert into public.brand_registry (project_id, canonical_name, normalized_key, aliases, primary_website)
  values (v_project, 'Rival', 'rival', array['RV'], 'rival.example') returning id into v_brand;
  insert into public.category_brand_assignments (project_id, category, brand_id, role, aliases) values (v_project, 'Milk', v_brand, 'competitor', array['RV']);
  begin
    update public.category_brand_assignments set aliases = array['RV', 'Lovn'] where brand_id = v_brand;
    raise exception 'a near-identical category alias was accepted';
  exception when others then if sqlerrm not like '%almost the same%' then raise; end if;
  end;
  begin
    update public.brand_registry set aliases = array['RV', 'lovns.com'] where id = v_brand;
    raise exception 'a near-identical added alias was accepted';
  exception when others then if sqlerrm not like '%almost the same%' then raise; end if;
  end;

  -- An entry saved before this rule can still be edited, as long as nothing new clashes.
  update public.projects set brand_terms = array['Lovns', 'RV'] where id = v_project;
  update public.brand_registry set aliases = array['RV', 'Other'] where id = v_brand;
end $$;
select 'own brand alias behaviour passed' as result;
rollback;
