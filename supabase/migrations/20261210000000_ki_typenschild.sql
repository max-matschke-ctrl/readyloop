-- Readyloop: Typenschild-Foto auslesen (Mitarbeiter-Vorschlag und Anlegen-Formular)
-- Mitarbeiter dürfen die KI nur für Typenschild-Fotos (quelle 'bild') nutzen: Aufruf reservieren und abschließen.
-- Sie lesen nichts aus ki_einstellung (Zustimmungstext, Modell), sondern nur über ki_import_aktiv, ob die Admin-
-- Einwilligung gilt (ja/nein). Das Tageslimit (20 je Tag und Organisation) gilt gemeinsam; Mitarbeiter-Aufrufe haben
-- darin ein eigenes Teilkontingent (höchstens 8), damit ADM/VER nie ausgesperrt werden (auch nicht per Direktaufruf
-- der RPC). Gezählt wird nach Kontingent (Rollenart), nicht nach Person. Keine Personennamen für Mitarbeiter
-- (ki_bekannte_namen bleibt ADM/VER). Frühere Migrationen bleiben unverändert.

-- Kontingent je Aufruf: 'buero' (ADM/VER) oder 'mitarbeiter'. Bestand: 'buero' (vorher durften nur ADM/VER).
alter table public.ki_aufruf
  add column kontingent text not null default 'buero' check (kontingent in ('buero', 'mitarbeiter'));

create or replace function public.ki_aufruf_reservieren(p_org uuid, p_quelle text, p_modell text)
returns uuid language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_kontingent text;
  v_anzahl integer;
  v_anzahl_ma integer;
  v_id uuid;
begin
  if app.hat_rolle(p_org, array['admin', 'verantwortlicher']) then
    v_kontingent := 'buero';
  elsif p_quelle = 'bild' and app.hat_rolle(p_org, array['mitarbeiter']) then
    v_kontingent := 'mitarbeiter';
  else
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  if not exists (select 1 from public.ki_einstellung e where e.organisation_id = p_org and e.aktiv) then
    raise exception 'KI-Import ist nicht eingeschaltet' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_org::text || app.heute()::text));
  select count(*), count(*) filter (where a.kontingent = 'mitarbeiter') into v_anzahl, v_anzahl_ma
  from public.ki_aufruf a
  where a.organisation_id = p_org and a.datum = app.heute() and a.status <> 'abgelehnt';
  if v_anzahl >= 20 or (v_kontingent = 'mitarbeiter' and v_anzahl_ma >= 8) then
    insert into public.ki_aufruf (organisation_id, datum, quelle, modell, status, kontingent)
    values (p_org, app.heute(), p_quelle, p_modell, 'abgelehnt', v_kontingent);
    return null;
  end if;
  insert into public.ki_aufruf (organisation_id, datum, quelle, modell, status, kontingent)
  values (p_org, app.heute(), p_quelle, p_modell, 'reserviert', v_kontingent)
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
    and (
      app.hat_rolle(a.organisation_id, array['admin', 'verantwortlicher'])
      or (a.quelle = 'bild' and app.hat_rolle(a.organisation_id, array['mitarbeiter']))
    );
  if not found then
    raise exception 'KI-Aufruf nicht gefunden oder schon abgeschlossen' using errcode = '42501';
  end if;
end;
$$;

-- Nur ja/nein für Mitglieder (ADM, VER, MA) der Organisation.
create or replace function public.ki_import_aktiv(p_org uuid)
returns boolean language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not app.hat_rolle(p_org, array['admin', 'verantwortlicher', 'mitarbeiter']) then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  return exists (select 1 from public.ki_einstellung e where e.organisation_id = p_org and e.aktiv);
end;
$$;

revoke execute on function public.ki_import_aktiv(uuid) from public, anon;
grant execute on function public.ki_import_aktiv(uuid) to authenticated;
