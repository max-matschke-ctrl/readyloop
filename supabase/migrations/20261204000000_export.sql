-- Readyloop Inkrement I4c: Export zum Stichtag (BE-46)
-- Grundlage: docs/requirements.md §3g (F-66 bis F-73), §6 „RLS I4“; docs/backlog.md §16.1 BE-46. Frühere Migrationen
-- bleiben unverändert.
-- Grundsätze:
--   * Exporte werden nicht gespeichert (P-13); protokolliert wird nur das Ereignis export_erstellt (F-71, geraet_id null).
--   * Schreiben ausschließlich über die RPC export_protokollieren (security definer, Muster der Trigger): ADM/SIF der
--     Organisation, VER nur ohne Bereichsauswahl (= eigene Bereiche) oder mit eigenen Bereichen; sonst 42501.
--   * Ereignisse bleiben unveränderlich (bestehender Trigger app.verbiete_aenderung).

-- =====================================================================
-- Ereignistyp export_erstellt (F-71); alle bisherigen Typen bleiben
-- =====================================================================

alter table public.ereignis drop constraint ereignis_typ_check;
alter table public.ereignis add constraint ereignis_typ_check check (typ in (
  'geraet_angelegt', 'frist_freigegeben', 'nachweis_erfasst', 'pruefer_zugewiesen', 'gbu_dokument_gesetzt',
  'geraet_verschoben', 'betriebsstatus_geaendert', 'anlass_erfasst', 'anlass_aufgehoben', 'mangel_erfasst',
  'mangel_kenntnis', 'mangel_behoben', 'bereich_gespeichert', 'mitglied_gespeichert',
  'zuordnung_geaendert', 'etikett_erneuert', 'erinnerung_einstellung_gespeichert', 'geraete_importiert',
  'ki_import_eingestellt', 'export_erstellt'));

-- =====================================================================
-- RPC export_protokollieren (F-66, F-71)
-- p_daten: { format, stichtag, bereichIds, geraete, pruefarten, nachweise, mitAusgemusterten }
-- =====================================================================

create or replace function public.export_protokollieren(p_org uuid, p_daten jsonb)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_bereiche jsonb := coalesce(p_daten -> 'bereichIds', '[]'::jsonb);
  v_ids uuid[] := '{}';
  v_format text := p_daten ->> 'format';
  v_stichtag date;
  v_zahl text;
  v_zahlen jsonb := '{}'::jsonb;
  v_ausgemustert jsonb := coalesce(p_daten -> 'mitAusgemusterten', 'false'::jsonb);
begin
  if auth.uid() is null or p_org is null or not app.ist_mitglied(p_org) then
    raise exception 'Export: keine Berechtigung' using errcode = '42501';
  end if;
  if jsonb_typeof(p_daten) is distinct from 'object' or jsonb_typeof(v_bereiche) is distinct from 'array' then
    raise exception 'Export: Daten ungültig' using errcode = '22023';
  end if;
  if jsonb_array_length(v_bereiche) > 50 then
    raise exception 'Export: zu viele Bereiche' using errcode = '22023';
  end if;
  select coalesce(array_agg(app.uuid_oder_null(x)), '{}') into v_ids from jsonb_array_elements_text(v_bereiche) x;
  if array_position(v_ids, null) is not null then
    raise exception 'Export: Bereich ungültig' using errcode = '22023';
  end if;

  -- Rechte (F-66): ADM/SIF ganze Organisation; VER nur eigene Bereiche; Bereiche müssen zur Organisation gehören.
  if exists (
    select 1 from unnest(v_ids) b(id)
    where not exists (select 1 from public.bereich x where x.id = b.id and x.organisation_id = p_org)
  ) then
    raise exception 'Export: fremder Bereich' using errcode = '42501';
  end if;
  if app.hat_rolle(p_org, array['admin', 'sifa']) then
    null;
  elsif app.hat_rolle(p_org, array['verantwortlicher']) then
    if exists (select 1 from unnest(v_ids) b(id) where not app.verantwortet_bereich(b.id)) then
      raise exception 'Export: fremder Bereich' using errcode = '42501';
    end if;
  else
    raise exception 'Export: keine Berechtigung' using errcode = '42501';
  end if;

  -- Werte (F-71)
  if v_format is null or v_format not in ('xlsx', 'bericht', 'zip') then
    raise exception 'Export: Format ungültig' using errcode = '22023';
  end if;
  if coalesce(p_daten ->> 'stichtag', '') !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'Export: Stichtag ungültig' using errcode = '22023';
  end if;
  begin
    v_stichtag := (p_daten ->> 'stichtag')::date;
  exception when others then
    raise exception 'Export: Stichtag ungültig' using errcode = '22023';
  end;
  if v_stichtag > app.heute() or v_stichtag < (app.heute() - interval '10 years')::date then
    raise exception 'Export: Stichtag außerhalb des Zeitraums' using errcode = '22023';
  end if;
  foreach v_zahl in array array['geraete', 'pruefarten', 'nachweise'] loop
    if jsonb_typeof(p_daten -> v_zahl) is distinct from 'number'
       or (p_daten ->> v_zahl) !~ '^\d{1,9}$' then
      raise exception 'Export: Anzahl % ungültig', v_zahl using errcode = '22023';
    end if;
    v_zahlen := v_zahlen || jsonb_build_object(v_zahl, (p_daten ->> v_zahl)::integer);
  end loop;
  if jsonb_typeof(v_ausgemustert) is distinct from 'boolean' then
    raise exception 'Export: Option ungültig' using errcode = '22023';
  end if;

  insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
  values (p_org, null, 'export_erstellt', auth.uid(), app.akteur_name(p_org),
          jsonb_build_object(
            'format', v_format,
            'stichtag', to_char(v_stichtag, 'YYYY-MM-DD'),
            'bereichIds', to_jsonb(v_ids),
            'mitAusgemusterten', v_ausgemustert
          ) || v_zahlen);
end;
$$;

revoke execute on function public.export_protokollieren(uuid, jsonb) from public, anon;
grant execute on function public.export_protokollieren(uuid, jsonb) to authenticated;
