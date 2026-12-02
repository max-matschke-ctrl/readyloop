-- Readyloop Inkrement I4e: Gerätelebenszyklus – Ausmustern, Rücknahme, Stammdaten/Kategorie, Aufbewahrungs-Nachfrist
-- (BE-56). Grundlage: docs/requirements.md §3j (F-79 bis F-83), §5 (geraet Ergänzung I4e, aufbewahrung_einstellung),
-- §6 „RLS I4“; docs/backlog.md §16.3 BE-56, Vertrag §17.
-- Grundsätze:
--   * Ausmustern, Rücknahme und Stammdaten nur über die RPCs (security invoker: RLS greift). Der Trigger
--     app.geraet_aenderung erkennt die RPC am Schlüssel 'rpc' in readyloop.kontext.
--   * Ausgemustert (F-80): jede Änderung am Gerät und jedes Schreiben an Prüfarten, Nachweisen, Anlässen, Mängeln (neu),
--     Übernahmen (neu) und Tokens (neu) wird abgewiesen – P0001 „Das Gerät ist ausgemustert.“, auch für service_role.
--     Mangel-Bearbeitung (Kenntnis, Behebung) bleibt erlaubt; Rücknahme nur ADM (Q-98), Ergebnis „außer Betrieb“.
--   * Nichts wird gelöscht (Q-99, Q-100); Prüfarten und Gerätegruppe bleiben unveränderlich (Q-101).

-- =====================================================================
-- Ereignis-Typen (F-79–F-84): alle bisherigen + stammdaten_geaendert, aufbewahrung_eingestellt, dokument_hochgeladen
-- =====================================================================

alter table public.ereignis drop constraint ereignis_typ_check;
alter table public.ereignis add constraint ereignis_typ_check check (typ in (
  'geraet_angelegt', 'frist_freigegeben', 'nachweis_erfasst', 'pruefer_zugewiesen', 'gbu_dokument_gesetzt',
  'geraet_verschoben', 'betriebsstatus_geaendert', 'anlass_erfasst', 'anlass_aufgehoben', 'mangel_erfasst',
  'mangel_kenntnis', 'mangel_behoben', 'bereich_gespeichert', 'mitglied_gespeichert',
  'zuordnung_geaendert', 'etikett_erneuert', 'erinnerung_einstellung_gespeichert', 'geraete_importiert',
  'ki_import_eingestellt', 'export_erstellt',
  'stammdaten_geaendert', 'aufbewahrung_eingestellt', 'dokument_hochgeladen'));

-- =====================================================================
-- geraet: ausgemustert_am, ausgemustert_grund (F-79, F-81)
-- =====================================================================

alter table public.geraet
  add column ausgemustert_am timestamptz,
  add column ausgemustert_grund text;

-- Bestand: vor I4e konnte nur die Plattform ausmustern. Der Zeitpunkt ist unbekannt – ausgemustert_am bleibt null
-- (kein geschätztes Datum; Aufbewahrung gilt dann als unbegrenzt), Grund als Platzhalter (vor dem Check).
-- Zuordnung lösen (wie geraet_ausmustern), damit der Austritt eines Mitarbeiters nicht am P0001 des Gerätetriggers
-- scheitert. Läuft vor dem neuen app.geraet_aenderung (alter Trigger erlaubt das ohne auth.uid()).
update public.geraet
set ausgemustert_grund = 'Ausgemustert vor Inkrement 4 (Bestand, Zeitpunkt unbekannt)', zugeordnet_an = null
where betriebsstatus = 'ausgemustert' and ausgemustert_grund is null;

-- ausgemustert ⇔ Grund gesetzt; ausgemustert_am nur bei ausgemustert (null = Bestand, Zeitpunkt unbekannt).
alter table public.geraet
  add constraint geraet_ausgemustert check (
    (betriebsstatus = 'ausgemustert') = (ausgemustert_grund is not null)
    and (ausgemustert_am is null or betriebsstatus = 'ausgemustert')
  ),
  add constraint geraet_ausgemustert_grund_laenge check (
    ausgemustert_grund is null or length(trim(ausgemustert_grund)) between 10 and 500
  );

