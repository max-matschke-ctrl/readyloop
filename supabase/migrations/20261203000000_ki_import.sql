-- Readyloop Inkrement I4b: KI-Import (optional) (BE-40)
-- Grundlage: docs/requirements.md §3f (F-58 bis F-65), §5 (ki_einstellung, ki_aufruf, Herkunft ki_vorschlag), §6 „RLS I4b“;
-- docs/backlog.md §14 BE-40. Frühere Migrationen bleiben unverändert.
-- Grundsätze:
--   * Die KI erzeugt keine Fristen. Herkunft 'ki_vorschlag' gibt es nur an Geräten aus einem Import mit Quelle
--     'ki_dokument'; geraete_importieren liest weiterhin keine Frist-Spalten (F-55, F-62).
--   * Einschalten nur ADM mit Zustimmung (Version Pflicht); jede Änderung schreibt ki_import_eingestellt (F-58, F-65).
--   * KI-Aufrufe werden ohne Personenbezug gezählt (keine Benutzerspalte, R-45) und nur über RPCs geschrieben;
--     Tageslimit atomar je Organisation und Tag Europe/Berlin (F-63).
--   * Bekannte Namen (für die Namensentfernung, F-61) liefert eine RPC nur an ADM/VER; sie verlassen den Server nie.

-- =====================================================================
-- Herkunft 'ki_vorschlag' (F-62), Ereignistyp (F-65), Quellen und Dateitypen (F-60)
-- =====================================================================

alter table public.geraet_pruefart drop constraint geraet_pruefart_letzte_pruefung_herkunft_check;
alter table public.geraet_pruefart add constraint geraet_pruefart_letzte_pruefung_herkunft_check
  check (letzte_pruefung_herkunft in ('nachweis', 'pruefbericht', 'plakette', 'import', 'ki_vorschlag', 'unbekannt'));

alter table public.ereignis drop constraint ereignis_typ_check;
alter table public.ereignis add constraint ereignis_typ_check check (typ in (
  'geraet_angelegt', 'frist_freigegeben', 'nachweis_erfasst', 'pruefer_zugewiesen', 'gbu_dokument_gesetzt',
  'geraet_verschoben', 'betriebsstatus_geaendert', 'anlass_erfasst', 'anlass_aufgehoben', 'mangel_erfasst',
  'mangel_kenntnis', 'mangel_behoben', 'bereich_gespeichert', 'mitglied_gespeichert',
  'zuordnung_geaendert', 'etikett_erneuert', 'erinnerung_einstellung_gespeichert', 'geraete_importiert',
  'ki_import_eingestellt'));

alter table public.geraet_import drop constraint geraet_import_quelle_check;
alter table public.geraet_import add constraint geraet_import_quelle_check
  check (quelle in ('datei', 'ki_tabelle', 'ki_dokument'));
alter table public.geraet_import drop constraint geraet_import_datei_typ_check;
alter table public.geraet_import add constraint geraet_import_datei_typ_check
  check (datei_typ in ('xlsx', 'csv', 'pdf', 'bild'));
-- PDF bis 10 MB (F-60); Excel/CSV bleiben über den Dienst auf 5 MB begrenzt.
alter table public.geraet_import drop constraint geraet_import_datei_groesse_check;
alter table public.geraet_import add constraint geraet_import_datei_groesse_check
  check (datei_groesse between 1 and 10485760);
alter table public.geraet_import add column ki_modell text check (ki_modell is null or length(ki_modell) between 1 and 100);
-- Modell genau bei KI-Quelle; PDF/Bild nur aus dem KI-Dokument, Excel/CSV nur aus Datei oder KI-Spaltenvorschlag.
alter table public.geraet_import add constraint geraet_import_ki_modell
  check ((quelle = 'datei') = (ki_modell is null));
alter table public.geraet_import add constraint geraet_import_quelle_typ
  check ((quelle in ('datei', 'ki_tabelle') and datei_typ in ('xlsx', 'csv'))
      or (quelle = 'ki_dokument' and datei_typ in ('pdf', 'bild')));

-- =====================================================================
-- Herkunft-Prüfung: 'import' nur an Geräten aus einem Import, 'ki_vorschlag' nur aus einem KI-Dokument-Import
-- =====================================================================

