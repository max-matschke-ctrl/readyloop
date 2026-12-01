-- Readyloop Inkrement I4a: Excel/CSV-Import (BE-34)
-- Grundlage: docs/requirements.md §3e (F-49 bis F-57), §5 (geraet_import, geraet.import_id, Herkunft import), §6 „RLS I4a“;
-- docs/backlog.md §12 BE-34. Frühere Migrationen bleiben unverändert.
-- Grundsätze:
--   * Import legt nur Geräte mit Prüfarten an (wie geraet_anlegen). Nie Fristen: die RPC liest keine Frist-Spalten,
--     die Insert-Policy auf geraet_pruefart verbietet sie zusätzlich (F-55).
--   * Atomar: Import-Zeile, alle Geräte, Prüfarten, Tokens und Ereignisse in einer Transaktion; jede Verletzung
--     (RLS, Unique, Check) bricht alles ab, der Fehlertext nennt die Zeilennummer der Datei (F-54).
--   * geraet_import ist unveränderlich (kein UPDATE/DELETE, auch nicht für service_role) und enthält keine Datei
--     und keinen Inhalt – nur Name, Typ, Größe, SHA-256 und Zahlen (F-50, F-56).
--   * Dubletten über alle Geräte der Organisation; Geräte-ID nur im Sichtbereich (RPC import_dubletten, F-53).

-- =====================================================================
-- Herkunft 'import' (F-55) und Ereignistyp (F-56)
-- =====================================================================

alter table public.geraet_pruefart drop constraint geraet_pruefart_letzte_pruefung_herkunft_check;
alter table public.geraet_pruefart add constraint geraet_pruefart_letzte_pruefung_herkunft_check
  check (letzte_pruefung_herkunft in ('nachweis', 'pruefbericht', 'plakette', 'import', 'unbekannt'));
-- Konsistenz-Check letzte_pruefung_herkunft (Datum ⇔ Herkunft ≠ unbekannt) aus init bleibt unverändert.

alter table public.ereignis drop constraint ereignis_typ_check;
alter table public.ereignis add constraint ereignis_typ_check check (typ in (
  'geraet_angelegt', 'frist_freigegeben', 'nachweis_erfasst', 'pruefer_zugewiesen', 'gbu_dokument_gesetzt',
  'geraet_verschoben', 'betriebsstatus_geaendert', 'anlass_erfasst', 'anlass_aufgehoben', 'mangel_erfasst',
  'mangel_kenntnis', 'mangel_behoben', 'bereich_gespeichert', 'mitglied_gespeichert',
  'zuordnung_geaendert', 'etikett_erneuert', 'erinnerung_einstellung_gespeichert', 'geraete_importiert'));

-- =====================================================================
-- Tabelle geraet_import (F-56) und geraet.import_id
-- =====================================================================

create table public.geraet_import (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisation (id),
  quelle text not null check (quelle in ('datei')),
  dateiname text not null check (length(dateiname) between 1 and 200),
  datei_typ text not null check (datei_typ in ('xlsx', 'csv')),
  datei_groesse integer not null check (datei_groesse between 1 and 5242880),
  datei_sha256 text not null check (datei_sha256 ~ '^[0-9a-f]{64}$'),
  zeilen_gesamt integer not null check (zeilen_gesamt between 1 and 500),
  angelegt integer not null,
  erstellt_von uuid not null references auth.users (id),
  erstellt_von_name text not null default '',
  erstellt_am timestamptz not null default now(),
  unique (id, organisation_id),
  constraint geraet_import_angelegt check (angelegt between 1 and zeilen_gesamt)
);
create index on public.geraet_import (organisation_id, erstellt_am desc);
create index on public.geraet_import (erstellt_von);

alter table public.geraet add column import_id uuid;
alter table public.geraet add constraint geraet_import_fk
  foreign key (import_id, organisation_id) references public.geraet_import (id, organisation_id);
create index on public.geraet (import_id) where import_id is not null;

alter table public.geraet_import enable row level security;

revoke all on public.geraet_import from anon;
revoke update, delete, truncate on public.geraet_import from authenticated;
grant select, insert on public.geraet_import to authenticated;

-- Sicht (F-56): admin alle der Organisation; verantwortlicher nur eigene Importe. SIF, PRF, MA nichts.
create policy geraet_import_select on public.geraet_import
  for select to authenticated using (
    app.hat_rolle(organisation_id, array['admin'])
    or (app.hat_rolle(organisation_id, array['verantwortlicher']) and erstellt_von = auth.uid())
  );