-- Baujahr 1900 … (F-83, stammdatenSchema); Obergrenze aktuelles Jahr prüft der Dienst.
alter table public.geraet drop constraint geraet_baujahr_check;
alter table public.geraet add constraint geraet_baujahr_check check (baujahr between 1900 and 2100);

-- Spaltenrechte: Stammdaten und Ausmusterung (welche Zeile und wann, regeln Policy geraet_update und Trigger).
grant update (bezeichnung, inventarnummer, hersteller, typ, seriennummer, baujahr, einsatzort, kategorie,
              ausgemustert_am, ausgemustert_grund) on public.geraet to authenticated;

-- Änderungsregeln (ersetzt 20261126000000_inkrement2.sql):
--   * ausgemustertes Gerät: nur geraet_reaktivieren (→ ausser_betrieb, ausgemustert_* leer, sonst nichts) – sonst P0001.
--   * Wechsel auf ausgemustert nur über geraet_ausmustern; ausgemustert_* nur über die beiden RPCs (auch ohne auth.uid()).
--   * Stammdatenfelder nur über geraet_stammdaten_speichern (mit auth.uid()); id, Organisation, Gerätegruppe (Q-101)
--     und Anlagezeitpunkt unveränderlich (mit auth.uid()).
create or replace function app.geraet_aenderung()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  rpc text := app.kontext() ->> 'rpc';
begin
  if old.betriebsstatus = 'ausgemustert' then
    if rpc = 'geraet_reaktivieren'
       and new.betriebsstatus = 'ausser_betrieb' and new.ausgemustert_am is null and new.ausgemustert_grund is null
       and (new.id, new.organisation_id, new.bereich_id, new.bezeichnung, new.inventarnummer, new.geraetegruppe,
            new.kategorie, new.hersteller, new.typ, new.seriennummer, new.baujahr, new.einsatzort, new.angelegt_am,
            new.zugeordnet_an, new.import_id)
           is not distinct from
           (old.id, old.organisation_id, old.bereich_id, old.bezeichnung, old.inventarnummer, old.geraetegruppe,
            old.kategorie, old.hersteller, old.typ, old.seriennummer, old.baujahr, old.einsatzort, old.angelegt_am,
            old.zugeordnet_an, old.import_id) then
      return new;
    end if;
    raise exception 'Das Gerät ist ausgemustert.' using errcode = 'P0001';
  end if;
  if new.betriebsstatus = 'ausgemustert' and rpc is distinct from 'geraet_ausmustern' then
    raise exception 'Ausmustern nur über geraet_ausmustern' using errcode = '42501';
  end if;
  if (new.ausgemustert_am, new.ausgemustert_grund) is distinct from (old.ausgemustert_am, old.ausgemustert_grund)
     and rpc is distinct from 'geraet_ausmustern' then
    raise exception 'Ausmusterung nur über geraet_ausmustern bzw. geraet_reaktivieren' using errcode = '42501';
  end if;
  if auth.uid() is not null then
    if (new.id, new.organisation_id, new.geraetegruppe, new.angelegt_am)
       is distinct from (old.id, old.organisation_id, old.geraetegruppe, old.angelegt_am) then
      raise exception 'Gerätegruppe, Organisation und Anlage sind nicht änderbar' using errcode = '42501';
    end if;
    if (new.bezeichnung, new.inventarnummer, new.kategorie, new.hersteller, new.typ, new.seriennummer, new.baujahr,
        new.einsatzort)
       is distinct from
       (old.bezeichnung, old.inventarnummer, old.kategorie, old.hersteller, old.typ, old.seriennummer, old.baujahr,
        old.einsatzort)
       and rpc is distinct from 'geraet_stammdaten_speichern' then
      raise exception 'Stammdaten nur über geraet_stammdaten_speichern' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