create or replace function app.pruefart_herkunft_import_pruefen()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.letzte_pruefung_herkunft = 'import'
     and (tg_op = 'INSERT' or old.letzte_pruefung_herkunft is distinct from 'import')
     and not exists (select 1 from public.geraet g where g.id = new.geraet_id and g.import_id is not null) then
    raise exception 'Herkunft „Import aus Datei“ nur beim Import' using errcode = '23514';
  end if;
  if new.letzte_pruefung_herkunft = 'ki_vorschlag'
     and (tg_op = 'INSERT' or old.letzte_pruefung_herkunft is distinct from 'ki_vorschlag')
     and not exists (
       select 1 from public.geraet g join public.geraet_import i on i.id = g.import_id
       where g.id = new.geraet_id and i.quelle = 'ki_dokument'
     ) then
    raise exception 'Herkunft „KI-Vorschlag“ nur beim Import aus einem KI-Dokument' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- geraete_importiert: + modell bei KI-Quelle (F-65).
create or replace function app.geraet_import_ereignis()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
  values (new.organisation_id, null, 'geraete_importiert', auth.uid(), new.erstellt_von_name,
          jsonb_build_object(
            'importId', new.id,
            'quelle', new.quelle,
            'dateiname', new.dateiname,
            'zeilenGesamt', new.zeilen_gesamt,
            'angelegt', new.angelegt,
            'bereichIds', coalesce(app.kontext() -> 'bereichIds', '[]'::jsonb)
          ) || case when new.ki_modell is not null then jsonb_build_object('modell', new.ki_modell) else '{}'::jsonb end);
  return new;
end;
$$;

-- =====================================================================
-- RPC geraete_importieren (F-54) – erweitert um ki_modell und Herkunft 'ki_vorschlag' (nur Quelle ki_dokument)
-- =====================================================================

create or replace function public.geraete_importieren(p_import jsonb, p_geraete jsonb)
returns uuid language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  v_import uuid := coalesce(app.uuid_oder_null(p_import ->> 'id'), gen_random_uuid());
  v_org uuid := app.uuid_oder_null(p_import ->> 'organisation_id');
  v_quelle text := p_import ->> 'quelle';
  v_anzahl integer;
  v_bereiche jsonb;
  v_eintrag jsonb;
  v_zeile text;
  v_geraet uuid;
  v_herkunft text;
  g jsonb;
  p jsonb;
begin
  if jsonb_typeof(p_geraete) is distinct from 'array' then
    raise exception 'Import: Geräteliste fehlt' using errcode = '22023';
  end if;
  v_anzahl := jsonb_array_length(p_geraete);
  if v_anzahl < 1 or v_anzahl > 500 then
    raise exception 'Import: 1 bis 500 Geräte je Import' using errcode = '22023';
  end if;
  if v_org is null then
    raise exception 'Import: Organisation fehlt' using errcode = '22023';
  end if;

  -- Dubletten der Inventarnummer (normalisiert) vor jedem Insert abweisen, mit Zeilennummer (I4a)
  -- gleichzeitige Importe desselben Betriebs nacheinander (Dubletten-Rennen)
  perform pg_advisory_xact_lock(hashtextextended('readyloop_import:' || v_org::text, 0));
  perform app.import_dubletten_pruefen(v_org, p_geraete);

  select coalesce(jsonb_agg(distinct e -> 'geraet' ->> 'bereich_id'), '[]'::jsonb) into v_bereiche
  from jsonb_array_elements(p_geraete) e;

  perform set_config('readyloop.kontext', jsonb_build_object('bereichIds', v_bereiche)::text, true);
  perform set_config('readyloop.import_id', v_import::text, true);
  insert into public.geraet_import (id, organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256,
                                    zeilen_gesamt, angelegt, erstellt_von, ki_modell)
  values (v_import, v_org, v_quelle, p_import ->> 'dateiname', p_import ->> 'datei_typ',
          (p_import ->> 'datei_groesse')::integer, p_import ->> 'datei_sha256', (p_import ->> 'zeilen_gesamt')::integer,
          v_anzahl, auth.uid(), nullif(p_import ->> 'ki_modell', ''));
  perform set_config('readyloop.kontext', '', true);
  perform set_config('readyloop.import_id', '', true);

  for v_eintrag in select value from jsonb_array_elements(p_geraete) loop
    v_zeile := coalesce(v_eintrag ->> 'zeile_nr', '?');
    begin
      g := v_eintrag -> 'geraet';
      if jsonb_typeof(v_eintrag -> 'pruefarten') is distinct from 'array' or jsonb_array_length(v_eintrag -> 'pruefarten') = 0 then
        raise exception 'Mindestens eine Prüfart' using errcode = '23514';
      end if;
      v_geraet := gen_random_uuid();
      insert into public.geraet (id, organisation_id, bereich_id, bezeichnung, inventarnummer, geraetegruppe, kategorie,
                                 hersteller, typ, seriennummer, baujahr, import_id)
      values (v_geraet, v_org, (g ->> 'bereich_id')::uuid, g ->> 'bezeichnung', g ->> 'inventarnummer', g ->> 'geraetegruppe',
              g ->> 'kategorie', g ->> 'hersteller', g ->> 'typ', g ->> 'seriennummer', (g ->> 'baujahr')::integer, v_import);
      for p in select value from jsonb_array_elements(v_eintrag -> 'pruefarten') loop
        v_herkunft := coalesce(p ->> 'letzte_pruefung_herkunft', 'unbekannt');
        if v_herkunft not in ('import', 'unbekannt')
           and not (v_herkunft = 'ki_vorschlag' and v_quelle = 'ki_dokument') then
          raise exception 'Herkunft % ist beim Import nicht erlaubt', v_herkunft using errcode = '23514';
        end if;
        insert into public.geraet_pruefart (organisation_id, geraet_id, katalog_schluessel, bezeichnung,
                                            herstellerfrist_monate, herstellerfrist_quelle, letzte_pruefung,
                                            letzte_pruefung_herkunft)
        values (v_org, v_geraet, p ->> 'katalog_schluessel', p ->> 'bezeichnung', (p ->> 'herstellerfrist_monate')::integer,
                p ->> 'herstellerfrist_quelle', (p ->> 'letzte_pruefung')::date, v_herkunft);
      end loop;
    exception when others then
      raise exception 'Zeile %: %', v_zeile, sqlerrm using errcode = sqlstate;
    end;
  end loop;
  return v_import;