-- geraet.importieren (F-49): admin, verantwortlicher; nur als sich selbst. Bereiche prüfen die Geräte-Policies.
-- Nur über die RPC geraete_importieren: sie setzt transaktionslokal readyloop.import_id auf die neue Import-ID
-- (über PostgREST nicht setzbar). Ein direkter INSERT durch ADM/VER scheitert daher an der Policy.
create policy geraet_import_insert on public.geraet_import
  for insert to authenticated with check (
    app.hat_rolle(organisation_id, array['admin', 'verantwortlicher'])
    and erstellt_von = auth.uid()
    and id = app.uuid_oder_null(current_setting('readyloop.import_id', true))
  );
-- Keine UPDATE-/DELETE-Policy.

-- =====================================================================
-- Trigger
-- =====================================================================

-- Stempel: erstellt_von (Sitzung), Name, Zeitpunkt.
create or replace function app.geraet_import_stempeln()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  -- Nur über geraete_importieren (zusätzlich zur Policy; greift auch, falls RLS einmal umgangen würde).
  if auth.uid() is not null and new.id is distinct from app.uuid_oder_null(current_setting('readyloop.import_id', true)) then
    raise exception 'Importe entstehen nur über geraete_importieren' using errcode = '42501';
  end if;
  new.erstellt_von := coalesce(auth.uid(), new.erstellt_von);
  new.erstellt_von_name := app.akteur_name(new.organisation_id);
  new.erstellt_am := now();
  return new;
end;
$$;

create trigger geraet_import_stempeln before insert on public.geraet_import
  for each row execute function app.geraet_import_stempeln();

-- Unveränderlich, auch für service_role (Ereignis-Muster aus init).
create trigger geraet_import_append_only before update or delete on public.geraet_import
  for each row execute function app.verbiete_aenderung();

-- Ereignis geraete_importiert (Organisation, ohne Gerät); bereichIds setzt geraete_importieren über readyloop.kontext.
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
          ));
  return new;
end;
$$;

create trigger geraet_import_ereignis after insert on public.geraet_import
  for each row execute function app.geraet_import_ereignis();

-- geraet_angelegt: + importId, wenn das Gerät aus einem Import stammt (F-56).
create or replace function app.geraet_angelegt()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
  values (new.organisation_id, new.id, 'geraet_angelegt', auth.uid(), app.akteur_name(new.organisation_id),
          jsonb_build_object('bezeichnung', new.bezeichnung, 'bereichId', new.bereich_id)
            || case when new.import_id is not null then jsonb_build_object('importId', new.import_id) else '{}'::jsonb end);
  return new;
end;
$$;

-- import_id nur für den Import derselben Person in derselben Transaktion (kein nachträgliches Zuordnen;
-- UPDATE der Spalte ist ohnehin nicht freigegeben). Ohne auth.uid() (Service-Role) genügt der Fremdschlüssel.
create or replace function app.geraet_import_id_pruefen()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.import_id is not null and auth.uid() is not null and not exists (
    select 1 from public.geraet_import i
    where i.id = new.import_id and i.organisation_id = new.organisation_id
      and i.erstellt_von = auth.uid() and i.erstellt_am = now()
  ) then
    raise exception 'Gerät kann nur im laufenden eigenen Import einem Import zugeordnet werden' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger geraet_import_id_pruefen before insert on public.geraet
  for each row execute function app.geraet_import_id_pruefen();

-- Herkunft 'import' nur an Geräten aus einem Import (F-55).
create or replace function app.pruefart_herkunft_import_pruefen()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.letzte_pruefung_herkunft = 'import'
     and (tg_op = 'INSERT' or old.letzte_pruefung_herkunft is distinct from 'import')
     and not exists (select 1 from public.geraet g where g.id = new.geraet_id and g.import_id is not null) then
    raise exception 'Herkunft „Import aus Datei“ nur beim Import' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger geraet_pruefart_herkunft_import before insert or update of letzte_pruefung_herkunft on public.geraet_pruefart
  for each row execute function app.pruefart_herkunft_import_pruefen();