-- betriebsstatus_geaendert: zusätzlich zuordnungGeloest/uebernahmeBeendet, wenn die RPC sie in den Kontext legt (F-79).
create or replace function app.geraet_ereignisse()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  k jsonb := app.kontext();
begin
  if new.bereich_id is distinct from old.bereich_id then
    insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
    values (new.organisation_id, new.id, 'geraet_verschoben', auth.uid(), app.akteur_name(new.organisation_id),
            jsonb_build_object(
              'vonBereichId', old.bereich_id,
              'vonBereich', (select b.name from public.bereich b where b.id = old.bereich_id),
              'nachBereichId', new.bereich_id,
              'nachBereich', (select b.name from public.bereich b where b.id = new.bereich_id),
              'begruendung', k -> 'begruendung'
            ));
  end if;
  if new.betriebsstatus is distinct from old.betriebsstatus then
    insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
    values (new.organisation_id, new.id, 'betriebsstatus_geaendert', auth.uid(), app.akteur_name(new.organisation_id),
            jsonb_build_object('alt', old.betriebsstatus, 'neu', new.betriebsstatus, 'begruendung', k -> 'begruendung')
            || case when k ? 'zuordnungGeloest'
                    then jsonb_build_object('zuordnungGeloest', k -> 'zuordnungGeloest',
                                            'uebernahmeBeendet', k -> 'uebernahmeBeendet')
                    else '{}'::jsonb end);
  end if;
  return new;
end;
$$;

-- stammdaten_geaendert (F-83): aenderungen [{feld, alt, neu}] in der Reihenfolge STAMMDATEN_FELDER (src/domain/types.ts).
create or replace function app.stammdaten_ereignis()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  k jsonb := app.kontext();
  a jsonb := '[]'::jsonb;
begin
  if new.bezeichnung is distinct from old.bezeichnung then
    a := a || jsonb_build_array(jsonb_build_object('feld', 'bezeichnung', 'alt', old.bezeichnung, 'neu', new.bezeichnung));
  end if;
  if new.inventarnummer is distinct from old.inventarnummer then
    a := a || jsonb_build_array(jsonb_build_object('feld', 'inventarnummer', 'alt', old.inventarnummer, 'neu', new.inventarnummer));
  end if;
  if new.hersteller is distinct from old.hersteller then
    a := a || jsonb_build_array(jsonb_build_object('feld', 'hersteller', 'alt', old.hersteller, 'neu', new.hersteller));
  end if;
  if new.typ is distinct from old.typ then
    a := a || jsonb_build_array(jsonb_build_object('feld', 'typ', 'alt', old.typ, 'neu', new.typ));
  end if;
  if new.seriennummer is distinct from old.seriennummer then
    a := a || jsonb_build_array(jsonb_build_object('feld', 'seriennummer', 'alt', old.seriennummer, 'neu', new.seriennummer));
  end if;
  if new.baujahr is distinct from old.baujahr then
    a := a || jsonb_build_array(jsonb_build_object('feld', 'baujahr', 'alt', old.baujahr, 'neu', new.baujahr));
  end if;
  if new.einsatzort is distinct from old.einsatzort then
    a := a || jsonb_build_array(jsonb_build_object('feld', 'einsatzort', 'alt', old.einsatzort, 'neu', new.einsatzort));
  end if;
  if new.kategorie is distinct from old.kategorie then
    a := a || jsonb_build_array(jsonb_build_object('feld', 'kategorie', 'alt', old.kategorie, 'neu', new.kategorie));
  end if;
  if jsonb_array_length(a) > 0 then
    insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
    values (new.organisation_id, new.id, 'stammdaten_geaendert', auth.uid(), app.akteur_name(new.organisation_id),
            jsonb_build_object('aenderungen', a,
                               'zuordnungGeloest', coalesce(k -> 'zuordnungGeloest', 'false'::jsonb),
                               'uebernahmeBeendet', coalesce(k -> 'uebernahmeBeendet', 'false'::jsonb)));
  end if;
  return new;
