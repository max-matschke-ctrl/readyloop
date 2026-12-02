-- Altdaten vor der Migration 20261206000000_lebenszyklus (läuft unmittelbar davor, siehe tests/hilfen/pg-migration.ts):
-- ein vor I4e (durch die Plattform) ausgemustertes, einer Mitarbeiterin zugeordnetes Gerät und ein aktives Gerät.
\set ON_ERROR_STOP 1
insert into auth.users (id, email) values ('b0b0b0b0-0000-0000-0000-000000000001', 'ma-bestand');
insert into organisation (id, name) values ('b0000000-0000-0000-0000-0000000000a1', 'Bestand');
insert into standort (id, organisation_id, name) values ('b0000000-0000-0000-0000-0000000000b1', 'b0000000-0000-0000-0000-0000000000a1', 'Werk');
insert into bereich (id, organisation_id, standort_id, name, einsatzort) values
 ('b0000000-0000-0000-0000-0000000000c1', 'b0000000-0000-0000-0000-0000000000a1', 'b0000000-0000-0000-0000-0000000000b1', 'Lager', 'lager_logistik');
insert into mitgliedschaft (id, organisation_id, benutzer_id, anzeigename, rolle) values
 ('b0000000-0000-0000-0000-0000000000d1', 'b0000000-0000-0000-0000-0000000000a1', 'b0b0b0b0-0000-0000-0000-000000000001', 'Mia Bestand', 'mitarbeiter');
insert into geraet (id, organisation_id, bereich_id, bezeichnung, geraetegruppe, kategorie, betriebsstatus, angelegt_am, zugeordnet_an) values
 ('b0000000-0000-0000-0000-000000000e01', 'b0000000-0000-0000-0000-0000000000a1', 'b0000000-0000-0000-0000-0000000000c1', 'Alter Gurt', 'sonstiges', 'personenbezogen', 'ausgemustert', '2024-03-01T08:00:00Z', 'b0b0b0b0-0000-0000-0000-000000000001'),
 ('b0000000-0000-0000-0000-000000000e02', 'b0000000-0000-0000-0000-0000000000a1', 'b0000000-0000-0000-0000-0000000000c1', 'Neuer Gurt', 'sonstiges', 'personenbezogen', 'in_betrieb', '2024-03-01T08:00:00Z', 'b0b0b0b0-0000-0000-0000-000000000001');
