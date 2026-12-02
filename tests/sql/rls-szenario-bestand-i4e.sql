-- Szenario Backfill I4e (Review): Bestandsgeräte, die vor der Migration ausgemustert waren.
-- Jede Zeile: "<Fall> (erw. <Erwartung>): <Ergebnis>".
\set ON_ERROR_STOP 1
\pset tuples_only on
\pset format unaligned
create or replace function public.t(sql text) returns text language plpgsql as $$
declare n bigint;
begin
  execute sql; get diagnostics n = row_count; return 'OK ' || n;
exception when others then return 'FEHLER ' || sqlerrm;
end $$;
create or replace function public.q(sql text) returns text language plpgsql as $$
declare r text;
begin execute 'select string_agg(x::text, '','' order by x::text) from (' || sql || ') s(x)' into r; return coalesce(r,'-'); end $$;

select 'Bestand ausgemustert: Zeitpunkt unbekannt, Grund, Zuordnung gelöst (erw. true|Ausgemustert vor Inkrement 4 (Bestand, Zeitpunkt unbekannt)|true): ' || q($$select (ausgemustert_am is null) || '|' || ausgemustert_grund || '|' || (zugeordnet_an is null) from geraet where id = 'b0000000-0000-0000-0000-000000000e01'$$);
select 'Aktives Bestandsgerät unverändert (erw. true|true|false): ' || q($$select (ausgemustert_am is null) || '|' || (ausgemustert_grund is null) || '|' || (zugeordnet_an is null) from geraet where id = 'b0000000-0000-0000-0000-000000000e02'$$);
select 'Austritt der Mitarbeiterin (erw. OK 1): ' || t($$update mitgliedschaft set aktiv = false where id = 'b0000000-0000-0000-0000-0000000000d1'$$);
select 'Zuordnung des aktiven Geräts gelöst (erw. true): ' || q($$select zugeordnet_an is null from geraet where id = 'b0000000-0000-0000-0000-000000000e02'$$);
select 'Zeitpunkt ohne Status und Grund (erw. FEHLER): ' || t($$insert into geraet (organisation_id, bereich_id, bezeichnung, geraetegruppe, kategorie, ausgemustert_am, ausgemustert_grund) values ('b0000000-0000-0000-0000-0000000000a1','b0000000-0000-0000-0000-0000000000c1','Altgerät','sonstiges','ortsgebunden',now(),null)$$);