end;
$$;

create trigger geraet_stammdaten_ereignis after update on public.geraet
  for each row execute function app.stammdaten_ereignis();

-- =====================================================================
-- Sperre F-80 auf abhängigen Tabellen (auch service_role)
-- =====================================================================

create or replace function app.ausgemustert_sperre()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (select 1 from public.geraet g where g.id = new.geraet_id and g.betriebsstatus = 'ausgemustert') then
    raise exception 'Das Gerät ist ausgemustert.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Prüfarten (Frist, GBU, Zuweisung), Nachweise, Anlässe (Erfassen, Aufheben); Mängel, Übernahmen, Tokens nur neu
-- (Mangel-Bearbeitung, Übernahme-Pseudonymisierung bleiben möglich).
create trigger geraet_pruefart_ausgemustert before insert or update on public.geraet_pruefart
  for each row execute function app.ausgemustert_sperre();
create trigger nachweis_ausgemustert before insert on public.nachweis
  for each row execute function app.ausgemustert_sperre();
create trigger anlass_ausgemustert before insert or update on public.anlass
  for each row execute function app.ausgemustert_sperre();
create trigger mangel_ausgemustert before insert on public.mangel
  for each row execute function app.ausgemustert_sperre();
create trigger uebernahme_ausgemustert before insert on public.uebernahme
  for each row execute function app.ausgemustert_sperre();
create trigger geraet_token_ausgemustert before insert on public.geraet_token
  for each row execute function app.ausgemustert_sperre();

-- =====================================================================
-- Inventarnummer im Betrieb vergeben? (normalisiereNummer, src/domain/import.ts) – nur Ja/Nein, ohne Daten des Geräts
-- =====================================================================

create or replace function app.inventarnummer_vergeben(p_org uuid, p_nummer text, p_ausser uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.geraet g
    where g.organisation_id = p_org and g.id is distinct from p_ausser and g.inventarnummer is not null
      and lower(regexp_replace(trim(g.inventarnummer), '[\s-]+', '', 'g'))
          = lower(regexp_replace(trim(p_nummer), '[\s-]+', '', 'g'))
  );
$$;

-- =====================================================================
-- RPCs (security invoker: RLS greift; eine Transaktion je Aufruf)
-- =====================================================================

-- F-79: admin oder VER (Bereich). Reihenfolge: Übernahme beenden (beendet_verwaltung), Zuordnung lösen
-- (zuordnung_geaendert), dann Status/Zeitpunkt/Grund (betriebsstatus_geaendert mit Booleans).
create or replace function public.geraet_ausmustern(p_geraet uuid, p_grund text)
returns void language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  g public.geraet;
  v_grund text := trim(coalesce(p_grund, ''));
  v_uebernahme boolean;
  v_zuordnung boolean;
begin
  if length(v_grund) not between 10 and 500 then
    raise exception 'Begründung: 10 bis 500 Zeichen' using errcode = '22023';
  end if;
  select * into g from public.geraet where id = p_geraet for update;
  if not found or not (app.hat_rolle(g.organisation_id, array['admin'])
                       or (app.hat_rolle(g.organisation_id, array['verantwortlicher'])
                           and app.verantwortet_bereich(g.bereich_id))) then
    raise exception 'Gerät nicht gefunden oder keine Berechtigung' using errcode = '42501';
  end if;
  if g.betriebsstatus = 'ausgemustert' then
    raise exception 'Das Gerät ist ausgemustert.' using errcode = 'P0001';
  end if;
  v_uebernahme := exists (select 1 from public.uebernahme u where u.geraet_id = g.id and u.bis is null);
  v_zuordnung := g.zugeordnet_an is not null;
  if v_uebernahme then
    perform public.uebernahme_beenden(g.id);
  end if;
  if v_zuordnung then
    update public.geraet set zugeordnet_an = null where id = g.id;
  end if;
  perform set_config('readyloop.kontext', jsonb_build_object(
    'rpc', 'geraet_ausmustern', 'begruendung', v_grund,
    'zuordnungGeloest', v_zuordnung, 'uebernahmeBeendet', v_uebernahme)::text, true);
  update public.geraet
  set betriebsstatus = 'ausgemustert', ausgemustert_am = now(), ausgemustert_grund = v_grund
  where id = g.id;
  perform set_config('readyloop.kontext', '', true);