-- =====================================================================
-- Dubletten vor dem Insert (F-53, Review I4b): Inventarnummer normalisiert wie normalisiereNummer
-- (src/domain/import.ts: trim, Leerraum und Bindestriche entfernt, klein) – innerhalb der Liste und im ganzen Betrieb
-- (security definer, damit auch Geräte außerhalb des eigenen Sichtbereichs zählen). Der eindeutige Index
-- geraet_inventarnummer greift nur exakt; „L 003“ neben „L-003“ fängt erst diese Prüfung. Seriennummern sind nur
-- eine Warnung (Q-72) und werden nicht abgewiesen.
-- =====================================================================

create or replace function app.import_dubletten_pruefen(p_org uuid, p_geraete jsonb)
returns void language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_zeile text;
  v_wert text;
  v_erste text;
begin
  -- ohne auth.uid() (Service-Role) wie geraete_importieren selbst ohne Rollenprüfung
  if auth.uid() is not null and not app.hat_rolle(p_org, array['admin', 'verantwortlicher']) then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  if jsonb_typeof(p_geraete) is distinct from 'array' then
    raise exception 'Import: Geräteliste fehlt' using errcode = '22023';
  end if;

  -- in der Liste: zweites Vorkommen mit Zeile des ersten
  select d.zeile, d.wert, d.erste into v_zeile, v_wert, v_erste
  from (
    select w.ord, w.zeile, w.wert, first_value(w.zeile) over (partition by w.n order by w.ord) as erste,
           row_number() over (partition by w.n order by w.ord) as rn
    from (
      select t.ord, coalesce(t.e ->> 'zeile_nr', '?') as zeile, t.e -> 'geraet' ->> 'inventarnummer' as wert,
             lower(regexp_replace(trim(t.e -> 'geraet' ->> 'inventarnummer'), '[\s-]+', '', 'g')) as n
      from jsonb_array_elements(p_geraete) with ordinality as t(e, ord)
    ) w
    where w.n <> ''
  ) d
  where d.rn > 1
  order by d.ord
  limit 1;
  if found then
    raise exception 'Zeile %: Inventarnummer % steht schon in Zeile %', v_zeile, v_wert, v_erste using errcode = '23505';
  end if;

  -- im Betrieb (alle Bereiche)
  select w.zeile, w.wert into v_zeile, v_wert
  from (
    select t.ord, coalesce(t.e ->> 'zeile_nr', '?') as zeile, t.e -> 'geraet' ->> 'inventarnummer' as wert,
           lower(regexp_replace(trim(t.e -> 'geraet' ->> 'inventarnummer'), '[\s-]+', '', 'g')) as n
    from jsonb_array_elements(p_geraete) with ordinality as t(e, ord)
  ) w
  where w.n <> '' and exists (
    select 1 from public.geraet g
    where g.organisation_id = p_org and g.inventarnummer is not null
      and lower(regexp_replace(trim(g.inventarnummer), '[\s-]+', '', 'g')) = w.n
  )
  order by w.ord
  limit 1;
  if found then
    raise exception 'Zeile %: Inventarnummer % ist bereits vergeben', v_zeile, v_wert using errcode = '23505';
  end if;
end;
$$;

-- =====================================================================
-- RPC geraete_importieren (F-54): atomar, security invoker (RLS des Aufrufenden greift)
-- p_import: organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt (id optional).
-- p_geraete: [{ zeile_nr, geraet: { bereich_id, bezeichnung, inventarnummer, seriennummer, hersteller, typ, baujahr,
--             kategorie, geraetegruppe }, pruefarten: [{ katalog_schluessel, bezeichnung, herstellerfrist_monate,
--             herstellerfrist_quelle, letzte_pruefung, letzte_pruefung_herkunft }] }]
-- Frist-Spalten werden nicht gelesen. Herkunft nur 'import' oder 'unbekannt'.
-- =====================================================================

