-- Keep the questionnaire version attached to existing audit sessions and reports.
do $$
declare
  choice_options constant jsonb := '[
    {"id":"body","weights":{"quiter":2}},
    {"id":"money","weights":{"performer":2}},
    {"id":"family"},
    {"id":"place"},
    {"id":"relationships","weights":{"harmonizer":2}},
    {"id":"dream"}
  ]';
  choice_labels constant jsonb := '{
    "en":{"body":"My body","money":"Money","family":"Family","place":"A place","relationships":"Relationships","dream":"My dream"},
    "ar":{"body":"جسدي","money":"المال","family":"العائلة","place":"المكان","relationships":"العلاقات","dream":"حلمي"},
    "fr":{"body":"Mon corps","money":"L’argent","family":"La famille","place":"Un lieu","relationships":"Les relations","dream":"Mon rêve"}
  }';
  summary constant text := 'Move the stuck-areas question to the end and revise its choices';
  draft_id uuid;
  published_id uuid;
  next_id uuid;
  next_version bigint;
  source public.questionnaire_versions%rowtype;
  revised_definition jsonb;
  revised_translations jsonb;
  locale text;
begin
  -- Match the admin publishing function's lock order.
  select id into draft_id
    from public.questionnaire_versions where status = 'draft' for update;
  select published_version_id into published_id
    from public.questionnaire_settings where singleton for update;

  -- An unseeded installation will use the revised bundled definition.
  if published_id is null then
    return;
  end if;

  if exists (
    select 1 from public.questionnaire_versions
    where id = published_id
      and definition -> -1 ->> 'id' = 'stuck-areas'
      and definition -> -1 -> 'options' = choice_options
  ) then
    return;
  end if;

  -- Copy the published content and patch the working draft independently.
  for source in
    select * from public.questionnaire_versions
    where id in (published_id, draft_id) order by (id = published_id) desc
  loop
    if not source.definition @> '[{"id":"stuck-areas","type":"question"}]'::jsonb then
      raise exception 'Questionnaire version % is missing the stuck-areas question', source.id;
    end if;

    select jsonb_agg(
      case when screen ->> 'id' = 'stuck-areas'
        then jsonb_set(screen, '{options}', choice_options)
        else screen
      end order by (screen ->> 'id' = 'stuck-areas'), position
    ) into revised_definition
    from jsonb_array_elements(source.definition) with ordinality as screens(screen, position);

    revised_translations := source.translations;
    foreach locale in array array['en', 'ar', 'fr'] loop
      -- English/French-only versions receive Arabic copy from the app.
      if revised_translations #> array[locale, 'screens', 'stuck-areas'] is not null then
        revised_translations := jsonb_set(
          revised_translations, array[locale, 'screens', 'stuck-areas', 'options'], choice_labels -> locale
        );
      end if;
    end loop;

    if source.id = published_id then
      select coalesce(max(version_number), 0) + 1 into next_version from public.questionnaire_versions;

      update public.questionnaire_versions set status = 'archived' where id = published_id;
      insert into public.questionnaire_versions (
        version_number, status, definition, translations, change_summary, base_version_id, published_at
      ) values (
        next_version, 'published', revised_definition, revised_translations, summary, published_id, now()
      ) returning id into next_id;

      update public.questionnaire_settings
        set published_version_id = next_id, updated_at = now() where singleton;
      insert into public.admin_audit_log (action, entity_type, entity_id, metadata)
        values ('questionnaire.publish', 'questionnaire_version', next_id::text,
          jsonb_build_object('version_number', next_version, 'change_summary', summary));

      if draft_id is null then
        insert into public.questionnaire_versions (status, definition, translations, base_version_id)
          values ('draft', revised_definition, revised_translations, next_id);
      end if;
    else
      update public.questionnaire_versions
        set definition = revised_definition,
          translations = revised_translations,
          base_version_id = case when base_version_id = published_id then next_id else base_version_id end,
          updated_at = now()
        where id = draft_id;
    end if;
  end loop;
end;
$$;