end;
$$;

-- F-81 (Q-98): nur admin; Ergebnis „außer Betrieb“, ausgemustert_* leer. Keine Zuordnung/Übernahme wiederhergestellt.
create or replace function public.geraet_reaktivieren(p_geraet uuid, p_grund text)
returns void language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  g public.geraet;
  v_grund text := trim(coalesce(p_grund, ''));
begin
  select * into g from public.geraet where id = p_geraet for update;
  if not found or not app.hat_rolle(g.organisation_id, array['admin']) then
    raise exception 'Gerät nicht gefunden oder keine Berechtigung' using errcode = '42501';
  end if;
  if length(v_grund) not between 10 and 500 then
    raise exception 'Begründung: 10 bis 500 Zeichen' using errcode = '22023';
  end if;
  if g.betriebsstatus <> 'ausgemustert' then
    raise exception 'Das Gerät ist nicht ausgemustert.' using errcode = '22023';
  end if;
  perform set_config('readyloop.kontext', jsonb_build_object(
    'rpc', 'geraet_reaktivieren', 'begruendung', v_grund,
    'zuordnungGeloest', false, 'uebernahmeBeendet', false)::text, true);
  update public.geraet
  set betriebsstatus = 'ausser_betrieb', ausgemustert_am = null, ausgemustert_grund = null
  where id = g.id;
  perform set_config('readyloop.kontext', '', true);
end;
$$;

-- F-83: p_daten mit Schlüsseln aus STAMMDATEN_FELDER (fehlend = unverändert; '' = leer). Folgen eines
-- Kategoriewechsels (Zuordnung lösen, Übernahme beenden) nur mit p_folgen_bestaetigt, sonst 22023.
-- Inventarnummer normalisiert eindeutig im Betrieb → 23505 ohne Daten des anderen Geräts.
create or replace function public.geraet_stammdaten_speichern(p_geraet uuid, p_daten jsonb, p_folgen_bestaetigt boolean)
returns void language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  g public.geraet;
  v_unbekannt text;
  v_bezeichnung text;
  v_inventarnummer text;
  v_hersteller text;
  v_typ text;
  v_seriennummer text;
  v_baujahr integer;
  v_einsatzort text;
  v_kategorie text;
  v_uebernahme boolean;
  v_zuordnung boolean;