create or replace function public.geraete_importieren(p_import jsonb, p_geraete jsonb)
returns uuid language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  v_import uuid := coalesce(app.uuid_oder_null(p_import ->> 'id'), gen_random_uuid());
  v_org uuid := app.uuid_oder_null(p_import ->> 'organisation_id');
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

  -- Dubletten der Inventarnummer (normalisiert) vor jedem Insert abweisen, mit Zeilennummer
  -- gleichzeitige Importe desselben Betriebs nacheinander (Dubletten-Rennen)
  perform pg_advisory_xact_lock(hashtextextended('readyloop_import:' || v_org::text, 0));
  perform app.import_dubletten_pruefen(v_org, p_geraete);

  select coalesce(jsonb_agg(distinct e -> 'geraet' ->> 'bereich_id'), '[]'::jsonb) into v_bereiche
  from jsonb_array_elements(p_geraete) e;

  -- ohne RETURNING: die SELECT-Policy wird im selben Statement nicht gebraucht
  perform set_config('readyloop.kontext', jsonb_build_object('bereichIds', v_bereiche)::text, true);
  perform set_config('readyloop.import_id', v_import::text, true);
  insert into public.geraet_import (id, organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256,
                                    zeilen_gesamt, angelegt, erstellt_von)
  values (v_import, v_org, p_import ->> 'quelle', p_import ->> 'dateiname', p_import ->> 'datei_typ',
          (p_import ->> 'datei_groesse')::integer, p_import ->> 'datei_sha256', (p_import ->> 'zeilen_gesamt')::integer,
          v_anzahl, auth.uid());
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
        if v_herkunft not in ('import', 'unbekannt') then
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
-- RPC import_dubletten (F-53): existiert der Wert in der Organisation? Geräte-ID nur im Sichtbereich.
-- Vergleich wie normalisiereNummer (src/domain/import.ts): trim, Leerraum und Bindestriche entfernt, klein
-- („l 003“ = „L-003“).
-- =====================================================================

create or replace function public.import_dubletten(p_org uuid, p_inventarnummern text[], p_seriennummern text[])
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_inv text[];
  v_sn text[];
begin
  if not app.hat_rolle(p_org, array['admin', 'verantwortlicher']) then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  if coalesce(cardinality(p_inventarnummern), 0) > 500 or coalesce(cardinality(p_seriennummern), 0) > 500 then
    raise exception 'Höchstens 500 Werte je Liste' using errcode = '22023';
  end if;
  select coalesce(array_agg(lower(regexp_replace(trim(x), '[\s-]+', '', 'g'))), '{}') into v_inv
  from unnest(coalesce(p_inventarnummern, '{}')) x;
  select coalesce(array_agg(lower(regexp_replace(trim(x), '[\s-]+', '', 'g'))), '{}') into v_sn
  from unnest(coalesce(p_seriennummern, '{}')) x;

  return jsonb_build_object(
    'inventarnummern', coalesce((
      select jsonb_agg(jsonb_build_object('wert', t.wert, 'geraet_id', t.geraet_id) order by t.wert)
      from (
        select distinct on (n.wert) n.wert, case when app.sieht_geraet(g.id) then g.id end as geraet_id
        from public.geraet g
        cross join lateral (select lower(regexp_replace(trim(g.inventarnummer), '[\s-]+', '', 'g')) as wert) n
        where g.organisation_id = p_org and g.inventarnummer is not null and n.wert = any (v_inv)
        order by n.wert, app.sieht_geraet(g.id) desc, g.id
      ) t
    ), '[]'::jsonb),
    'seriennummern', coalesce((
      select jsonb_agg(jsonb_build_object('wert', t.wert, 'geraet_id', t.geraet_id) order by t.wert)
      from (
        select distinct on (n.wert) n.wert, case when app.sieht_geraet(g.id) then g.id end as geraet_id
        from public.geraet g
        cross join lateral (select lower(regexp_replace(trim(g.seriennummer), '[\s-]+', '', 'g')) as wert) n
        where g.organisation_id = p_org and g.seriennummer is not null and n.wert = any (v_sn)
        order by n.wert, app.sieht_geraet(g.id) desc, g.id
      ) t
    ), '[]'::jsonb)
  );
end;
$$;

-- =====================================================================
-- Rechte
-- =====================================================================

revoke execute on function app.geraet_import_stempeln() from public, anon;
revoke execute on function app.geraet_import_ereignis() from public, anon;
revoke execute on function app.geraet_angelegt() from public, anon;
revoke execute on function app.geraet_import_id_pruefen() from public, anon;
revoke execute on function app.pruefart_herkunft_import_pruefen() from public, anon;
revoke execute on function public.geraete_importieren(jsonb, jsonb) from public, anon;
revoke execute on function public.import_dubletten(uuid, text[], text[]) from public, anon;
grant execute on function public.geraete_importieren(jsonb, jsonb), public.import_dubletten(uuid, text[], text[])
  to authenticated;
revoke execute on function app.import_dubletten_pruefen(uuid, jsonb) from public, anon;
grant execute on function app.import_dubletten_pruefen(uuid, jsonb) to authenticated; -- für geraete_importieren (invoker)