end;
$$;

-- =====================================================================
-- Tabelle ki_einstellung (F-58): je Organisation, fehlt = aus
-- =====================================================================

create table public.ki_einstellung (
  organisation_id uuid primary key references public.organisation (id),
  aktiv boolean not null default false,
  zustimmung_version integer check (zustimmung_version is null or zustimmung_version >= 1),
  modell text check (modell is null or length(modell) between 1 and 100),
  geaendert_von uuid references auth.users (id),
  geaendert_von_name text,
  geaendert_am timestamptz not null default now(),
  constraint ki_einstellung_zustimmung check (not aktiv or zustimmung_version is not null)
);

alter table public.ki_einstellung enable row level security;

revoke all on public.ki_einstellung from anon;
revoke delete, truncate on public.ki_einstellung from authenticated;
grant select, insert, update on public.ki_einstellung to authenticated;

-- SELECT ADM und VER (VER braucht nur aktiv); INSERT/UPDATE nur ADM; kein DELETE.
create policy ki_einstellung_select on public.ki_einstellung
  for select to authenticated using (app.hat_rolle(organisation_id, array['admin', 'verantwortlicher']));
create policy ki_einstellung_insert on public.ki_einstellung
  for insert to authenticated with check (app.hat_rolle(organisation_id, array['admin']));
create policy ki_einstellung_update on public.ki_einstellung
  for update to authenticated using (app.hat_rolle(organisation_id, array['admin']))
  with check (app.hat_rolle(organisation_id, array['admin']));

-- Stempel: geaendert_* aus der Sitzung; Organisation nicht änderbar.
create or replace function app.ki_einstellung_stempeln()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' and new.organisation_id is distinct from old.organisation_id then
    raise exception 'Organisation der KI-Einstellung ist nicht änderbar' using errcode = '42501';
  end if;
  new.geaendert_von := auth.uid();
  new.geaendert_von_name := case when auth.uid() is null then null else app.akteur_name(new.organisation_id) end;
  new.geaendert_am := now();
  return new;
end;
$$;

create trigger ki_einstellung_stempeln before insert or update on public.ki_einstellung
  for each row execute function app.ki_einstellung_stempeln();

-- Ereignis ki_import_eingestellt (F-65): aktiv, zustimmungVersion, modell.
create or replace function app.ki_einstellung_ereignis()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
  values (new.organisation_id, null, 'ki_import_eingestellt', auth.uid(), coalesce(new.geaendert_von_name, 'System'),
          jsonb_build_object('aktiv', new.aktiv, 'zustimmungVersion', new.zustimmung_version, 'modell', new.modell));
  return new;
end;
$$;

create trigger ki_einstellung_ereignis after insert or update on public.ki_einstellung
  for each row execute function app.ki_einstellung_ereignis();

-- =====================================================================
-- Tabelle ki_aufruf (F-63): Zähler ohne Personenbezug; nur über RPCs
-- =====================================================================

create table public.ki_aufruf (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisation (id),
  zeitpunkt timestamptz not null default now(),
  datum date not null default app.heute(),
  quelle text not null check (quelle in ('tabelle', 'pdf', 'bild')),
  modell text not null check (length(modell) between 1 and 100),
  status text not null default 'reserviert' check (status in ('reserviert', 'ok', 'fehler', 'abgelehnt')),
  token_ein integer check (token_ein is null or token_ein >= 0),
  token_aus integer check (token_aus is null or token_aus >= 0)
  -- bewusst KEINE Benutzerspalte (R-45) und KEIN Inhalt (F-61, F-64)
);
create index on public.ki_aufruf (organisation_id, datum);