begin
  if jsonb_typeof(p_daten) is distinct from 'object' then
    raise exception 'Stammdaten fehlen' using errcode = '22023';
  end if;
  select k into v_unbekannt from jsonb_object_keys(p_daten) k
  where k not in ('bezeichnung', 'inventarnummer', 'hersteller', 'typ', 'seriennummer', 'baujahr', 'einsatzort', 'kategorie')
  limit 1;
  if v_unbekannt is not null then
    raise exception 'Feld % ist nicht änderbar', v_unbekannt using errcode = '22023';
  end if;
  select * into g from public.geraet where id = p_geraet for update;
  if not found or not (app.hat_rolle(g.organisation_id, array['admin'])
                       or (app.hat_rolle(g.organisation_id, array['verantwortlicher'])
                           and app.verantwortet_bereich(g.bereich_id))) then
    raise exception 'Gerät nicht gefunden oder keine Berechtigung' using errcode = '42501';
  end if;
  if g.betriebsstatus = 'ausgemustert' then
    raise exception 'Das Gerät ist ausgemustert.' using errcode = 'P0001';
  end if;

  v_bezeichnung := case when p_daten ? 'bezeichnung' then trim(p_daten ->> 'bezeichnung') else g.bezeichnung end;
  v_inventarnummer := case when p_daten ? 'inventarnummer' then nullif(trim(p_daten ->> 'inventarnummer'), '') else g.inventarnummer end;
  v_hersteller := case when p_daten ? 'hersteller' then nullif(trim(p_daten ->> 'hersteller'), '') else g.hersteller end;
  v_typ := case when p_daten ? 'typ' then nullif(trim(p_daten ->> 'typ'), '') else g.typ end;
  v_seriennummer := case when p_daten ? 'seriennummer' then nullif(trim(p_daten ->> 'seriennummer'), '') else g.seriennummer end;
  v_baujahr := case when p_daten ? 'baujahr' then nullif(trim(p_daten ->> 'baujahr'), '')::integer else g.baujahr end;
  v_einsatzort := case when p_daten ? 'einsatzort' then nullif(trim(p_daten ->> 'einsatzort'), '') else g.einsatzort end;
  v_kategorie := case when p_daten ? 'kategorie' then trim(p_daten ->> 'kategorie') else g.kategorie end;

  -- „L-003 “ = „L-003“: nur Leerraum am Rand → keine Änderung
  if v_inventarnummer is not distinct from nullif(trim(g.inventarnummer), '') then
    v_inventarnummer := g.inventarnummer;
  end if;
  if v_bezeichnung = trim(g.bezeichnung) then v_bezeichnung := g.bezeichnung; end if;
  if v_hersteller is not distinct from nullif(trim(g.hersteller), '') then v_hersteller := g.hersteller; end if;
  if v_typ is not distinct from nullif(trim(g.typ), '') then v_typ := g.typ; end if;
  if v_seriennummer is not distinct from nullif(trim(g.seriennummer), '') then v_seriennummer := g.seriennummer; end if;
  if v_inventarnummer is not null and v_inventarnummer is distinct from g.inventarnummer
     and app.inventarnummer_vergeben(g.organisation_id, v_inventarnummer, g.id) then
    raise exception 'Diese Inventarnummer gibt es schon.' using errcode = '23505';
  end if;

  v_zuordnung := v_kategorie is distinct from g.kategorie and g.kategorie = 'personenbezogen' and g.zugeordnet_an is not null;
  v_uebernahme := v_kategorie is distinct from g.kategorie and g.kategorie = 'wechselnd'
    and exists (select 1 from public.uebernahme u where u.geraet_id = g.id and u.bis is null);
  if (v_zuordnung or v_uebernahme) and not coalesce(p_folgen_bestaetigt, false) then
    raise exception 'Folgen des Kategoriewechsels nicht bestätigt' using errcode = '22023';
  end if;

  if (v_bezeichnung, v_inventarnummer, v_hersteller, v_typ, v_seriennummer, v_baujahr, v_einsatzort, v_kategorie)
     is not distinct from
     (g.bezeichnung, g.inventarnummer, g.hersteller, g.typ, g.seriennummer, g.baujahr, g.einsatzort, g.kategorie) then
    return;
  end if;

  if v_uebernahme then
    perform public.uebernahme_beenden(g.id);
  end if;
  if v_zuordnung then
    update public.geraet set zugeordnet_an = null where id = g.id;
  end if;
  perform set_config('readyloop.kontext', jsonb_build_object(
    'rpc', 'geraet_stammdaten_speichern',
    'zuordnungGeloest', v_zuordnung, 'uebernahmeBeendet', v_uebernahme)::text, true);
  update public.geraet set
    bezeichnung = v_bezeichnung,
    inventarnummer = v_inventarnummer,
    hersteller = v_hersteller,
    typ = v_typ,
    seriennummer = v_seriennummer,
    baujahr = v_baujahr,
    einsatzort = v_einsatzort,
    kategorie = v_kategorie
  where id = g.id;
  perform set_config('readyloop.kontext', '', true);
end;
$$;

-- =====================================================================
-- Kurzansichten für Mitarbeiter (F-80): ausgemusterte Geräte weder in „Meine Geräte“ noch in der Suche.
-- Sonst wie 20261129000000_review_i3m.sql; 'ids' liefert sie weiter (Anzeige „Nicht verwenden – Ausgemustert“).
-- =====================================================================

create or replace function public.ma_kurzansichten(p_org uuid, p_art text, p_suche text, p_ids uuid[])
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid();
  q text := lower(trim(coalesce(p_suche, '')));
  ids uuid[];
begin
  if uid is null or not app.hat_rolle(p_org, array['mitarbeiter']) then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  if p_art = 'meine' then
    select array_agg(g.id) into ids from public.geraet g
    where g.organisation_id = p_org and g.betriebsstatus <> 'ausgemustert'
      and (g.zugeordnet_an = uid
           or exists (select 1 from public.uebernahme u where u.geraet_id = g.id and u.bis is null and u.benutzer_id = uid));
  elsif p_art = 'suche' then
    if length(q) < 2 then
      return '[]'::jsonb;
    end if;
    q := left(q, 80);
    -- position() statt ILIKE: Suchtext ohne Platzhalter-Bedeutung
    select array_agg(x.id) into ids from (
      select g.id from public.geraet g
      where g.organisation_id = p_org and g.betriebsstatus <> 'ausgemustert'
        and (position(q in lower(g.bezeichnung)) > 0
             or position(q in lower(coalesce(g.inventarnummer, ''))) > 0
             or position(q in lower(coalesce(g.seriennummer, ''))) > 0
             or position(q in lower(coalesce(g.hersteller, ''))) > 0)
      order by g.bezeichnung, g.id
      limit 50) x;
  elsif p_art = 'ids' then
    select array_agg(g.id) into ids from public.geraet g
    where g.organisation_id = p_org and g.id = any (coalesce(p_ids, '{}'));
  else
    raise exception 'Unbekannte Auswahl %', p_art using errcode = '22023';
  end if;

  return coalesce((
    select jsonb_agg(
      app.geraet_status_json(g.id) || jsonb_build_object(
        'geraet_id', g.id,
        'bereich_name', b.name,
        'zugeordnet_mir', coalesce(g.zugeordnet_an = uid, false),
        'offene_uebernahme', (
          select jsonb_build_object('von_mir', u.benutzer_id = uid, 'seit', case when u.benutzer_id = uid then u.von end)
          from public.uebernahme u where u.geraet_id = g.id and u.bis is null)
      ) order by g.bezeichnung, g.id)
    from public.geraet g join public.bereich b on b.id = g.bereich_id
    where g.id = any (coalesce(ids, '{}'))), '[]'::jsonb);
end;
$$;

-- =====================================================================
-- Tabelle aufbewahrung_einstellung (F-82): je Organisation, fehlt = unbegrenzt (Q-100)
-- =====================================================================

create table public.aufbewahrung_einstellung (
  organisation_id uuid primary key references public.organisation (id),
  nachweis_aufbewahrung_jahre integer check (nachweis_aufbewahrung_jahre is null or nachweis_aufbewahrung_jahre between 1 and 30),
  geaendert_von uuid references auth.users (id),
  geaendert_von_name text,
  geaendert_am timestamptz not null default now()
);

alter table public.aufbewahrung_einstellung enable row level security;

revoke all on public.aufbewahrung_einstellung from anon;
revoke delete, truncate on public.aufbewahrung_einstellung from authenticated;
grant select, insert, update on public.aufbewahrung_einstellung to authenticated;