alter table public.ki_aufruf enable row level security;
-- Keine Policies: authenticated sieht 0 Zeilen und schreibt nichts direkt; anon hat keinen Zugriff.
revoke all on public.ki_aufruf from anon;
revoke insert, update, delete, truncate on public.ki_aufruf from authenticated;
grant select on public.ki_aufruf to authenticated;

-- =====================================================================
-- RPCs (security definer, nur ADM/VER der Organisation)
-- =====================================================================

-- Reserviert atomar einen Aufruf; null = Tageslimit erreicht (der abgelehnte Versuch wird gezählt, ohne Person).
create or replace function public.ki_aufruf_reservieren(p_org uuid, p_quelle text, p_modell text)
returns uuid language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_anzahl integer;
  v_id uuid;
begin
  if not app.hat_rolle(p_org, array['admin', 'verantwortlicher']) then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  if not exists (select 1 from public.ki_einstellung e where e.organisation_id = p_org and e.aktiv) then
    raise exception 'KI-Import ist nicht eingeschaltet' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_org::text || app.heute()::text));
  select count(*) into v_anzahl from public.ki_aufruf a
  where a.organisation_id = p_org and a.datum = app.heute() and a.status <> 'abgelehnt';
  if v_anzahl >= 20 then
    insert into public.ki_aufruf (organisation_id, datum, quelle, modell, status)
    values (p_org, app.heute(), p_quelle, p_modell, 'abgelehnt');
    return null;
  end if;
  insert into public.ki_aufruf (organisation_id, datum, quelle, modell, status)
  values (p_org, app.heute(), p_quelle, p_modell, 'reserviert')
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.ki_aufruf_abschliessen(p_id uuid, p_status text, p_token_ein int, p_token_aus int)
returns void language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  if p_status is null or p_status not in ('ok', 'fehler') then
    raise exception 'Status ok oder fehler' using errcode = '22023';
  end if;
  update public.ki_aufruf a
  set status = p_status, token_ein = p_token_ein, token_aus = p_token_aus
  where a.id = p_id and a.status = 'reserviert'
    and app.hat_rolle(a.organisation_id, array['admin', 'verantwortlicher']);
  if not found then
    raise exception 'KI-Aufruf nicht gefunden oder schon abgeschlossen' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.ki_aufrufe_heute(p_org uuid)
returns integer language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not app.hat_rolle(p_org, array['admin', 'verantwortlicher']) then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  return (select count(*)::integer from public.ki_aufruf a
          where a.organisation_id = p_org and a.datum = app.heute() and a.status <> 'abgelehnt');
end;
$$;

-- F-61 (b): Anzeigenamen aller Mitgliedschaften (auch inaktive) und Prüfernamen aus Nachweisen – nur für die
-- Namensentfernung vor dem KI-Aufruf.
create or replace function public.ki_bekannte_namen(p_org uuid)
returns text[] language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not app.hat_rolle(p_org, array['admin', 'verantwortlicher']) then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  return coalesce((
    select array_agg(n order by n)
    from (
      select distinct trim(m.anzeigename) as n from public.mitgliedschaft m where m.organisation_id = p_org
      union
      select distinct trim(x.pruefer_name) from public.nachweis x where x.organisation_id = p_org
    ) namen
    where n <> ''
  ), '{}');
end;
$$;

-- =====================================================================
-- Rechte
-- =====================================================================

revoke execute on function app.pruefart_herkunft_import_pruefen() from public, anon;
revoke execute on function app.geraet_import_ereignis() from public, anon;
revoke execute on function app.ki_einstellung_stempeln() from public, anon;
revoke execute on function app.ki_einstellung_ereignis() from public, anon;
revoke execute on function public.geraete_importieren(jsonb, jsonb) from public, anon;
revoke execute on function public.ki_aufruf_reservieren(uuid, text, text) from public, anon;
revoke execute on function public.ki_aufruf_abschliessen(uuid, text, int, int) from public, anon;
revoke execute on function public.ki_aufrufe_heute(uuid) from public, anon;
revoke execute on function public.ki_bekannte_namen(uuid) from public, anon;
grant execute on function public.geraete_importieren(jsonb, jsonb), public.ki_aufruf_reservieren(uuid, text, text),
  public.ki_aufruf_abschliessen(uuid, text, int, int), public.ki_aufrufe_heute(uuid), public.ki_bekannte_namen(uuid)
  to authenticated;