-- SELECT alle aktiven Mitglieder außer MA; INSERT/UPDATE nur ADM; kein DELETE.
create policy aufbewahrung_einstellung_select on public.aufbewahrung_einstellung
  for select to authenticated using (app.hat_rolle(organisation_id, array['admin', 'sifa', 'verantwortlicher', 'pruefer']));
create policy aufbewahrung_einstellung_insert on public.aufbewahrung_einstellung
  for insert to authenticated with check (app.hat_rolle(organisation_id, array['admin']));
create policy aufbewahrung_einstellung_update on public.aufbewahrung_einstellung
  for update to authenticated using (app.hat_rolle(organisation_id, array['admin']))
  with check (app.hat_rolle(organisation_id, array['admin']));

create or replace function app.aufbewahrung_einstellung_stempeln()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' and new.organisation_id is distinct from old.organisation_id then
    raise exception 'Organisation der Aufbewahrungs-Einstellung ist nicht änderbar' using errcode = '42501';
  end if;
  new.geaendert_von := auth.uid();
  new.geaendert_von_name := case when auth.uid() is null then null else app.akteur_name(new.organisation_id) end;
  new.geaendert_am := now();
  return new;
end;
$$;

create trigger aufbewahrung_einstellung_stempeln before insert or update on public.aufbewahrung_einstellung
  for each row execute function app.aufbewahrung_einstellung_stempeln();

-- Ereignis aufbewahrung_eingestellt (F-82): alt, neu (Jahre; null = unbegrenzt); nur bei echter Änderung.
create or replace function app.aufbewahrung_einstellung_ereignis()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_alt integer := case when tg_op = 'UPDATE' then old.nachweis_aufbewahrung_jahre end;
begin
  if tg_op = 'INSERT' or new.nachweis_aufbewahrung_jahre is distinct from v_alt then
    insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
    values (new.organisation_id, null, 'aufbewahrung_eingestellt', auth.uid(), coalesce(new.geaendert_von_name, 'System'),
            jsonb_build_object('alt', v_alt, 'neu', new.nachweis_aufbewahrung_jahre));
  end if;
  return new;
end;
$$;

create trigger aufbewahrung_einstellung_ereignis after insert or update on public.aufbewahrung_einstellung
  for each row execute function app.aufbewahrung_einstellung_ereignis();

-- =====================================================================
-- Rechte
-- =====================================================================

revoke execute on function app.ausgemustert_sperre() from public, anon;
revoke execute on function app.stammdaten_ereignis() from public, anon;
revoke execute on function app.aufbewahrung_einstellung_stempeln() from public, anon;
revoke execute on function app.aufbewahrung_einstellung_ereignis() from public, anon;
revoke execute on function app.inventarnummer_vergeben(uuid, text, uuid) from public, anon;
grant execute on function app.inventarnummer_vergeben(uuid, text, uuid) to authenticated; -- für geraet_stammdaten_speichern (invoker)
revoke execute on function public.geraet_ausmustern(uuid, text) from public, anon;
revoke execute on function public.geraet_reaktivieren(uuid, text) from public, anon;
revoke execute on function public.geraet_stammdaten_speichern(uuid, jsonb, boolean) from public, anon;
grant execute on function public.geraet_ausmustern(uuid, text), public.geraet_reaktivieren(uuid, text),
  public.geraet_stammdaten_speichern(uuid, jsonb, boolean) to authenticated;

-- Review I4: Neue Geräte entstehen nie ausgemustert (nur über geraet_ausmustern)
create or replace function app.geraet_neu_nicht_ausgemustert()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.betriebsstatus = 'ausgemustert' or new.ausgemustert_am is not null or new.ausgemustert_grund is not null then
    raise exception 'Ein neues Gerät kann nicht ausgemustert angelegt werden.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger geraet_neu_nicht_ausgemustert before insert on public.geraet
  for each row execute function app.geraet_neu_nicht_ausgemustert();
revoke execute on function app.geraet_neu_nicht_ausgemustert() from public, anon;
