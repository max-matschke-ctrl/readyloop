# Backlog Readyloop

Stand 02.12.2026: I1–I4 erledigt (main 2217b6d). **Geplant (Freigabe Max 02.12.2026): Inkrement 5** – NFC, PWA, Offline-Lesen, Foto zum Mangel auf Branch `inkrement-5`; Pakete §19, Vertrag §20, neues Gate G-5c. Vorher: Stand 01.12.2026, zweite Runde (I3M, I3, I3K, I4a, I4b erledigt, main b7c6833; Branch `inkrement-4`. **Geplant (Max 01.12.2026): I4c Export zuerst, dann I4d Sofortmeldung, I4e Gerätelebenszyklus**; dazu FE-15a (freigegeben) und Rest R-I3-1. Pakete §16, Vertrag §17; spätere Inkremente §18. Offen: Gates G-4/G-5/G-5a/G-6/G-7, neu G-5b) · Anforderungen: `docs/requirements.md` (IDs R-xx, P-xx, F-x, US-xx, Q-x)

## 1. Inkremente

| Inkr. | Inhalt | Anforderungen | Ergebnis |
|---|---|---|---|
| **I1** | Datenmodell + RLS, Domäne (Regel-Engine, Status, Rechte), Katalog-Entwurf, Büro-Web-App, Prüfer-Ansicht minimal, Demo-Modus | R-01, R-02 (Teil), R-04, R-05, R-08 (Teil), R-09 (Teil), R-16 (Teil), R-18 (Teil), R-19, R-22 (Teil), R-23, R-24 (Teil), R-28 (Teil), R-31 (Teil), R-40 (Entwurf), P-01–P-06 | lauffähige Demo ohne Datenbank, `npm run build` grün · **erledigt (auf main)** |
| **I2** | Supabase-Betrieb: Supabase-Repository, Login E-Mail/Passwort, Verwaltung Bereiche/Mitglieder, Prüfer einladen/zuweisen, Mängel, Frist nach Ergebnis, Anlassprüfung, außer Betrieb, Gerät verschieben, Prüferqualifikation (Warnung), GBU-Verweis je Prüfart, Demo-Schutz (Q-9), pgTAP-Tests für RLS | R-06, R-07, R-08, R-10, R-11, R-12, R-22, R-24, R-28 | Pilotfähiges Büro mit echter DB · Pakete §4, Vertrag §5 |
| **I3M** | **Mitarbeiter (nächstes Inkrement, vor I3):** Rolle MA in Demo und Login, Einladung durch ADM/VER, „Meine Geräte“, Übernahme/Rückgabe per QR-Link und Suche, Zuordnung personenbezogener Geräte, Mangel melden, öffentliche QR-Seite `/g/[token]`, QR-Etiketten mit Prüfplakette, Datensparsamkeit (90 Tage), responsive am Handy und am Büro-PC | R-03 (QR), R-09, R-12 (Meldung), R-20 (QR), R-38 (responsive), R-45, P-09; F-20–F-29; US-17, US-18, US-27–US-33 | Pakete §6, Vertrag §7. **Erledigt (Branch `mitarbeiter`, inkl. Review-Fixes `20261129000000_review_i3m.sql`)** außer FE-15a (wartet auf Freigabe Max zu Designsystem §9.7). Pilotnutzung erst nach Gate G-4; Supabase-Betrieb erst nach G-5 |
| **I3** | **E-Mail-Erinnerungen:** Fälligkeitsjob mit Staffel 90/60/30 je Bereich, Eskalation VER → SIF → ADM/GF (0/7/14), Prüfer-Wochenübersicht, Hinweis „Nicht verwenden“ an MA, Sammelmail (1 je Empfänger und Tag), Idempotenz, Versandprotokoll mit Bounce-Status, Resend-Adapter + Mail-Vorschau, Auslöser Vercel Cron und `pg_cron`/`pg_net`, Einstellungen je Bereich, persönliche Abmeldung; Bugfix QR-Seite | R-16, R-17, R-24, R-45, P-10; F-30–F-43; US-34–US-43; Q-47–Q-60 | Pakete §8, Vertrag §9. **Erledigt (Branch `erinnerungen`, Commits 900881a, a5672ba, FE-18a–FE-21)**; Stand siehe §8.0. Supabase-Betrieb erst nach G-5, echter Versand erst nach Gate G-6 |
| **I3K** | **Kompakte Mitarbeiter-Ansicht:** je Gerät nur drei Aussagen (offene Mängel? verwendbar? aktuell geprüft?) in „Meine Geräte“, Gerätesuche MA und QR-Seite; Domänenfunktion `kompaktAussagen`; Prüfnachweis auf der QR-Seite eingeklappt; Übernahme bei unbekanntem Prüfdatum bleibt möglich (Regressionstests). Keine Rechte-, RLS- oder Migrationsänderung | R-03, R-09, P-11; F-44–F-48; US-44–US-46; Q-61–Q-66 | Pakete §10, Vertrag §11 · **erledigt (main b7c6833)** |
| **I4a** | **Excel/CSV-Import (aus I4 vorgezogen):** Upload `.xlsx`/`.csv`, Spaltenzuordnung mit Vorschlag, Vorgaben und Auswahl je Zeile, Vorschau mit Validierung und Dubletten, atomare Übernahme nach Bestätigung, Herkunft `import`, Protokoll und Ereignisse, Demo-Beispieldatei | R-27, R-19, R-24; F-49–F-57; US-16, US-47–US-50; Q-67–Q-76; Gate G-5a | Pakete §12, Vertrag §13 · **erledigt (main b7c6833)** |
| **I4b** | **KI-Import, optional (aus I6 vorgezogen):** `KiAdapter` + Claude + Fake, Admin-Schalter mit Zustimmung, Spaltenvorschlag für unklare Excel-Dateien, PDF-Text und Typenschild-Foto als Vorschläge in derselben Vorschau, Namensentfernung, Grenzen, keine Speicherung der Originaldatei | R-43, P-12; F-58–F-65; US-20, US-51–US-54; Q-77–Q-84; Gate G-7 | Pakete §14, Vertrag §15 · **erledigt (main b7c6833)** |
| **I4c** | **Export zum Stichtag (als Nächstes, Kern des Kaufgrunds):** Excel (4 Blätter), Prüfbericht als Druckseite („Als PDF speichern“), ZIP im Browser mit Excel und Nachweis-PDFs, Stichtag rückwirkend bis 10 Jahre (Rekonstruktion aus Ereignissen), Protokoll `export_erstellt`, Grenzen; dazu **FE-15a** einfarbige Plakette (freigegeben) | R-25, R-20, P-13; F-66–F-73; US-15, US-55–US-59, US-67; Q-85–Q-91, Q-106 | Pakete §16.1, Vertrag §17 |
| **I4d** | **Sofortmeldung gefährlicher Mangel:** Mail sofort an VER des Bereichs, Sifa in Kopie (Ersatzregel wie F-33), Pflichtmail, datensparsam (Rolle statt Name, ohne Beschreibung), Idempotenz, Nachholung im Erinnerungslauf, Versandprotokoll; dazu Rest **R-I3-1** („in Summe genannt“) | R-12, R-17, R-45, P-14; F-74–F-78; US-60, US-61, US-68; Q-92–Q-97 | Pakete §16.2, Vertrag §17 |
| **I4e** | **Gerätelebenszyklus:** Ausmustern (löst Zuordnung/Übernahme, nichts gelöscht) und Rücknahme, Sperren für ausgemusterte Geräte, Stammdaten und Kategorie ändern, Aufbewahrungs-Nachfrist (ohne Löschung), Betriebsanleitung als PDF je Gerät | R-02, R-08, R-18, R-22; F-79–F-85; US-62–US-66; Q-98–Q-105; Gate G-5b | Pakete §16.3, Vertrag §17 |
| **I5** | **NFC, PWA, Offline-Lesen, Foto zum Mangel (freigegeben Max 02.12.2026):** NFC-Aufkleber mit derselben URL wie QR (extern beschrieben, URL-Liste + Bestellhinweis, Web NFC auf Android als Komfort), Web-App-Manifest und Icons, Service Worker nur für Offline-Lesen von „Meine Geräte“ und zuletzt geöffneten QR-Seiten (Stand-Hinweis, kein „Verwendbar“ bei veralteten Daten, Löschen bei Abmelden/Rollenwechsel, 7 Tage), keine Offline-Schreibvorgänge, bis 3 Fotos je Mangel (im Browser verkleinert, serverseitig geprüft, ohne EXIF/GPS, privat, Entfernen durch ADM) | R-03 (NFC, Offline), R-12 (Foto), R-20 (NFC), R-21 (nur Lesen), R-38 (PWA), R-45, P-15, P-16; F-86–F-97; US-69–US-78; Q-107–Q-124; Gate G-5c | Pakete §19, Vertrag §20 |
| I6 | Sammelupload Prüfdienstleister, Import Prüfgeräte-Dateien | R-28, R-29 | KI-Import nach I4b verschoben |
| I7 | Should/Could-Rest: überwachungsbedürftige Anlagen, ISO-Berichte, Kontrollen, Elektro-Messwerte, API, Mehrsprachigkeit | R-13, R-14, R-15, R-26, R-33, R-41 | |

Pilot-Gates G-1 bis G-7 (inkl. G-5a für den Import, G-5b für I4c–I4e, G-5c für I5) siehe `docs/requirements.md` §4.

## 2. Inkrement 1 – Pakete (erledigt, auf main)

Alle Pakete BE-1 bis BE-6, FE-1 bis FE-5 und QA-1 abgeschlossen. Abschnitt bleibt als Referenz; der Vertrag §3 gilt weiter, soweit §5 ihn nicht ändert.

### Dateibesitz (keine gemeinsamen Dateien → parallel möglich)

| Besitzer | Dateien |
|---|---|
| backend-dev | `src/domain/**`, `src/server/**`, `src/app/api/**`, `supabase/**`, `tests/**`, `vitest.config.ts` |
| frontend-dev | `src/app/**` außer `src/app/api/**`, `src/components/**` |
| niemand ohne Absprache | `package.json`, `tsconfig.json`, `next.config.*`, `eslint.config.*` (keine neuen Abhängigkeiten in I1) |

### Reihenfolge

```
BE-1 ──┬── BE-2 ──┐
       ├── BE-3 ──┼── BE-5 ── BE-6 ──┐
       ├── BE-4   │                  ├── QA-1
       └── FE-1 ── FE-2, FE-3, FE-4, FE-5 (untereinander parallel) ──┘
```

FE-2 bis FE-5 kompilieren nach BE-1 (Stubs) und laufen mit Daten nach BE-6.

| Paket | Besitzer | Inhalt | Hängt ab von |
|---|---|---|---|
| BE-1 | backend-dev | Vertrag: `types.ts`, `schemas.ts`, `rechte.ts`; Stubs `data.ts`, `actions.ts`; `vitest.config.ts` | – |
| BE-2 | backend-dev | Regel-Engine, Datum, Status + Tests | BE-1 |
| BE-3 | backend-dev | Prüfkatalog-Entwurf (17 Einträge) + `supabase/seed.sql` + Tests | BE-1 |
| BE-4 | backend-dev | Migration Datenmodell + RLS + Storage + Trigger + statischer Test | BE-1 |
| BE-5 | backend-dev | Demo-Daten, Repository-Interface, In-Memory-Repository, Dienste + Tests | BE-2, BE-3 |
| BE-6 | backend-dev | `data.ts`, `actions.ts`, Demo-Sitzung per Cookie, PDF-Route | BE-5 |
| FE-1 | frontend-dev | Layout, Design-Tokens, Statuskomponenten, Prüfplakette, Demo-Banner, Login, Startseiten-Weiterleitung | BE-1 |
| FE-2 | frontend-dev | Geräteliste mit Filter | FE-1 |
| FE-3 | frontend-dev | Gerätedetail + Frist freigeben | FE-1 |
| FE-4 | frontend-dev | Gerät anlegen | FE-1 |
| FE-5 | frontend-dev | Prüfer-Ansicht + Nachweis erfassen | FE-1 |
| QA-1 | test-runner | typecheck, lint, test, build ohne Umgebungsvariablen; Demo-Durchlauf | alle |

---

### BE-1 Vertrag

Dateien: `src/domain/types.ts` (wörtlich aus §3.1), `src/domain/schemas.ts` (§3.2), `src/domain/rechte.ts` (§3.3), `src/server/data.ts` und `src/server/actions.ts` mit den Signaturen aus §3.5/§3.6 und Rümpfen `throw new Error('nicht implementiert (BE-6)')`, `vitest.config.ts` mit Alias `@` → `src`.

Abnahme:
- `npm run typecheck` grün.
- `tests/rechte.test.ts` prüft die Matrix aus `requirements.md` §6 vollständig (jede Aktion × jede Rolle).
- `imGeltungsbereich`: ADM/SIF true; VER nur bei eigener `bereichId`; PRF nur wenn eigene Benutzer-ID in `zugewiesenePrueferIds`; MA false.

### BE-2 Regel-Engine

Dateien: `src/domain/datum.ts`, `src/domain/fristen.ts`, `src/domain/status.ts`, Tests daneben (`*.test.ts`). Keine Abhängigkeit zu Next, Supabase oder `Date.now()` außer in `heuteBerlin`.

Abnahme (je Fall ein Test):
- `addMonate('2026-01-31', 1)` = `'2026-02-28'`; `addMonate('2028-01-31', 1)` = `'2028-02-29'`; `addMonate('2026-03-15', 48)` = `'2030-03-15'`.
- F-2: exakter Einsatzort schlägt `null`; Entwurf und `zurueckgezogen` ignoriert; höchste Version gewinnt; bei Gleichstand kürzestes Intervall.
- F-3: Hersteller 6 < Katalog 12 → `hersteller` mit `verdraengt`; Hersteller 12 = Katalog 12 → `katalog`; Hersteller ohne Eintrag → `hersteller`; nur Entwurf → `gbu`/`nur_entwurf` mit `orientierung`; Intervall `null` → `ohne_intervall`; `katalogSchluessel` null → `kein_eintrag`; ortsveränderlich + Baustelle → 3 Monate, + Lager → 6 Monate.
- F-4: `vorschlag` bei `gbu`-Vorschlag → Fehler; GBU über freigegebener Stufe-A-Frist → Fehler; GBU über Herstellerfrist → Fehler; GBU 24 bei Stufe-B-Richtwert 12 → ok, Stufe C; Snapshot enthält Katalog-ID und -Version.
- F-5: ohne Frist → `gbu`; Frist ohne Datum → `unbekannt`; Resttage 31 → `ok`, 30 → `bald_faellig`, 0 → `bald_faellig`, −1 → `ueberfaellig`.
- F-6: Reihenfolge `ueberfaellig` > `unbekannt` > `gbu` > `bald_faellig` > `ok`; leere Liste → `gbu`.

### BE-3 Prüfkatalog-Entwurf

Dateien: `src/server/katalog/pruefkatalog.entwurf.ts` (einzige Quelle, `KatalogEintrag[]`), `src/server/katalog/sql.ts` (`katalogAlsSql(): string`), `supabase/seed.sql`, `tests/katalog.test.ts`.

Alle Einträge: `version: 1`, `freigabestatus: 'entwurf'`, `freigegebenVon: null`, `freigegebenAm: null`, feste UUIDs. Werte aus `docs/research/recherche-anforderungen.md` §1:

| # | schluessel | geraetegruppe (Label) | pruefart | einsatzort | Monate | Stufe | fundstelle | quelleUrl | prueferTypen |
|---|---|---|---|---|---|---|---|---|---|
| 1 | elektro_ortsfest.wiederholung | elektro_ortsfest (Ortsfeste elektrische Anlagen und Betriebsmittel) | Wiederholungsprüfung | null | 48 | B | DGUV V3 § 5, DA Tab. 1A | https://vorschriften.bgn-branchenwissen.de/daten/dguv/3/5.htm | efk |
| 2 | elektro_ortsveraenderlich.wiederholung | elektro_ortsveraenderlich (Ortsveränderliche elektrische Betriebsmittel, Leitungen) | Wiederholungsprüfung | null | 6 | B | DGUV V3 § 5, DA Tab. 1B | wie 1 | efk, eup |
| 3 | elektro_ortsveraenderlich.wiederholung | wie 2 | Wiederholungsprüfung | baustelle | 3 | B | DGUV V3 § 5, DA Tab. 1B | wie 1 | efk, eup |
| 4 | kran_kraftbetrieben.wiederkehrend | kran_kraftbetrieben (Kraftbetriebene Krane) | Wiederkehrende Prüfung | null | 12 | A | BetrSichV Anh. 3 Abschn. 1 Nr. 3 Tab. 1; DGUV V52 § 26 Abs. 1 | https://lxgesetze.de/betrsichv/AN-3 | zbp |
| 5 | hebezeug_handbetrieben.wiederkehrend | hebezeug_handbetrieben (Hand-/teilkraftbetriebene Krane, Hebezeuge) | Wiederkehrende Prüfung | null | 12 | A | BetrSichV Anh. 3 Abschn. 1 Tab. 2 | https://lxgesetze.de/betrsichv/AN-3 | zbp |
| 6 | flurfoerderzeug.wiederkehrend | flurfoerderzeug (Flurförderzeuge, Stapler, Hubwagen) | Wiederkehrende Prüfung | null | 12 | A | DGUV V68 § 37; TRBS 1201 Anh. 4 Nr. 7 | https://vorschriften.bgn-branchenwissen.de/daten/dguv/68/37.htm | zbp, sachkundiger |
| 7 | fahrzeug.uvv | fahrzeug (Fahrzeuge) | UVV-Prüfung | null | 12 | A | DGUV V70 § 57 | https://vorschriften.bgn-branchenwissen.de/daten/dguv/70/57.htm | sachkundiger |
| 8 | fahrzeug_hebebuehne.wiederkehrend | fahrzeug_hebebuehne (Fahrzeug-Hebebühnen) | Wiederkehrende Prüfung | null | 12 | B | DGUV R 100-500 Kap. 2.10; TRBS 1201 Anh. 4 Nr. 8 | https://vorschriften.bgn-branchenwissen.de/daten/dguv/100_500/2_10_2.htm | zbp, sachkundiger |
| 9 | hubarbeitsbuehne.wiederkehrend | hubarbeitsbuehne (Hubarbeitsbühnen, Teleskoplader) | Wiederkehrende Prüfung | null | 12 | B | TRBS 1201 Anh. 4 Nr. 9 | https://vorschriften.bgn-branchenwissen.de/daten/tr/trbs1201/anh4.htm | zbp |
| 10 | lastaufnahmemittel.wiederkehrend | lastaufnahmemittel (Lastaufnahme- und Anschlagmittel) | Wiederkehrende Prüfung | null | 12 | B | TRBS 1201 Anh. 4 Nr. 1; DGUV R 109-017 | https://vorschriften.bgn-branchenwissen.de/daten/tr/trbs1201/anh4.htm | zbp |
| 11 | lastaufnahmemittel.risspruefung | wie 10 | Rissprüfung (Rundstahlketten, vulkanisierte Hebebänder) | null | 36 | B | TRBS 1201 Anh. 4 Nr. 1; DGUV R 109-017 | https://www.haufe.de/id/beitrag/lastaufnahmemittel-HI1728046.html | zbp |
| 12 | regal.experteninspektion | regal (Regale) | Experteninspektion | null | 12 | B | § 14 Abs. 2 BetrSichV; TRBS 1201 Anh. 4 Nr. 14; DIN EN 15635 | https://vorschriften.bgn-branchenwissen.de/daten/tr/trbs1201/anh4.htm | zbp |
| 13 | tor_kraftbetaetigt.wiederkehrend | tor_kraftbetaetigt (Kraftbetätigte Türen und Tore) | Wiederkehrende Prüfung | null | 12 | B | ASR A1.7 Abschn. 10 | https://vorschriften.bgn-branchenwissen.de/daten/tr/asr_a1_7/10.htm | sachkundiger |
| 14 | feuerloescher.wartung | feuerloescher (Feuerlöscher) | Instandhaltung/Prüfung | null | 24 | B | ASR A2.2 Nr. 7.4.2; DIN 14406-4 | https://vorschriften.bgn-branchenwissen.de/daten/tr/asr_a2_2/7.htm | sachkundiger_din14406 |
| 15 | psa_absturz.wiederkehrend | psa_absturz (PSA gegen Absturz) | Wiederkehrende Prüfung | null | 12 | B | DGUV R 112-198 | https://dguv.de/fb-psa/sachgebiete/sachgebiet-psa-gegen-absturz/faq-zum-sachgebiet/index.jsp | sachkundiger |
| 16 | leiter.wiederkehrend | leiter (Leitern und Tritte) | Wiederkehrende Prüfung | null | 12 | D | DGUV I 208-016 Abschn. 6; § 14 BetrSichV | https://vorschriften.bgn-branchenwissen.de/daten/dguv/208_016/6.htm | zbp |
| 17 | sicherheitsbeleuchtung.wiederkehrend | sicherheitsbeleuchtung (Sicherheitsbeleuchtung) | Wiederkehrende Prüfung | null | null | C | ASR A3.4/7; DIN EN 50172 | https://cdn.vbg.de/media/d0c98190242d49a384a1fe7c27afad8b/dld:attachment/fi_pruefempf_table_puv.pdf | sachkundiger |

`hinweis` je Eintrag: Sicherheitsangabe aus der Recherche-Spalte „Sicherheit“ plus Besonderheiten (Nr. 2: „Verlängerung bis 12 Monate (Werkstatt, Fertigung, Baustelle) bzw. 24 Monate (Büro) bei Fehlerquote < 2 % nur per GBU-Frist“; Nr. 4: „Höchstfrist; Arbeitgeber darf nur kürzer festlegen“; Nr. 11: „nur Rundstahlketten und vulkanisierte Hebebänder“; Nr. 14: „Druckprüfung nach BetrSichV gesondert“; Nr. 17: „Frist nicht verifiziert – Frist über GBU festlegen“).

Abnahme `tests/katalog.test.ts`: 17 Einträge; alle `entwurf` ohne Freigabedaten; `fundstelle` nicht leer; `quelleUrl` beginnt mit `https://`; Stufe gültig; (schluessel, einsatzort, version) eindeutig; `katalogAlsSql()` stimmt mit `supabase/seed.sql` überein (`UPDATE_SEED=1 npm test` schreibt die Datei neu).

### BE-4 Migration + RLS

Datei: `supabase/migrations/20261119000000_init.sql`, Test `tests/migration.test.ts`. Tabellen und Felder nach `requirements.md` §5 (snake_case, `organisation_id` auf jeder Tabelle mit Betriebsbezug, auch `geraet_pruefart`, `nachweis`, `ereignis`). Enums als `check`-Constraints mit den Werten aus `types.ts`.

Inhalt:
- Hilfsfunktionen im Schema `app`, `security definer`, `stable`, `search_path` gesetzt: `app.ist_mitglied(org uuid)`, `app.hat_rolle(org uuid, rollen text[])`, `app.verantwortet_bereich(bereich uuid)`, `app.ist_zugewiesen(pruefart uuid)`, `app.sieht_geraet(geraet uuid)`.
- RLS auf allen Tabellen. Policies gemäß Rechte-Matrix: SELECT nach Geltungsbereich; INSERT `geraet`/`geraet_pruefart` für admin + verantwortlicher (Bereich); UPDATE `geraet_pruefart` (Frist-Spalten) für sifa + verantwortlicher (Bereich); INSERT `nachweis` für verantwortlicher (Bereich) + pruefer (zugewiesen). Keine DELETE-Policy auf irgendeiner Tabelle. Kein UPDATE auf `nachweis`, `ereignis`.
- `katalog_eintrag`: RLS an, SELECT für `authenticated`, keine Schreib-Policies (nur Service-Role).
- Trigger (security definer): Frist-Änderung setzt `frist_freigegeben_von = auth.uid()`, `frist_freigegeben_am = now()` und schreibt `ereignis`; INSERT `geraet` → `geraet_angelegt`; INSERT `nachweis` → `nachweis_erfasst` und aktualisiert `letzte_pruefung` nach F-7.
- Check: Frist-Spalten entweder alle leer oder `frist_monate`, `frist_quelle`, `frist_stufe`, `frist_fundstelle` gesetzt; `frist_quelle = 'gbu'` verlangt `frist_begruendung`.
- Check: `letzte_pruefung is null` ⇔ `letzte_pruefung_herkunft = 'unbekannt'`.
- Storage: privater Bucket `nachweise`; Policies auf `storage.objects`: Lesen über die Nachweis-Zeile (`pdf_pfad`, Sicht pro Prüfart), Hochladen nur in den Prüfart-Ordner, den der Nutzer erfassen darf.

Abnahme `tests/migration.test.ts` (liest SQL als Text): jede `create table public.*` hat `enable row level security`; keine `for delete`-Policy; keine `for update`-Policy auf `nachweis`/`ereignis`; alle Rollen- und Statuswerte aus `types.ts` kommen in den Checks vor. Lauf gegen echte DB folgt in I2.

### BE-5 Demo-Daten und Dienste

Dateien: `src/server/repo/types.ts` (`Repository`-Interface, intern), `src/server/repo/demo/daten.ts`, `src/server/repo/demo/repository.ts`, `src/server/dienste.ts` (Funktionen mit explizitem `sitzung`, `repo`, `heute` – testbar ohne Cookies), Tests.

In-Memory-Store als Singleton auf `globalThis` (überlebt Hot Reload, nicht Neustart). Datumswerte relativ zu `heute` erzeugen, damit die Statusverteilung stabil bleibt. Feste UUIDs.

Demo-Organisation: „Elbtal Fördertechnik GmbH“ (fiktiv), 180 Beschäftigte, BG Holz und Metall, Standort „Hauptwerk“.

| Bereich | Einsatzort | Verantwortlicher |
|---|---|---|
| Lager | lager_logistik | Marco Lindner (Demo-Rolle Verantwortlicher) |
| Produktion | werkstatt_fertigung | Sabine Krüger (kein Demo-Login) |
| Verwaltung | buero | Katrin Vogel (Admin, zugleich ohne Bereich) |

Demo-Benutzer: Admin Katrin Vogel · Sifa Dr. Jens Hartmann (extern) · Verantwortlicher Marco Lindner (Lager) · Prüfer Tobias Berger (Prüfdienst Berger).

Geräte (Offsets = Tage vor heute für letzte Prüfung; „GBU 12“ = freigegebene GBU-Frist 12 Monate, Stufe C, Fundstelle „GBU {Bereich} 2025“, Begründung „angelehnt an Katalogentwurf …“; „Herst. 6“ = Vorschlag `hersteller` freigegeben):

| Inv.-Nr. | Gerät | Bereich | Kat. | Prüfart(en) · Frist · letzte Prüfung | Ziel-Status | Prüfer zugewiesen |
|---|---|---|---|---|---|---|
| L-001 | Gabelstapler Linde H25 | Lager | wechselnd | flurfoerderzeug · GBU 12 · −400 | überfällig | ja |
| L-002 | Elektro-Hubwagen | Lager | wechselnd | flurfoerderzeug · GBU 12 · −340 | bald fällig | ja |
| L-003 | Palettenregal Reihe A | Lager | ortsgebunden | regal · GBU 12 · −100 | ok | |
| L-004 | Palettenregal Reihe B | Lager | ortsgebunden | regal · GBU 12 · unbekannt | unbekannt | |
| L-005 | Sektionaltor Rampe 1 | Lager | ortsgebunden | tor (Herstellerfrist 6) · Herst. 6 · −170 | bald fällig | |
| L-006 | Anschlagkette 2-Strang | Lager | wechselnd | lastaufnahmemittel.wiederkehrend · GBU 12 · −60; lastaufnahmemittel.risspruefung · keine Frist · unbekannt | gbu | ja (beide) |
| L-007 | Feuerlöscher Lager FL-01 | Lager | ortsgebunden | feuerloescher · GBU 24 · −500 | ok | |
| L-008 | Stehleiter 6 Stufen | Lager | wechselnd | leiter · GBU 12 · −380 | überfällig | |
| P-001 | Brückenkran 5 t Halle 2 | Produktion | ortsgebunden | kran_kraftbetrieben · GBU 12 · −200 | ok | ja |
| P-002 | Säulenschwenkkran 500 kg | Produktion | ortsgebunden | kran_kraftbetrieben · GBU 12 · −355 | bald fällig | ja |
| P-003 | Akku-Bohrschrauber Ladegerät | Produktion | wechselnd | elektro_ortsveraenderlich · GBU 6 · −120 | ok | |
| P-004 | Winkelschleifer 125 mm | Produktion | wechselnd | elektro_ortsveraenderlich · GBU 6 · −200 | überfällig | |
| P-005 | Kabeltrommel 25 m | Produktion | wechselnd | elektro_ortsveraenderlich · GBU 6 · unbekannt | unbekannt | |
| P-006 | Scherenhubarbeitsbühne | Produktion | ortsgebunden | hubarbeitsbuehne · keine Frist · unbekannt | gbu | |
| P-007 | Schutzgasschweißgerät | Produktion | wechselnd | „Wiederholungsprüfung Schweißgerät“ ohne Katalog · keine Frist · unbekannt; elektro_ortsveraenderlich · GBU 6 · −30 | gbu | |
| P-008 | Auffanggurt-Set 1 | Produktion | personenbezogen | psa_absturz · GBU 12 · −90 | ok | |
| P-009 | Elektrische Anlage Halle 2 | Produktion | ortsgebunden | elektro_ortsfest · GBU 48 · −1000 | ok | |
| V-001 | Kaffeevollautomat Teeküche | Verwaltung | ortsgebunden | elektro_ortsveraenderlich · GBU 6 · −60 | ok | |
| V-002 | Sicherheitsbeleuchtung Treppenhaus | Verwaltung | ortsgebunden | sicherheitsbeleuchtung · GBU 12 · −200 | ok | |
| V-003 | Firmenwagen VW Caddy | Verwaltung | wechselnd | fahrzeug · GBU 12 · −370 | überfällig | |

Letzte Prüfungen mit Offset haben einen Nachweis (Ergebnis `ohne_maengel`, Prüfername, Platzhalter-PDF), außer L-003 und P-009 (Herkunft `pruefbericht`, kein Nachweis). L-008: zusätzlicher älterer Nachweis mit `maengel_weiterbetrieb`. Ereignisse für Anlage, Freigabe und Nachweise erzeugen.

Abnahme (Tests gegen `dienste.ts` mit Demo-Repository):
- 20 Geräte, 3 Bereiche, jeder der fünf Status mindestens zweimal als Gesamtstatus; Ziel-Status der Tabelle erreicht.
- VER sieht nur 8 Lager-Geräte; SIF und ADM 20; PRF bekommt nur zugewiesene Prüfarten (6), Gerätedetail nicht zugewiesener Geräte → `null`.
- `geraetAnlegen` als VER in Produktion → Fehler; als VER in Lager → Gerät + Ereignis.
- `fristFreigeben` als ADM → Fehler; als SIF mit GBU über Herstellerfrist (L-005) → Fehler.
- `nachweisErfassen` als PRF für L-001 → Status `ok`, Ereignis vorhanden; mit `nicht_bestanden` → Status unverändert, `weiterbetriebUnzulaessig = true`; Prüfdatum in der Zukunft → Fehler.

### BE-6 Datenzugriffsschicht und Actions

Dateien: `src/server/data.ts`, `src/server/actions.ts`, `src/server/sitzung.ts`, `src/app/api/nachweise/[id]/route.ts`.

- `istDemoModus()` = `NEXT_PUBLIC_SUPABASE_URL` oder `NEXT_PUBLIC_SUPABASE_ANON_KEY` fehlt. Sind beide gesetzt, wirft der Repository-Zugriff `Error('Supabase-Adapter folgt in I2')`.
- Demo-Sitzung: Cookie `rl_demo_rolle` (httpOnly, sameSite lax, path `/`), Wert aus `DEMO_ROLLEN`; wird nur im Demo-Modus gelesen.
- Kein Import von `server-only` (nicht installiert); `data.ts` nur aus Server Components, Actions und Route Handlern importieren.
- PDF-Route: GET liefert `application/pdf` mit `Content-Disposition: inline`; 404 ohne Sitzung oder außerhalb des Geltungsbereichs.

Abnahme: `npm run build` ohne Umgebungsvariablen grün; Actions validieren mit den Schemas aus §3.2 und geben `feldfehler` mit den Formularfeldnamen zurück; nach Erfolg Redirect laut §3.6.

### FE-1 Grundlayout und Komponenten

Dateien: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/app/login/page.tsx`, `src/components/{AppHeader,DemoBanner,StatusAmpel,Pruefplakette,StufeBadge,LoginForm}.tsx`.

- Tokens (Tailwind 4 `@theme`): steel `#44546A`, moss `#5B7F3A`, ochre `#C8902E`, brick `#A6452F`, paper `#F5F3EE`, ink `#1E2328`. Schrift: `"Space Grotesk"` (Überschriften), `"IBM Plex Sans"` (Text), `"IBM Plex Mono"` (Daten), jeweils mit Fallback `system-ui`/`monospace`, ohne Webfont-Laden (Q-10). Create-next-app-Boilerplate entfernen.
- Status-Farben: ok moss · bald_faellig ochre · ueberfaellig brick · unbekannt steel · gbu steel gestrichelt. Status nie nur über Farbe: Label aus `STATUS_LABEL` + Symbol.
- `Pruefplakette` (SVG, Größen 40/64 px): Ring mit 12 Monatssegmenten (1 oben, im Uhrzeigersinn), Fälligkeitsmonat gefüllt; Mitte zweistelliges Jahr von `faelligAm`; `unbekannt` → „?“, `gbu` → „GBU“; Farbe nach Status; `aria-label` z. B. „Nächste Prüfung 03/2027, bald fällig“. Props: `{ status: FristStatus; faelligAm: IsoDate | null; groesse?: 40 | 64 }`.
- `StufeBadge`: Buchstabe A–D, Tooltip/`title` aus `STUFE_LABEL`.
- `AppHeader`: Organisation, Benutzer, Rolle, Navigation nach Rolle (Geräte für ADM/SIF/VER; Prüfaufgaben für PRF), Abmelden (`abmelden`).
- `DemoBanner`: auf jeder Seite, wenn `sitzung.demo` oder `istDemoModus()`.
- `/login`: Demo → Rollenwahl (vier Buttons/Radio) mit `setzeDemoRolle` über `useActionState`.
- `/`: ohne Sitzung → `/login`; PRF → `/pruefer`; sonst → `/geraete`.

### FE-2 Geräteliste

Dateien: `src/app/geraete/page.tsx`, `src/components/{GeraeteFilter,GeraeteTabelle,StatusZaehler}.tsx`.

- Filter `bereich`, `status`, `q` als URL-Parameter (`searchParams` ist in Next 15 ein Promise); Bereichsauswahl aus `listeBereiche()`.
- Zähler je Status oben, klickbar als Filter.
- Zeile: Prüfplakette, Bezeichnung (Link zum Detail), Inventarnummer, Bereich, Gesamtstatus, nächste Fälligkeit (TT.MM.JJJJ), Anzahl Prüfarten.
- Button „Gerät anlegen“ nur bei `can(rolle, 'geraet.anlegen')`.
- Leerzustand mit Text.

### FE-3 Gerätedetail und Frist freigeben

Dateien: `src/app/geraete/[id]/page.tsx`, `src/components/{PruefartKarte,FristFreigabeForm,VerlaufListe,NachweisListe}.tsx`.

- Kopf: Stammdaten, Bereich, wirksamer Einsatzort, Gesamtstatus, Prüfplakette 64 px. `notFound()` bei `null`.
- Je Prüfart eine Karte: Status, fällig am, Resttage; Frist in Monaten; Quelle (`FRIST_QUELLE_LABEL`), `StufeBadge`, Fundstelle, Begründung bei GBU, „freigegeben von … am …“ oder „nicht freigegeben“; Herstellerfrist; zugewiesener Prüfer; Hinweis „Weiterbetrieb nicht zulässig“ bei `weiterbetriebUnzulaessig`.
- Vorschlag: `katalog`/`hersteller` → Text + Button „Vorschlag freigeben“ (Modus `vorschlag`). `gbu` → Hinweis „Frist über GBU festlegen“; bei `orientierung` mit Status `entwurf` Kasten „Katalogentwurf – nicht fachlich freigegeben: 12 Monate, Stufe B, Fundstelle“.
- Formular „Frist über GBU festlegen“ bzw. „Abweichende Frist festlegen“ (Monate, Fundstelle GBU, Begründung) immer verfügbar bei `can(rolle, 'frist.freigeben')`. Feldfehler am Feld anzeigen.
- Link „Nachweis erfassen“ je Prüfart bei `can(rolle, 'nachweis.erfassen')` → `/nachweise/neu/{pruefartId}`.
- Nachweisliste (Datum, Prüfart, Ergebnis, Prüfer, PDF-Link `pdfUrl`) und Verlauf (Zeitpunkt, Akteur, Ereignistext) bei `can(rolle, 'verlauf.lesen')`.

### FE-4 Gerät anlegen

Dateien: `src/app/geraete/neu/page.tsx`, `src/components/GeraetAnlegenForm.tsx`.

- Felder laut `geraetAnlegenSchema`. Bereichsauswahl nur aus `listeBereiche()`. Einsatzort: „wie Bereich“ (leer) oder Override.
- Gerätegruppe aus `listeGeraetegruppen()` plus „Sonstiges (ohne Katalogeintrag)“; Prüfarten der Gruppe vorausgewählt, abwählbar; freie Prüfart hinzufügbar. Je Prüfart: Herstellerfrist (Monate, Quelle), letzte Prüfung (Datum) + Herkunft (Prüfbericht, Plakette, unbekannt). Datum leer ⇒ Herkunft „unbekannt“ automatisch.
- Prüfarten als JSON im versteckten Feld `pruefartenJson`. Entwurfs-Einträge mit Kennzeichnung „Entwurf“.
- Seite nur bei `can(rolle, 'geraet.anlegen')`, sonst `notFound()`.

### FE-5 Prüfer-Ansicht und Nachweis erfassen

Dateien: `src/app/pruefer/page.tsx`, `src/app/nachweise/neu/[pruefartId]/page.tsx`, `src/components/{PrueferAufgabenListe,NachweisForm}.tsx`.

- `/pruefer`: `listePrueferAufgaben()`, zwei Gruppen („Fällig oder ohne Termin“, „Später“), je Eintrag Gerät, Inventarnummer, Bereich, Prüfart, Status, fällig am, Button „Nachweis erfassen“. Mobil benutzbar (eine Spalte).
- `/nachweise/neu/[pruefartId]`: `holeNachweisKontext()`; `notFound()` bei `null`. Formular mit `encType` multipart über Action: Prüfdatum (Default heute), Ergebnis, Prüfumfang (Default Prüfart-Bezeichnung), Prüfername (Default Sitzungsname), PDF, Checkbox „PDF enthält Unterschrift des Prüfers“. Hinweis: Nachweise können nicht gelöscht werden.

### QA-1

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` ohne `.env`. Demo-Durchlauf: je Rolle einloggen; VER legt Gerät im Lager an; SIF legt GBU-Frist für P-006 fest → Status wechselt auf `unbekannt`; PRF erfasst Nachweis für L-001 → `ok`; ADM sieht keine Freigabe-Aktion.

---

## 3. TypeScript-Vertrag Inkrement 1

Verbindlich für BE und FE. Änderungen nur nach Eintrag hier.

### 3.1 `src/domain/types.ts`

```ts
// Vertrag Inkrement 1 – siehe docs/backlog.md §3.1

export type Id = string; // UUID
export type IsoDate = string; // 'YYYY-MM-DD'
export type IsoDateTime = string; // ISO 8601 UTC, z. B. '2026-11-19T08:30:00.000Z'

// ---------- Aufzählungen ----------

export const ROLLEN = ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'] as const;
export type Rolle = (typeof ROLLEN)[number];

export const DEMO_ROLLEN = ['admin', 'sifa', 'verantwortlicher', 'pruefer'] as const;
export type DemoRolle = (typeof DEMO_ROLLEN)[number];

export const ROLLE_LABEL: Record<Rolle, string> = {
  admin: 'Admin',
  sifa: 'Sifa',
  verantwortlicher: 'Verantwortlicher',
  pruefer: 'Prüfer',
  mitarbeiter: 'Mitarbeiter',
};

export const STUFEN = ['A', 'B', 'C', 'D'] as const;
export type Stufe = (typeof STUFEN)[number];

export const STUFE_LABEL: Record<Stufe, string> = {
  A: 'Höchstfrist aus Gesetz/UVV',
  B: 'Richtwert DGUV/TRBS/ASR, Abweichung nur mit Begründung',
  C: 'Gefährdungsbeurteilung oder Herstellerangabe',
  D: 'Empfehlung',
};

export const EINSATZORTE = ['buero', 'werkstatt_fertigung', 'lager_logistik', 'baustelle', 'aussenbereich'] as const;
export type Einsatzort = (typeof EINSATZORTE)[number];

export const EINSATZORT_LABEL: Record<Einsatzort, string> = {
  buero: 'Büro',
  werkstatt_fertigung: 'Werkstatt/Fertigung',
  lager_logistik: 'Lager/Logistik',
  baustelle: 'Baustelle',
  aussenbereich: 'Außenbereich',
};

export const GERAETE_KATEGORIEN = ['personenbezogen', 'ortsgebunden', 'wechselnd'] as const;
export type GeraeteKategorie = (typeof GERAETE_KATEGORIEN)[number];

export const KATEGORIE_LABEL: Record<GeraeteKategorie, string> = {
  personenbezogen: 'Personenbezogen',
  ortsgebunden: 'Ortsgebunden',
  wechselnd: 'Wechselnder Einsatzort',
};

export const BETRIEBSSTATUS = ['in_betrieb', 'ausser_betrieb', 'ausgemustert'] as const;
export type Betriebsstatus = (typeof BETRIEBSSTATUS)[number];

export const KATALOG_FREIGABESTATUS = ['entwurf', 'freigegeben', 'zurueckgezogen'] as const;
export type KatalogFreigabestatus = (typeof KATALOG_FREIGABESTATUS)[number];

export const PRUEFER_TYPEN = ['zbp', 'sachkundiger', 'efk', 'eup', 'ps', 'zues', 'sachkundiger_din14406', 'benutzer'] as const;
export type PrueferTyp = (typeof PRUEFER_TYPEN)[number];

export const PRUEFER_TYP_LABEL: Record<PrueferTyp, string> = {
  zbp: 'Zur Prüfung befähigte Person',
  sachkundiger: 'Sachkundiger',
  efk: 'Elektrofachkraft',
  eup: 'Elektrotechnisch unterwiesene Person',
  ps: 'Prüfsachverständiger',
  zues: 'Zugelassene Überwachungsstelle',
  sachkundiger_din14406: 'Sachkundiger nach DIN 14406-4',
  benutzer: 'Benutzer',
};

export const DATUMSHERKUNFT = ['nachweis', 'pruefbericht', 'plakette', 'unbekannt'] as const;
export type Datumsherkunft = (typeof DATUMSHERKUNFT)[number];

/** Herkunftswerte, die bei der Ersterfassung wählbar sind ('nachweis' entsteht nur durch erfassten Nachweis). */
export const ERSTERFASSUNG_HERKUNFT = ['pruefbericht', 'plakette', 'unbekannt'] as const;
export type ErsterfassungHerkunft = (typeof ERSTERFASSUNG_HERKUNFT)[number];

export const DATUMSHERKUNFT_LABEL: Record<Datumsherkunft, string> = {
  nachweis: 'Nachweis in Readyloop',
  pruefbericht: 'Prüfbericht (Altbestand)',
  plakette: 'Prüfplakette am Gerät',
  unbekannt: 'unbekannt',
};

export const FRIST_QUELLEN = ['katalog', 'hersteller', 'gbu'] as const;
export type FristQuelle = (typeof FRIST_QUELLEN)[number];

export const FRIST_QUELLE_LABEL: Record<FristQuelle, string> = {
  katalog: 'Prüfkatalog',
  hersteller: 'Herstellerangabe',
  gbu: 'Gefährdungsbeurteilung',
};

export const PRUEF_ERGEBNISSE = ['ohne_maengel', 'maengel_weiterbetrieb', 'nicht_bestanden'] as const;
export type PruefErgebnis = (typeof PRUEF_ERGEBNISSE)[number];

export const PRUEF_ERGEBNIS_LABEL: Record<PruefErgebnis, string> = {
  ohne_maengel: 'Ohne Mängel',
  maengel_weiterbetrieb: 'Mängel, Weiterbetrieb zulässig',
  nicht_bestanden: 'Nicht bestanden, Weiterbetrieb nicht zulässig',
};

/** Reihenfolge = Schwere absteigend (F-6). */
export const FRIST_STATUS = ['ueberfaellig', 'unbekannt', 'gbu', 'bald_faellig', 'ok'] as const;
export type FristStatus = (typeof FRIST_STATUS)[number];

export const STATUS_LABEL: Record<FristStatus, string> = {
  ueberfaellig: 'Überfällig – nicht verwenden',
  unbekannt: 'Prüfdatum unbekannt – Prüfung veranlassen',
  gbu: 'Frist über GBU festlegen',
  bald_faellig: 'Bald fällig',
  ok: 'In Ordnung',
};

export const EREIGNIS_TYPEN = ['geraet_angelegt', 'frist_freigegeben', 'nachweis_erfasst'] as const;
export type EreignisTyp = (typeof EREIGNIS_TYPEN)[number];

export const AKTIONEN = [
  'geraet.lesen',
  'geraet.anlegen',
  'frist.freigeben',
  'nachweis.lesen',
  'nachweis.erfassen',
  'pruefaufgaben.lesen',
  'verlauf.lesen',
  'katalog.lesen',
  'katalog.freigeben',
] as const;
export type Aktion = (typeof AKTIONEN)[number];

// ---------- Stammdaten ----------

export interface Organisation {
  id: Id;
  name: string;
  bg: string | null; // zuständige Berufsgenossenschaft
}

export interface Standort {
  id: Id;
  organisationId: Id;
  name: string;
}

export interface Bereich {
  id: Id;
  organisationId: Id;
  standortId: Id;
  name: string;
  einsatzort: Einsatzort;
}

export interface Benutzer {
  id: Id;
  name: string;
  email: string;
}

export interface Mitgliedschaft {
  id: Id;
  organisationId: Id;
  benutzerId: Id;
  rolle: Rolle;
  bereichIds: Id[]; // nur für 'verantwortlicher' befüllt
}

export interface Sitzung {
  benutzer: Benutzer;
  organisation: Organisation;
  mitgliedschaftId: Id;
  rolle: Rolle;
  bereichIds: Id[];
  demo: boolean;
}

// ---------- Katalog ----------

export interface KatalogEintrag {
  id: Id;
  schluessel: string; // Prüfart-Schlüssel, z. B. 'regal.experteninspektion'
  version: number;
  geraetegruppe: string; // z. B. 'regal'
  geraetegruppeLabel: string;
  pruefart: string; // Anzeigename der Prüfart
  einsatzort: Einsatzort | null; // null = gilt für alle Einsatzorte
  intervallMonate: number | null; // null = keine Zahl → Frist über GBU
  stufe: Stufe;
  fundstelle: string;
  quelleUrl: string;
  prueferTypen: PrueferTyp[];
  hinweis: string | null;
  freigabestatus: KatalogFreigabestatus;
  freigegebenVon: string | null;
  freigegebenAm: IsoDate | null;
}

// ---------- Geräte und Prüfarten ----------

export interface Geraet {
  id: Id;
  organisationId: Id;
  bereichId: Id;
  bezeichnung: string;
  inventarnummer: string | null;
  geraetegruppe: string; // Katalog-geraetegruppe oder 'sonstiges'
  kategorie: GeraeteKategorie;
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  baujahr: number | null;
  einsatzort: Einsatzort | null; // Override; null = Einsatzort des Bereichs
  betriebsstatus: Betriebsstatus;
  angelegtAm: IsoDateTime;
}

/** Snapshot einer freigegebenen Frist (R-04). */
export interface FestgelegteFrist {
  monate: number;
  quelle: FristQuelle;
  stufe: Stufe;
  fundstelle: string;
  quelleUrl: string | null;
  katalogEintragId: Id | null; // bei gbu: Orientierungseintrag, falls vorhanden
  katalogVersion: number | null;
  begruendung: string | null; // Pflicht bei quelle 'gbu'
  freigegebenVon: Id; // Benutzer-ID
  freigegebenVonName: string;
  freigegebenAm: IsoDateTime;
}

export type FristEntwurf = Omit<FestgelegteFrist, 'freigegebenVon' | 'freigegebenVonName' | 'freigegebenAm'>;

export interface GeraetPruefart {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  katalogSchluessel: string | null; // null = freie Prüfart ohne Katalogeintrag
  bezeichnung: string;
  herstellerfristMonate: number | null;
  herstellerfristQuelle: string | null; // z. B. 'Betriebsanleitung Kap. 9'
  frist: FestgelegteFrist | null; // null = nicht freigegeben
  letztePruefung: IsoDate | null;
  letztePruefungHerkunft: Datumsherkunft; // 'unbekannt' ⇔ letztePruefung === null
  zugewiesenerPrueferId: Id | null; // Benutzer-ID
}

export interface Nachweis {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  geraetPruefartId: Id;
  pruefdatum: IsoDate;
  ergebnis: PruefErgebnis;
  pruefumfang: string;
  prueferName: string;
  prueferBenutzerId: Id | null;
  unterschriftImPdf: boolean;
  pdfDateiname: string;
  pdfSha256: string;
  erfasstVon: Id;
  erfasstAm: IsoDateTime;
}

export interface Ereignis {
  id: Id;
  organisationId: Id;
  geraetId: Id | null;
  typ: EreignisTyp;
  akteurId: Id;
  akteurName: string;
  zeitpunkt: IsoDateTime;
  daten: Record<string, unknown>; // z. B. { pruefartId, alt: FestgelegteFrist | null, neu: FestgelegteFrist }
}

// ---------- Regel-Engine ----------

export type FristVorschlag =
  | { art: 'katalog'; monate: number; stufe: Stufe; fundstelle: string; quelleUrl: string; eintrag: KatalogEintrag }
  | { art: 'hersteller'; monate: number; stufe: 'C'; fundstelle: string; verdraengt: KatalogEintrag | null }
  | {
      art: 'gbu';
      grund: 'kein_eintrag' | 'nur_entwurf' | 'ohne_intervall';
      orientierung: KatalogEintrag | null; // Entwurf oder freigegebener Eintrag ohne Intervall
    };

export type FristFestlegungEingabe =
  | { modus: 'vorschlag' }
  | { modus: 'gbu'; monate: number; fundstelle: string; begruendung: string };

export type FristFestlegungErgebnis = { ok: true; frist: FristEntwurf } | { ok: false; fehler: string };

export interface StatusErgebnis {
  status: FristStatus;
  faelligAm: IsoDate | null;
  restTage: number | null; // faelligAm − heute; negativ = überfällig
}

// ---------- Lesemodelle für die UI ----------

export interface PruefartAnsicht {
  pruefart: GeraetPruefart;
  vorschlag: FristVorschlag;
  status: StatusErgebnis;
  katalogEintrag: KatalogEintrag | null; // passender Eintrag (freigegeben oder Entwurf) für Prüfertyp/Hinweis
  weiterbetriebUnzulaessig: boolean; // letzter Nachweis 'nicht_bestanden' (F-7)
  zugewiesenerPrueferName: string | null;
}

export interface GeraetListenEintrag {
  geraet: Geraet;
  bereichName: string;
  gesamtStatus: FristStatus;
  naechsteFaelligkeit: IsoDate | null;
  pruefarten: { id: Id; bezeichnung: string; status: FristStatus; faelligAm: IsoDate | null }[];
}

export interface NachweisAnsicht extends Nachweis {
  pruefartBezeichnung: string;
  pdfUrl: string; // '/api/nachweise/{id}'
}

export interface GeraetDetail {
  geraet: Geraet;
  bereich: Bereich;
  einsatzort: Einsatzort; // wirksam (F-1)
  gesamtStatus: FristStatus;
  naechsteFaelligkeit: IsoDate | null;
  pruefarten: PruefartAnsicht[];
  nachweise: NachweisAnsicht[]; // absteigend nach pruefdatum
  verlauf: Ereignis[]; // absteigend nach zeitpunkt; leer ohne 'verlauf.lesen'
}

export interface PrueferAufgabe {
  pruefartAnsicht: PruefartAnsicht;
  geraet: Pick<Geraet, 'id' | 'bezeichnung' | 'inventarnummer' | 'hersteller' | 'typ' | 'seriennummer'>;
  bereichName: string;
  gruppe: 'faellig' | 'spaeter'; // faellig = ueberfaellig | unbekannt | gbu | bald_faellig
}

export interface GeraetegruppeOption {
  schluessel: string; // geraetegruppe
  label: string;
  pruefarten: {
    schluessel: string;
    bezeichnung: string;
    stufe: Stufe;
    intervallMonate: number | null;
    freigabestatus: KatalogFreigabestatus;
  }[]; // je Prüfart-Schlüssel ein Eintrag (einsatzort null bevorzugt)
}

export interface GeraeteFilter {
  bereichId?: Id;
  status?: FristStatus;
  suche?: string; // Bezeichnung, Inventarnummer, Hersteller, Seriennummer; case-insensitiv
}

// ---------- Server Actions ----------

export interface ActionState {
  status: 'idle' | 'ok' | 'fehler';
  meldung?: string;
  feldfehler?: Partial<Record<string, string[]>>; // Schlüssel = Formularfeldname
  id?: Id;
}

export const INITIAL_ACTION_STATE: ActionState = { status: 'idle' };
```

### 3.2 `src/domain/schemas.ts` (Zod 4)

Feldnamen und Regeln verbindlich; Formulare senden `FormData`, Actions parsen `Object.fromEntries(formData)`.

```ts
import { z } from 'zod';
import {
  DEMO_ROLLEN,
  EINSATZORTE,
  ERSTERFASSUNG_HERKUNFT,
  GERAETE_KATEGORIEN,
  PRUEF_ERGEBNISSE,
} from './types';

export const PDF_MAX_BYTES = 10 * 1024 * 1024;

const leerZuNull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);
const optText = (max: number) => z.preprocess(leerZuNull, z.string().trim().max(max).nullable());
const isoDate = z.iso.date();

export const demoRolleSchema = z.object({
  rolle: z.enum(DEMO_ROLLEN),
});

export const pruefartEingabeSchema = z
  .object({
    katalogSchluessel: z.string().min(1).nullable(),
    bezeichnung: z.string().trim().min(2).max(120),
    herstellerfristMonate: z.number().int().min(1).max(120).nullable(),
    herstellerfristQuelle: z.string().trim().max(200).nullable(),
    letztePruefung: isoDate.nullable(),
    letztePruefungHerkunft: z.enum(ERSTERFASSUNG_HERKUNFT),
  })
  .refine((p) => (p.letztePruefung === null) === (p.letztePruefungHerkunft === 'unbekannt'), {
    message: 'Ohne Datum ist die Herkunft „unbekannt“, mit Datum Prüfbericht oder Plakette.',
    path: ['letztePruefungHerkunft'],
  });
export type PruefartEingabe = z.infer<typeof pruefartEingabeSchema>;

export const geraetAnlegenSchema = z.object({
  bezeichnung: z.string().trim().min(2).max(120),
  inventarnummer: optText(60),
  bereichId: z.string().min(1),
  geraetegruppe: z.string().min(1), // 'sonstiges' erlaubt
  kategorie: z.enum(GERAETE_KATEGORIEN),
  hersteller: optText(120),
  typ: optText(120),
  seriennummer: optText(120),
  baujahr: z.preprocess(leerZuNull, z.coerce.number().int().min(1950).max(2100).nullable()),
  einsatzort: z.preprocess(leerZuNull, z.enum(EINSATZORTE).nullable()),
  pruefartenJson: z
    .string()
    .transform((s, ctx) => {
      try {
        return JSON.parse(s) as unknown;
      } catch {
        ctx.addIssue({ code: 'custom', message: 'Prüfarten unlesbar' });
        return z.NEVER;
      }
    })
    .pipe(z.array(pruefartEingabeSchema).min(1, 'Mindestens eine Prüfart').max(10)),
});
export type GeraetAnlegenEingabe = z.infer<typeof geraetAnlegenSchema>;

export const fristFreigebenSchema = z.discriminatedUnion('modus', [
  z.object({
    modus: z.literal('vorschlag'),
    geraetPruefartId: z.string().min(1),
  }),
  z.object({
    modus: z.literal('gbu'),
    geraetPruefartId: z.string().min(1),
    monate: z.coerce.number().int().min(1).max(120),
    fundstelle: z.string().trim().min(3).max(200),
    begruendung: z.string().trim().min(10).max(1000),
  }),
]);
export type FristFreigebenEingabe = z.infer<typeof fristFreigebenSchema>;

export const nachweisErfassenSchema = z.object({
  geraetPruefartId: z.string().min(1),
  pruefdatum: isoDate, // zusätzlich in der Action: ≤ heute
  ergebnis: z.enum(PRUEF_ERGEBNISSE),
  pruefumfang: z.string().trim().min(3).max(500),
  prueferName: z.string().trim().min(2).max(120),
  unterschriftImPdf: z.literal('on', { error: 'Bitte bestätigen, dass das PDF die Unterschrift enthält.' }).transform(() => true),
  pdf: z.file().min(1, 'PDF fehlt').max(PDF_MAX_BYTES, 'PDF größer als 10 MB').mime('application/pdf'),
});
export type NachweisErfassenEingabe = z.infer<typeof nachweisErfassenSchema>;
```

Formularfelder je Action:

| Action | Felder |
|---|---|
| `setzeDemoRolle` | `rolle` |
| `geraetAnlegen` | `bezeichnung`, `inventarnummer`, `bereichId`, `geraetegruppe`, `kategorie`, `hersteller`, `typ`, `seriennummer`, `baujahr`, `einsatzort` (leer = wie Bereich), `pruefartenJson` (JSON von `PruefartEingabe[]`) |
| `fristFreigeben` | `geraetPruefartId`, `modus` (`vorschlag`/`gbu`), bei `gbu`: `monate`, `fundstelle`, `begruendung` |
| `nachweisErfassen` | `geraetPruefartId`, `pruefdatum`, `ergebnis`, `pruefumfang`, `prueferName`, `unterschriftImPdf` (Checkbox, Wert `on`), `pdf` (File) |

### 3.3 `src/domain/rechte.ts`

Signaturen ohne Rumpf = zu implementieren (gilt auch für §3.4–3.6).

```ts
import type { Aktion, Id, Rolle, Sitzung } from './types';

export const RECHTE: Record<Aktion, readonly Rolle[]> = {
  'geraet.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer'],
  'geraet.anlegen': ['admin', 'verantwortlicher'],
  'frist.freigeben': ['sifa', 'verantwortlicher'],
  'nachweis.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer'],
  'nachweis.erfassen': ['verantwortlicher', 'pruefer'],
  'pruefaufgaben.lesen': ['pruefer'],
  'verlauf.lesen': ['admin', 'sifa', 'verantwortlicher'],
  'katalog.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'],
  'katalog.freigeben': [],
};

export function can(rolle: Rolle, aktion: Aktion): boolean;

/** Geltungsbereich: admin/sifa alles; verantwortlicher eigene Bereiche; pruefer nur zugewiesen; mitarbeiter nichts (I1). */
export function imGeltungsbereich(
  sitzung: Pick<Sitzung, 'rolle' | 'bereichIds' | 'benutzer'>,
  ziel: { bereichId: Id; zugewiesenePrueferIds: readonly Id[] },
): boolean;
```

Hinweis ADM bei `geraet.anlegen`: ganze Organisation (Ersterfassung). VER: nur eigene Bereiche.

### 3.4 Domänenfunktionen (BE-2)

```ts
// src/domain/datum.ts
export function istIsoDate(wert: string): boolean;
export function addMonate(datum: IsoDate, monate: number): IsoDate; // Monatsende-Klemme
export function tageZwischen(von: IsoDate, bis: IsoDate): number; // bis − von in Kalendertagen
export function heuteBerlin(jetzt?: Date): IsoDate;
export function formatDatum(datum: IsoDate): string; // 'TT.MM.JJJJ'

// src/domain/fristen.ts
export function wirksamerEinsatzort(
  geraet: Pick<Geraet, 'einsatzort'>,
  bereich: Pick<Bereich, 'einsatzort'>,
): Einsatzort;

export function waehleKatalogEintrag(
  katalog: readonly KatalogEintrag[],
  schluessel: string,
  einsatzort: Einsatzort,
  status: 'freigegeben' | 'entwurf',
): KatalogEintrag | null;

export function ermittleFristVorschlag(eingabe: {
  pruefart: Pick<GeraetPruefart, 'katalogSchluessel' | 'herstellerfristMonate' | 'herstellerfristQuelle'>;
  einsatzort: Einsatzort;
  katalog: readonly KatalogEintrag[];
}): FristVorschlag;

export function legeFristFest(
  eingabe: FristFestlegungEingabe,
  kontext: {
    vorschlag: FristVorschlag;
    pruefart: Pick<GeraetPruefart, 'katalogSchluessel' | 'herstellerfristMonate'>;
    einsatzort: Einsatzort;
    katalog: readonly KatalogEintrag[];
  },
): FristFestlegungErgebnis;

// src/domain/status.ts
export const VORLAUF_TAGE = 30;
export function berechneStatus(
  pruefart: Pick<GeraetPruefart, 'frist' | 'letztePruefung'>,
  heute: IsoDate,
  vorlaufTage?: number,
): StatusErgebnis;
export function gesamtStatus(status: readonly FristStatus[]): FristStatus;
export function naechsteFaelligkeit(ergebnisse: readonly StatusErgebnis[]): IsoDate | null;
export function prueferGruppe(status: FristStatus): 'faellig' | 'spaeter';
```

### 3.5 `src/server/data.ts`

```ts
import type {
  Aktion, Bereich, GeraetDetail, GeraeteFilter, GeraetegruppeOption,
  GeraetListenEintrag, Id, IsoDate, PrueferAufgabe, Sitzung,
} from '@/domain/types';

/** true, wenn NEXT_PUBLIC_SUPABASE_URL oder NEXT_PUBLIC_SUPABASE_ANON_KEY fehlt. */
export function istDemoModus(): boolean;

/** Heutiges Datum in Europe/Berlin. */
export function heute(): IsoDate;

export async function holeSitzung(): Promise<Sitzung | null>;

/** Ohne Sitzung: redirect('/login'). Mit aktion und ohne Recht (can): notFound(). */
export async function erfordereSitzung(aktion?: Aktion): Promise<Sitzung>;

/** Bereiche im Geltungsbereich der Sitzung, alphabetisch. */
export async function listeBereiche(): Promise<Bereich[]>;

/** Sortierung: Gesamtstatus nach Schwere, dann naechsteFaelligkeit aufsteigend (null zuletzt), dann Bezeichnung. */
export async function listeGeraete(filter?: GeraeteFilter): Promise<GeraetListenEintrag[]>;

/** null, wenn nicht vorhanden oder außerhalb des Geltungsbereichs. Prüfer sehen nur zugewiesene Prüfarten. */
export async function holeGeraetDetail(geraetId: Id): Promise<GeraetDetail | null>;

/** Aus dem Katalog (freigegeben und Entwurf), alphabetisch nach Label. */
export async function listeGeraetegruppen(): Promise<GeraetegruppeOption[]>;

/** Nur Rolle pruefer: zugewiesene Prüfarten; 'faellig' vor 'spaeter', innerhalb nach faelligAm (null zuerst). */
export async function listePrueferAufgaben(): Promise<PrueferAufgabe[]>;

/** Kontext für das Nachweisformular; null ohne Recht nachweis.erfassen auf diese Prüfart. */
export async function holeNachweisKontext(geraetPruefartId: Id): Promise<PrueferAufgabe | null>;

/** Nur für src/app/api/nachweise/[id]/route.ts. null außerhalb des Geltungsbereichs. */
export async function holeNachweisPdf(nachweisId: Id): Promise<{ dateiname: string; inhalt: Uint8Array } | null>;
```

### 3.6 `src/server/actions.ts`

```ts
'use server';

import type { ActionState } from '@/domain/types';

/** Nur Demo-Modus. Setzt Cookie rl_demo_rolle; Erfolg: redirect('/pruefer') für pruefer, sonst redirect('/geraete'). */
export async function setzeDemoRolle(prev: ActionState, formData: FormData): Promise<ActionState>;

/** Löscht Sitzung bzw. Demo-Cookie; redirect('/login'). */
export async function abmelden(): Promise<void>;

/** Recht geraet.anlegen + Bereich im Geltungsbereich. Erfolg: redirect(`/geraete/${id}`). */
export async function geraetAnlegen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** Recht frist.freigeben + Geltungsbereich; Regeln F-4. Erfolg: revalidatePath(`/geraete/${geraetId}`),
 *  Rückgabe { status: 'ok', meldung: 'Frist freigegeben', id: geraetPruefartId }. */
export async function fristFreigeben(prev: ActionState, formData: FormData): Promise<ActionState>;

/** Recht nachweis.erfassen + Geltungsbereich; Regeln F-7; Prüfdatum ≤ heute.
 *  Erfolg: pruefer → redirect('/pruefer'), sonst redirect(`/geraete/${geraetId}`). */
export async function nachweisErfassen(prev: ActionState, formData: FormData): Promise<ActionState>;
```

### 3.7 Routen

| Route | Besitzer | Zugriff |
|---|---|---|
| `/login` | FE | öffentlich |
| `/` | FE | Weiterleitung nach Rolle |
| `/geraete` | FE | `geraet.lesen` außer PRF (PRF → `/pruefer`) |
| `/geraete/neu` | FE | `geraet.anlegen` |
| `/geraete/[id]` | FE | `geraet.lesen` + Geltungsbereich |
| `/pruefer` | FE | `pruefaufgaben.lesen` |
| `/nachweise/neu/[pruefartId]` | FE | `nachweis.erfassen` + Geltungsbereich |
| `GET /api/nachweise/[id]` | BE | `nachweis.lesen` + Geltungsbereich |

## 4. Inkrement 2 – Pakete

Fachregeln F-8 bis F-19, Rechte-Matrix und User Stories US-10 bis US-13, US-21 bis US-26: `docs/requirements.md`. Vertrag: §5 unten.

Nicht in I2: E-Mail-Erinnerungen (I3), Export/Import (I4), PWA/QR (I5), KI (I6), Betriebsanleitung-Upload (R-18 Rest → I4), Ausmustern (→ I4 mit Nachfrist), Webfonts (entfällt, Q-10), neue Abhängigkeiten (`@supabase/ssr` und `@supabase/supabase-js` sind installiert).

### Dateibesitz

| Besitzer | Dateien |
|---|---|
| backend-dev | `src/domain/**`, `src/server/**`, `src/app/api/**`, `src/middleware.ts`, `supabase/**`, `tests/**`, `.env.example` |
| frontend-dev | `src/app/**` außer `src/app/api/**`, `src/components/**` |
| niemand ohne Absprache | `package.json`, `tsconfig.json`, `next.config.*`, `eslint.config.*` |

Innerhalb eines Besitzers laufen die Pakete nacheinander (gemeinsame Dateien, z. B. `dienste.ts`, `geraete/[id]/page.tsx`). BE und FE laufen parallel.

### Reihenfolge

```
BE-7 ──┬── BE-8 ── BE-10 ── BE-11 ── BE-12 ── BE-13 ── BE-14 ──┐
       └── BE-9 ─────────────────────────────┘ (vor BE-13)     ├── QA-2
BE-7 ── FE-6 ── FE-7 ── FE-8 ── FE-9 ── FE-10 ─────────────────┘
```

- Nach BE-7 ist `npm run typecheck` erst wieder grün, wenn FE-6 fertig ist (neuer Status `vor_nutzung_pruefen` macht `Record<FristStatus, …>` im FE unvollständig). FE-6 deshalb sofort nach BE-7.
- FE-7 bis FE-10 kompilieren gegen die Stubs aus BE-7; Daten im Demo-Modus ab BE-11, mit Supabase ab BE-14.

| Paket | Besitzer | Inhalt | Hängt ab von |
|---|---|---|---|
| BE-7 | backend-dev | Vertrag I2: `types.ts`, `schemas.ts`, `rechte.ts` (+ Tests), Stubs in `data.ts`/`actions.ts`, `Repository`-Interface erweitert, Demo-Repository mit Stub-Methoden, `status.ts` an neuen Status angepasst | – |
| BE-8 | backend-dev | Domäne: Status im Kontext (F-9), Anlass offen (F-10), Mängel-Übergänge (F-14), Qualifikation (F-15), Fristrichtung (F-13) + Tests | BE-7 |
| BE-9 | backend-dev | Migration I2, RLS, Trigger, RPCs, pgTAP-Tests, statischer Migrationstest | BE-7 |
| BE-10 | backend-dev | Demo-Daten I2, Demo-Repository I2, Dienste I2 (Geräte, Anlass, Mängel, Verwaltung) + Tests | BE-8 |
| BE-11 | backend-dev | `data.ts`/`actions.ts` für alle I2-Funktionen im Demo-Modus; Betriebsmodus (F-8, Q-9) | BE-10 |
| BE-12 | backend-dev | Supabase-Clients, Auth (Login, Logout, Passwort vergessen/setzen), Sitzung aus Supabase, Organisationswahl, Middleware, Route `/api/auth/confirm` | BE-11 |
| BE-13 | backend-dev | Supabase-Repository Teil 1: alle Lesemethoden + I1-Schreibmethoden, PDF-Storage, Mapping + Tests | BE-12, BE-9 |
| BE-14 | backend-dev | Supabase-Repository Teil 2: I2-Schreibmethoden, Einladung per Service-Role | BE-13 |
| FE-6 | frontend-dev | Neuer Status, Betriebsstatus-Badge, Ereignis-Texte, Mängelzähler in der Liste | BE-7 |
| FE-7 | frontend-dev | Login (Demo/Supabase/unkonfiguriert), Passwort vergessen/neu, Organisationswahl, Kein Zugang, Header-Navigation | FE-6 |
| FE-8 | frontend-dev | Verwaltung: Bereiche, Mitglieder einladen/ändern | FE-7 |
| FE-9 | frontend-dev | Gerätedetail: Prüfer zuweisen, GBU-Verweis, Frist nach Ergebnis, Betriebsstatus, Verschieben, Anlass; Nachweisformular Frist-Empfehlung | FE-6 |
| FE-10 | frontend-dev | Mängel: Übersicht, Erfassen, Kenntnisnahme, Behebung; Mängel in der Geräteakte | FE-9 |
| QA-2 | test-runner | typecheck, lint, test, build (ohne Env und mit Dummy-Env); Demo-Durchlauf; Supabase-Durchlauf soweit lokal möglich | alle |

---

### BE-7 Vertrag I2

Dateien: `src/domain/types.ts`, `src/domain/schemas.ts`, `src/domain/rechte.ts` (wörtlich §5.1–5.3), `src/domain/status.ts` (nur `FRIST_STATUS`-Anpassung, `prueferGruppe`), `src/server/repo/types.ts` (§5.6), `src/server/repo/demo/repository.ts` (neue Methoden als `throw new Error('nicht implementiert (BE-10)')`), `src/server/data.ts` und `src/server/actions.ts` (neue Signaturen §5.4/§5.5, Rümpfe `throw new Error('nicht implementiert (BE-11)')` bzw. `(BE-12)` für Auth), `tests/rechte.test.ts`.

Abnahme:
- `npm run typecheck` grün für `src/domain`, `src/server`, `tests` (FE-Fehler nur wegen `vor_nutzung_pruefen` erlaubt, behebt FE-6).
- `tests/rechte.test.ts` prüft die vollständige Matrix aus `requirements.md` §6 (jede Aktion × jede Rolle) und `darfVerschieben`.
- Bestehende Tests bleiben grün; Demo-Daten liefern weiter `pruefer_typen: []`, `aktiv: true`, `gbuDokument: null`, `fristEmpfehlungMonate: null`.

### BE-8 Domäne I2

Dateien: `src/domain/status.ts`, `src/domain/anlass.ts`, `src/domain/maengel.ts`, `src/domain/qualifikation.ts`, `src/domain/fristen.ts` (nur `fristRichtung`), Tests daneben. Signaturen §5.7.

Abnahme (je Fall ein Test):
- F-9: offener Anlass + Status ok → `vor_nutzung_pruefen`/`anlass`, `faelligAm` bleibt berechnet; letzter Nachweis `nicht_bestanden` → `vor_nutzung_pruefen`/`nicht_bestanden`; Anlass ohne Frist → `vor_nutzung_pruefen` (nicht `gbu`); außer Betrieb + Resttage −1 → `vor_nutzung_pruefen`/`ausser_betrieb`; außer Betrieb + Resttage 10 → `bald_faellig`; außer Betrieb + unbekannt → `unbekannt`; ohne Kontext identisch zu `berechneStatus`.
- Gesamtstatus: `['vor_nutzung_pruefen','ueberfaellig']` → `ueberfaellig`; `['ok']` + gefährlicher Mangel → `vor_nutzung_pruefen`; `[]` + gefährlicher Mangel → `vor_nutzung_pruefen`.
- F-10: Anlass 2026-11-10; Nachweis `ohne_maengel` am 2026-11-10 → erledigt; am 2026-11-09 → offen; `nicht_bestanden` am 2026-11-12 → offen; aufgehoben → nicht offen; Nachweis anderer Prüfart → offen.
- F-14: `offen→in_bearbeitung` ok; `offen→behoben` ok; `behoben→*` Fehler; `in_bearbeitung→offen` Fehler; `terminVorschlag` gefährlich = heute, erheblich = +30, gering = +90.
- F-15: Prüfer `['efk']`, gefordert `['zbp']` → Warnung mit beiden Labels; gefordert leer oder kein Eintrag → `null`; Prüfer ohne Typen bei gefordertem Typ → Warnung „keine Qualifikation hinterlegt“.
- F-13: `fristRichtung(null, 12)` = `erstmalig`; 12→6 `kuerzer`; 12→24 `laenger`; 12→12 `gleich`.

### BE-9 Migration I2

Dateien: `supabase/migrations/20261126000000_inkrement2.sql`, `supabase/tests/rls_inkrement2.test.sql` (pgTAP), `tests/migration.test.ts` (erweitert). I1-Migration bleibt unverändert.

Inhalt:
- `mitgliedschaft`: `email text not null default ''`, `aktiv boolean not null default true`, `pruefer_typen text[] not null default '{}'` (Werte aus `PRUEFER_TYPEN`). Hilfsfunktionen `app.ist_mitglied`, `app.hat_rolle`, `app.verantwortet_bereich`, `app.ist_zugewiesen` per `create or replace` um `and m.aktiv` ergänzen.
- `geraet_pruefart`: `gbu_dokument_titel text`, `gbu_dokument_url text check (gbu_dokument_url is null or gbu_dokument_url like 'https://%')`, Check: URL nur mit Titel. Spalten-Grants UPDATE zusätzlich auf `zugewiesener_pruefer_id`, `gbu_dokument_titel`, `gbu_dokument_url`. Neue UPDATE-Policy für admin (ganze Organisation). BEFORE-UPDATE-Trigger `app.pruefart_spaltenrechte`: Frist- und GBU-Spalten nur sifa oder VER (Bereich); `zugewiesener_pruefer_id` nur admin oder VER (Bereich) und nur aktives Mitglied mit Rolle `pruefer` derselben Organisation oder null.
- `geraet`: Spalten-Grants UPDATE nur `bereich_id`, `betriebsstatus`. Policy UPDATE: USING admin oder VER(alter Bereich); WITH CHECK admin oder VER(neuer Bereich). Trigger: `betriebsstatus = 'ausgemustert'` in I2 abgelehnt; Ereignisse `geraet_verschoben`, `betriebsstatus_geaendert`.
- `nachweis`: `pdf_dateiname text not null default 'nachweis.pdf'`, `frist_empfehlung_monate integer check (between 1 and 120)`.
- Neue Tabellen `anlass`, `mangel` (Felder §5.1, snake_case, `organisation_id`, zusammengesetzte FKs wie I1), RLS, keine DELETE-Policy, Indizes. `anlass`: INSERT sifa/VER(Bereich), Datum ≤ heute; UPDATE nur Spalten `aufgehoben_*` (Trigger stempelt `aufgehoben_von = auth.uid()`, `aufgehoben_am = now()`, einmalig). `mangel`: INSERT sifa/VER(Bereich)/Prüfer (nur mit zugewiesener Prüfart, ohne Verantwortlichen); UPDATE nur Status-/Kenntnis-/Behebungs-Spalten; Trigger erzwingt Übergänge F-14 und stempelt `kenntnis_*`, `behebung_erfasst_*`. SELECT: admin/sifa, VER(Bereich), Prüfer(zugewiesene Prüfart).
- `bereich`: INSERT/UPDATE admin. `mitgliedschaft`: INSERT/UPDATE admin; Trigger „letzter aktiver Admin“ (nicht deaktivieren, nicht herabstufen). `bereich_verantwortung`: INSERT und **DELETE** für admin (einzige DELETE-Policy, Q-19).
- `ereignis.typ`-Check um alle Typen aus §5.1 erweitern. Trigger für alle neuen Ereignisse (Daten laut `requirements.md` F-19). Zusatzdaten (Begründung, `nachweisId`) liest der Trigger aus `current_setting('readyloop.kontext', true)::jsonb`, gesetzt per `set_config(…, true)` in den RPCs.
- RPCs `security invoker` (RLS greift, eine Transaktion): `public.geraet_anlegen(p_geraet jsonb, p_pruefarten jsonb)`, `public.frist_setzen(p_pruefart uuid, p_frist jsonb, p_nachweis uuid)`, `public.geraet_verschieben(p_geraet uuid, p_bereich uuid, p_begruendung text)`, `public.betriebsstatus_setzen(p_geraet uuid, p_status text, p_begruendung text)`, `public.mitglied_speichern(p_mitgliedschaft jsonb, p_bereich_ids uuid[])` (ersetzt Bereichsmenge atomar). `grant execute … to authenticated`.

Abnahme:
- `tests/migration.test.ts`: jede neue Tabelle mit `enable row level security`; einzige `for delete`-Policy ist `bereich_verantwortung`; keine UPDATE-Policy auf `nachweis`/`ereignis`; alle Werte aus `ANLASS_ARTEN`, `MANGEL_SCHWEREN`, `MANGEL_STATUS`, `EREIGNIS_TYPEN` kommen in Checks vor; jede RPC ist `security invoker`.
- pgTAP (`supabase test db`, läuft nur mit lokaler Supabase; im Agentenlauf nicht ausführbar → Pilot-Gate G-5): VER Lager sieht keine Produktion-Mängel; Prüfer sieht nur Mängel zugewiesener Prüfarten; admin kann keine Frist setzen; VER kann Gerät nicht in fremden Bereich verschieben; deaktiviertes Mitglied sieht nichts; letzter Admin nicht deaktivierbar; `mangel` `behoben → offen` scheitert.

### BE-10 Demo und Dienste I2

Dateien: `src/server/repo/demo/daten.ts`, `src/server/repo/demo/repository.ts`, `src/server/dienste.ts` (Lesemodelle, Zuweisung, GBU-Verweis, Betriebsstatus, Verschieben, Anlass, Frist mit Nachweis-Bezug), `src/server/dienste-maengel.ts`, `src/server/dienste-verwaltung.ts`, Tests `tests/dienste-i2.test.ts`.

Demo-Daten (Ergänzung zu §2 BE-5):

| Gerät | Änderung | Neuer Ziel-Status |
|---|---|---|
| P-001 Brückenkran | offener Anlass `unfall_schadensfall` vor 3 Tagen („Anfahrschaden am Katzfahrwerk“) | vor_nutzung_pruefen |
| P-004 Winkelschleifer | zusätzlicher Nachweis −10 Tage `nicht_bestanden`; Mangel gefährlich, offen, „Schutzhaube gebrochen“, Verantwortliche Sabine Krüger, Termin heute | vor_nutzung_pruefen |
| V-003 Firmenwagen | `ausser_betrieb` (Ereignis vorhanden) | vor_nutzung_pruefen |
| L-006 Anschlagkette | Mangel erheblich, in Bearbeitung, Termin +20, Verantwortlicher Marco Lindner | gbu (unverändert) |
| L-008 Stehleiter | Mangel gering aus älterem Nachweis, behoben | ueberfaellig (unverändert) |
| L-003 Regal Reihe A | Mangel gering, offen, Termin −5 (Termin überschritten); GBU-Verweis „GBU Lager 2025, Abschn. 3 Regale“ | ok (unverändert) |
| L-001 Gabelstapler | Nachweis-Empfehlung 6 Monate beim letzten Nachweis | ueberfaellig (unverändert) |

- Prüfer Tobias Berger: `prueferTypen ['efk', 'sachkundiger']` → Qualifikationswarnung bei P-001/P-002 (Kran: zbp).
- Zweite Organisation „Muster Metallbau GmbH“ (fiktiv), Standort „Werk“, Bereich „Werkstatt“ (`werkstatt_fertigung`), 2 Geräte (Säulenbohrmaschine, Hallenkran 2 t) mit Prüfarten, beide Tobias Berger zugewiesen; Berger hat dort eine Prüfer-Mitgliedschaft. Andere Demo-Rollen sind nur Mitglied der ersten Organisation.
- Statusverteilung erste Organisation danach: ueberfaellig 2 (L-001, L-008), vor_nutzung_pruefen 3, unbekannt 2, gbu 3, bald_faellig 3, ok ≥ 2.
- `ladeBenutzerEin` im Demo: unbekannte E-Mail → neuer Benutzer mit `randomUUID()`, `neu: true`; bekannte → vorhandene ID, `neu: false`. Kein Versand.

Abnahme (Tests gegen Dienste mit Demo-Repository):
- Statusverteilung wie oben; Liste der ersten Organisation unverändert 20 Geräte.
- `prueferZuweisen` als VER Lager für Produktion-Prüfart → Fehler; als ADM → ok + Ereignis `pruefer_zugewiesen`; Zuweisung an Sifa-Benutzer → Fehler; an deaktivierten Prüfer → Fehler.
- `geraetVerschieben` VER Lager → Produktion: Fehler; ADM L-007 → Produktion: Bereich geändert, Frist unverändert, Ereignis mit beiden Bereichsnamen; Lager-VER sieht L-007 danach nicht mehr.
- `betriebsstatusSetzen` V-003 → `in_betrieb` → Status `ueberfaellig`; `ausgemustert` → Validierungsfehler.
- `anlassErfassen` für L-003 → `vor_nutzung_pruefen`; danach `nachweisErfassen` `ohne_maengel` heute → `ok`, Anlass erledigt; `anlassAufheben` mit Grund < 10 Zeichen → Fehler.
- `mangelErfassen` als PRF ohne Prüfart → Fehler; als PRF für zugewiesene Prüfart → ok, `verantwortlichId = null`; aus Nachweis eines anderen Geräts → Fehler; Termin gestern → Fehler.
- `mangelKenntnisNehmen` → `in_bearbeitung`, Kenntnis gestempelt; `mangelBeheben` mit `behobenAm` in der Zukunft → Fehler; zweites Beheben → Fehler.
- `mitgliedEinladen` bekannte E-Mail in derselben Organisation → Fehler am Feld `email`; VER ohne Bereich → Fehler am Feld `bereichIds`; `mitgliedAendern` letzter Admin auf `sifa` → Fehler; eigene Mitgliedschaft deaktivieren → Fehler.
- `fristFreigeben` mit `nachweisId` → Ereignis enthält `nachweisId` und `richtung`; `nachweisId` einer anderen Prüfart → Fehler.
- Prüfer Berger: `holeSitzung` mit Organisation 2 → nur 2 Aufgaben; mit Organisation 1 → 6 wie in I1.

### BE-11 Datenzugriff und Actions I2

Dateien: `src/server/data.ts`, `src/server/actions.ts`, `src/server/sitzung.ts`.

- `betriebsmodus()` nach F-8; `istDemoModus()` = `betriebsmodus() === 'demo'`. `holeRepository()` wird `async` (Supabase braucht `await cookies()`).
- Demo-Sitzung: Organisation aus Cookie `rl_org`, sonst alphabetisch erste aktive Mitgliedschaft; `Sitzung.organisationen` befüllt.
- Alle neuen Funktionen aus §5.4/§5.5 für den Demo-Modus; Mehrfachfelder (`bereichIds`, `prueferTypen`, `geraetPruefartIds`) über `formData.getAll`.
- `zurueck`-Feld bei `mangelErfassen`: nur relative Pfade (`/^\/[a-z0-9\/\-?=&]*$/i`, kein `//`), sonst Default.

Abnahme: `npm run build` ohne Env grün; mit `NODE_ENV=production` ohne Env und ohne `READYLOOP_DEMO` liefert `betriebsmodus()` `'unkonfiguriert'` (Unit-Test über Env-Stubs); jede neue Action prüft Recht und gibt `feldfehler` mit Formularfeldnamen zurück.

### BE-12 Supabase-Auth und Sitzung

Dateien: `src/server/supabase/server.ts` (`erzeugeServerClient()` mit `@supabase/ssr`, Cookie-Set in Server Components per try/catch), `src/server/supabase/admin.ts` (Service-Role-Client, nur `ladeBenutzerEin`), `src/middleware.ts` (Session-Refresh nur im Modus `supabase`; Matcher ohne `_next/static`, `_next/image`, `favicon.ico`), `src/app/api/auth/confirm/route.ts`, `src/server/sitzung.ts`, `src/server/actions.ts` (Auth-Actions), `.env.example`.

- Env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (nur Server, nur Einladung), `NEXT_PUBLIC_SITE_URL` (Links in Mails), `READYLOOP_DEMO`.
- `/api/auth/confirm?token_hash&type&next`: `verifyOtp` für `invite` und `recovery`, dann Redirect auf `next` (nur relative Pfade, Default `/passwort-neu`); Fehler → `/login?fehler=link`.
- E-Mail-Vorlagen (Invite, Reset) in `supabase/config.toml` auf `{{ .SiteURL }}/api/auth/confirm?token_hash={{ .TokenHash }}&type=invite|recovery&next=/passwort-neu`.
- `leseSitzung()` im Modus `supabase`: `auth.getUser()`, aktive Mitgliedschaften, Organisation nach `rl_org`; Benutzername = `mitgliedschaft.anzeigename`.
- `abmelden`: `signOut`, Cookies `rl_org` und `rl_demo_rolle` löschen.

Abnahme: Build mit Dummy-Env (`NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co`, Anon-Key `x`) grün; Service-Role-Key kommt in keiner Datei unter `src/app/**` und keinem `NEXT_PUBLIC_*` vor (Test per Grep in `tests/`); `passwortVergessen` liefert für bekannte und unbekannte E-Mail dieselbe Antwort.

### BE-13 Supabase-Repository Teil 1

Dateien: `src/server/repo/supabase/repository.ts`, `src/server/repo/supabase/mapping.ts`, `tests/supabase-mapping.test.ts`.

- Fabrik `supabaseRepository(client, organisationId)`; alle Lesemethoden mit Spaltenauswahl, Mapping snake_case ↔ Vertrag in `mapping.ts` (reine Funktionen).
- `legeGeraetAn` über RPC `geraet_anlegen` (Prüfarten ohne Frist; eine Transaktion). `setzeFrist` über RPC `frist_setzen`.
- `erfasseNachweis`: **erst** PDF nach `nachweise/{org}/{geraet}/{pruefart}/{nachweisId}.pdf` hochladen (`contentType: application/pdf`, `upsert: false`), **dann** Nachweis-Zeile mit derselben ID einfügen; schlägt das Einfügen fehl, bleibt die Datei verwaist (kein Löschrecht) und wird geloggt. Parameter `ereignis` und `letztePruefung` ignorieren (Trigger).
- `holeNachweisPdf`: Download über den Benutzer-Client (Storage-RLS).
- Fehler aus Postgres (`23514`, `42501`, `23505`) auf `DienstErgebnis`-Fehler mit deutscher Meldung abbilden (`mapping.ts: pgFehlerText`).

Abnahme: Mapping-Tests je Entität hin und zurück (inkl. `FestgelegteFrist`-Snapshot, `GbuDokument`, `Mangel`, `Anlass`); `pgFehlerText('23505')` → „bereits vorhanden“; typecheck grün.

### BE-14 Supabase-Repository Teil 2

Dateien: `src/server/repo/supabase/repository.ts`, `src/server/supabase/admin.ts`, Tests.

- `speichereBereich` (insert/update), `speichereMitgliedschaft` über RPC `mitglied_speichern`, `setzePruefer`/`setzeGbuDokument` (UPDATE Prüfart), `verschiebeGeraet`/`setzeBetriebsstatus` über RPCs, `erfasseAnlaesse` (ein INSERT mit n Zeilen), `hebeAnlassAuf`, `erfasseMangel`, `aktualisiereMangel`.
- `ladeBenutzerEin`: Service-Role `auth.admin.inviteUserByEmail(email, { redirectTo: SITE_URL + '/api/auth/confirm?next=/passwort-neu', data: { name } })`; existiert die E-Mail bereits → vorhandene ID, `neu: false`, keine Mail.

Abnahme: typecheck/test grün; manuelle Prüfung gegen lokale Supabase als Teil von QA-2 bzw. Gate G-5.

### FE-6 Status und Listen

Dateien: `src/components/{StatusAmpel,Pruefplakette,StatusZaehler,GeraeteFilter,GeraeteTabelle,VerlaufListe,BetriebsstatusBadge}.tsx`.

- `vor_nutzung_pruefen`: Farbe brick, Symbol „!“ (nicht nur Farbe), Label aus `STATUS_LABEL`, bei vorhandenem `grund` Zusatz aus `VOR_NUTZUNG_GRUND_LABEL`. Prüfplakette: wie überfällig; ohne `faelligAm` Mitte „!“.
- Zähler und Filter iterieren `FRIST_STATUS` (neuer Status automatisch dabei).
- Geräteliste: Spalte „Mängel“ mit `offeneMaengel` (nur > 0 anzeigen), `BetriebsstatusBadge` bei `ausser_betrieb`.
- `VerlaufListe`: Text aus `EREIGNIS_LABEL`, bei bekannten Daten Zusatz (z. B. „Lager → Produktion“, „12 → 6 Monate (kürzer)“).

### FE-7 Anmeldung und Navigation

Dateien: `src/app/page.tsx`, `src/app/login/page.tsx`, `src/app/passwort-vergessen/page.tsx`, `src/app/passwort-neu/page.tsx`, `src/app/organisation/page.tsx`, `src/app/kein-zugang/page.tsx`, `src/components/{LoginForm,PasswortVergessenForm,PasswortNeuForm,OrganisationWahl,AppHeader}.tsx`.

- `/`: nach `holeAnmeldestatus()`: `unkonfiguriert`/`abgemeldet` → `/login`; `ohne_mitgliedschaft` → `/kein-zugang`; sonst PRF → `/pruefer`, andere → `/geraete`.
- `/login`: Modus `demo` → Rollenwahl wie I1; `supabase` → E-Mail, Passwort, Link „Passwort vergessen“, Meldung bei `?fehler=link`; `unkonfiguriert` → Hinweis „Readyloop ist nicht konfiguriert“ ohne Formular.
- `/passwort-neu`: Passwort + Wiederholung (min. 10 Zeichen); ohne Auth-Sitzung → Hinweis + Link `/passwort-vergessen`.
- `/organisation`: Liste aus `listeMeineOrganisationen()` mit Rolle, aktuelle markiert, Auswahl per `waehleOrganisation`.
- Header: Organisationsname; Wechsel-Link nur bei `sitzung.organisationen.length > 1`; Navigation: Geräte (ADM/SIF/VER), Prüfaufgaben (PRF), Mängel (`mangel.lesen`), Verwaltung (`bereich.verwalten`).

### FE-8 Verwaltung

Dateien: `src/app/admin/bereiche/page.tsx`, `src/app/admin/mitglieder/page.tsx`, `src/app/admin/mitglieder/neu/page.tsx`, `src/app/admin/mitglieder/[id]/page.tsx`, `src/components/{BereichForm,BereicheTabelle,MitgliedForm,MitgliederTabelle}.tsx`.

- Seiten nur mit `bereich.verwalten` bzw. `mitglied.verwalten` (`erfordereSitzung(aktion)`).
- Bereiche: Tabelle (Name, Einsatzort, Geräte, Verantwortliche) mit Inline-Bearbeiten; Formular neu. Hinweis bei Einsatzort-Änderung: „Fristvorschläge der Geräte können sich ändern“.
- Mitglieder: Tabelle (Name, E-Mail, Rolle, Bereiche, Qualifikation, aktiv); Einladen: E-Mail, Name, Rolle (`EINLADBARE_ROLLEN`), Bereiche (Checkboxen, nur bei VER), Prüfertypen (Checkboxen, nur bei PRF). Erfolgsmeldung aus `meldung`. Ändern: zusätzlich „aktiv“; bei `istEigeneMitgliedschaft` Rolle und aktiv gesperrt.

### FE-9 Gerätedetail I2

Dateien: `src/app/geraete/[id]/page.tsx`, `src/app/nachweise/neu/[pruefartId]/page.tsx`, `src/components/{PruefartKarte,FristFreigabeForm,NachweisForm,PrueferZuweisungForm,GbuVerweisForm,BetriebsstatusForm,GeraetVerschiebenForm,AnlassForm,AnlassListe}.tsx`.

- Kopf: `BetriebsstatusBadge`; bei `geraet.bearbeiten`: Betriebsstatus umschalten (Begründung optional; beim Zurücksetzen auf „in Betrieb“ Warnung, wenn eine Prüfart `grund = 'ausser_betrieb'` hat) und Verschieben (Ziele aus `listeBereiche()` ohne aktuellen Bereich).
- Anlass (bei `anlass.erfassen`): Art, Datum (Default heute), Beschreibung, Prüfarten als Checkboxen; Liste offener und erledigter Anlässe mit „Aufheben“ (Begründung).
- Prüfart-Karte: Prüfer-Auswahl aus `listePrueferOptionen()` (bei `pruefer.zuweisen`) mit Warnung über `qualifikationsWarnung(...)` aus `@/domain/qualifikation` vor dem Speichern und `ansicht.qualifikationsWarnung` danach; GBU-Verweis anzeigen/setzen (bei `frist.freigeben`); `fristHinweis` als Kasten mit Button „Frist nach Prüfung festlegen“, der `FristFreigabeForm` mit `nachweisId` = `ansicht.letzterNachweis.id` und Monate = Empfehlung vorbelegt; `offeneMaengel`-Zähler.
- Nachweisformular: optionales Feld „Empfohlene Frist (Monate)“ mit Hinweis „Empfehlung, wirkt erst nach Freigabe“.

### FE-10 Mängel

Dateien: `src/app/maengel/page.tsx`, `src/app/maengel/neu/page.tsx`, `src/app/maengel/[id]/page.tsx`, `src/app/geraete/[id]/page.tsx` (Abschnitt Mängel einbinden), `src/components/{MaengelTabelle,MaengelFilter,MangelForm,MangelKenntnisForm,MangelBehebenForm,MangelStatusBadge}.tsx`.

- `/maengel`: Filter Status (Default offen), Bereich, Schwere als URL-Parameter; Spalten Gerät (Link), Bereich, Prüfart, Beschreibung, Schwere, Verantwortlich, Termin (rot bei `terminUeberschritten`), Status. Keine Auswertung je Person (R-45).
- `/maengel/neu?geraet=&pruefart=&nachweis=&zurueck=`: `holeMangelFormular()`; `notFound()` bei `null`; Termin vorbelegt mit `terminVorschlag(schwere, heute)` beim Wechsel der Schwere; Verantwortlich-Auswahl nur, wenn `verantwortliche` nicht leer.
- `/maengel/[id]`: Details, Verlauf (Erfassung, Kenntnis, Behebung je mit Name und Datum); Kenntnisnahme-Formular (Verantwortlich, Termin) bei `offen`; Behebungs-Formular bei `offen`/`in_bearbeitung`; beides nur bei `mangel.bearbeiten`.
- Geräteakte: Abschnitt „Mängel“ (offene zuerst), Button „Mangel erfassen“ bei `mangel.erfassen`; Hinweis „Mängel aus Nachweis vom … noch nicht erfasst“ bei `maengelErfassenFuerNachweisId`.

### QA-2

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (a) ohne Env, (b) mit Dummy-Supabase-Env. Demo-Durchlauf: ADM lädt Prüferin ein und weist ihr L-003 zu (Warnung prüfen); ADM verschiebt L-007 nach Produktion; VER erfasst Anlass für L-005 → „vor Nutzung prüfen“; PRF (Berger) wechselt Organisation, erfasst Nachweis `maengel_weiterbetrieb` mit Empfehlung 6 für L-001 → Mängelformular → Mangel; VER nimmt Kenntnis und behebt; SIF legt Frist nach Ergebnis fest (Ereignis mit Richtung `kuerzer`); V-003 zurück in Betrieb → überfällig. Supabase-Durchlauf und `supabase test db` nur, wenn lokale Supabase verfügbar; sonst als offen melden (Gate G-5).

---

## 5. TypeScript-Vertrag Inkrement 2

Verbindlich für BE und FE. Ergänzt/ändert §3. Nicht aufgeführte Teile von §3 gelten unverändert. „GEÄNDERT“ ersetzt die I1-Definition vollständig.

### 5.1 `src/domain/types.ts`

```ts
// Vertrag Inkrement 2 – siehe docs/backlog.md §5.1 (ergänzt §3.1)

// ---------- Status ----------

// GEÄNDERT: neuer Status; Reihenfolge = Schwere absteigend (F-9)
export const FRIST_STATUS = ['ueberfaellig', 'vor_nutzung_pruefen', 'unbekannt', 'gbu', 'bald_faellig', 'ok'] as const;
export type FristStatus = (typeof FRIST_STATUS)[number];

// GEÄNDERT
export const STATUS_LABEL: Record<FristStatus, string> = {
  ueberfaellig: 'Überfällig – nicht verwenden',
  vor_nutzung_pruefen: 'Vor Nutzung prüfen – nicht verwenden',
  unbekannt: 'Prüfdatum unbekannt – Prüfung veranlassen',
  gbu: 'Frist über GBU festlegen',
  bald_faellig: 'Bald fällig',
  ok: 'In Ordnung',
};

export const VOR_NUTZUNG_GRUENDE = ['anlass', 'nicht_bestanden', 'ausser_betrieb', 'gefaehrlicher_mangel'] as const;
export type VorNutzungGrund = (typeof VOR_NUTZUNG_GRUENDE)[number];

export const VOR_NUTZUNG_GRUND_LABEL: Record<VorNutzungGrund, string> = {
  anlass: 'Anlassprüfung offen',
  nicht_bestanden: 'Letzte Prüfung nicht bestanden',
  ausser_betrieb: 'Außer Betrieb, Frist abgelaufen',
  gefaehrlicher_mangel: 'Gefährlicher Mangel offen',
};

// GEÄNDERT: grund ergänzt
export interface StatusErgebnis {
  status: FristStatus;
  faelligAm: IsoDate | null;
  restTage: number | null; // faelligAm − heute; negativ = überfällig
  grund?: VorNutzungGrund; // nur bei status 'vor_nutzung_pruefen'
}

// ---------- Betrieb, Rollen ----------

export const BETRIEBSSTATUS_LABEL: Record<Betriebsstatus, string> = {
  in_betrieb: 'In Betrieb',
  ausser_betrieb: 'Außer Betrieb',
  ausgemustert: 'Ausgemustert',
};

/** In I2 setzbar; 'ausgemustert' folgt in I4. */
export const WAEHLBARER_BETRIEBSSTATUS = ['in_betrieb', 'ausser_betrieb'] as const;
export type WaehlbarerBetriebsstatus = (typeof WAEHLBARER_BETRIEBSSTATUS)[number];

/** 'mitarbeiter' ab I5. */
export const EINLADBARE_ROLLEN = ['admin', 'sifa', 'verantwortlicher', 'pruefer'] as const;
export type EinladbareRolle = (typeof EINLADBARE_ROLLEN)[number];

export type Betriebsmodus = 'demo' | 'supabase' | 'unkonfiguriert';
export type Anmeldestatus = 'unkonfiguriert' | 'abgemeldet' | 'ohne_mitgliedschaft' | 'angemeldet';

// ---------- Anlass (F-10) ----------

export const ANLASS_ARTEN = [
  'inbetriebnahme',
  'aenderung_instandsetzung',
  'unfall_schadensfall',
  'laengere_nichtbenutzung',
  'naturereignis',
  'sonstiges',
] as const;
export type AnlassArt = (typeof ANLASS_ARTEN)[number];

export const ANLASS_ART_LABEL: Record<AnlassArt, string> = {
  inbetriebnahme: 'Vor (Wieder-)Inbetriebnahme',
  aenderung_instandsetzung: 'Prüfpflichtige Änderung/Instandsetzung',
  unfall_schadensfall: 'Unfall oder Schadensfall',
  laengere_nichtbenutzung: 'Längere Nichtbenutzung',
  naturereignis: 'Naturereignis',
  sonstiges: 'Sonstiges außergewöhnliches Ereignis',
};

// ---------- Mängel (F-14) ----------

/** Reihenfolge = Schwere absteigend. */
export const MANGEL_SCHWEREN = ['gefaehrlich', 'erheblich', 'gering'] as const;
export type MangelSchwere = (typeof MANGEL_SCHWEREN)[number];

export const MANGEL_SCHWERE_LABEL: Record<MangelSchwere, string> = {
  gefaehrlich: 'Gefährlich – Weiterbetrieb nicht zulässig',
  erheblich: 'Erheblich – zeitnah beheben',
  gering: 'Gering – bis Termin beheben',
};

/** Vorschlag Termin = heute + Tage (Q-16). */
export const MANGEL_TERMIN_TAGE: Record<MangelSchwere, number> = { gefaehrlich: 0, erheblich: 30, gering: 90 };

export const MANGEL_STATUS = ['offen', 'in_bearbeitung', 'behoben'] as const;
export type MangelStatus = (typeof MANGEL_STATUS)[number];

export const MANGEL_STATUS_LABEL: Record<MangelStatus, string> = {
  offen: 'Offen',
  in_bearbeitung: 'In Bearbeitung',
  behoben: 'Behoben',
};

// ---------- Ereignisse und Aktionen ----------

// GEÄNDERT
export const EREIGNIS_TYPEN = [
  'geraet_angelegt',
  'frist_freigegeben',
  'nachweis_erfasst',
  'pruefer_zugewiesen',
  'gbu_dokument_gesetzt',
  'geraet_verschoben',
  'betriebsstatus_geaendert',
  'anlass_erfasst',
  'anlass_aufgehoben',
  'mangel_erfasst',
  'mangel_kenntnis',
  'mangel_behoben',
  'bereich_gespeichert',
  'mitglied_gespeichert',
] as const;
export type EreignisTyp = (typeof EREIGNIS_TYPEN)[number];

export const EREIGNIS_LABEL: Record<EreignisTyp, string> = {
  geraet_angelegt: 'Gerät angelegt',
  frist_freigegeben: 'Frist freigegeben',
  nachweis_erfasst: 'Nachweis erfasst',
  pruefer_zugewiesen: 'Prüfer zugewiesen',
  gbu_dokument_gesetzt: 'GBU-Verweis gesetzt',
  geraet_verschoben: 'Gerät verschoben',
  betriebsstatus_geaendert: 'Betriebsstatus geändert',
  anlass_erfasst: 'Anlass erfasst',
  anlass_aufgehoben: 'Anlass aufgehoben',
  mangel_erfasst: 'Mangel erfasst',
  mangel_kenntnis: 'Mangel zur Kenntnis genommen',
  mangel_behoben: 'Mangel behoben',
  bereich_gespeichert: 'Bereich gespeichert',
  mitglied_gespeichert: 'Mitglied gespeichert',
};

// GEÄNDERT
export const AKTIONEN = [
  'geraet.lesen',
  'geraet.anlegen',
  'geraet.bearbeiten', // verschieben, Betriebsstatus
  'frist.freigeben', // inkl. GBU-Verweis
  'nachweis.lesen',
  'nachweis.erfassen',
  'pruefaufgaben.lesen',
  'pruefer.zuweisen',
  'anlass.erfassen', // inkl. aufheben
  'mangel.lesen',
  'mangel.erfassen',
  'mangel.bearbeiten', // Kenntnisnahme, Behebung
  'verlauf.lesen',
  'katalog.lesen',
  'katalog.freigeben',
  'bereich.verwalten',
  'mitglied.verwalten',
] as const;
export type Aktion = (typeof AKTIONEN)[number];

// ---------- Stammdaten ----------

// GEÄNDERT
export interface Mitgliedschaft {
  id: Id;
  organisationId: Id;
  benutzerId: Id;
  rolle: Rolle;
  bereichIds: Id[]; // nur für 'verantwortlicher' befüllt
  prueferTypen: PrueferTyp[]; // nur für 'pruefer' befüllt (R-10)
  aktiv: boolean;
}

export interface OrganisationOption {
  id: Id;
  name: string;
  rolle: Rolle;
}

// GEÄNDERT
export interface Sitzung {
  benutzer: Benutzer;
  organisation: Organisation;
  mitgliedschaftId: Id;
  rolle: Rolle;
  bereichIds: Id[];
  organisationen: OrganisationOption[]; // alle aktiven Mitgliedschaften, alphabetisch
  demo: boolean;
}

// ---------- Prüfarten, Nachweise ----------

/** R-11: Verweis auf die Gefährdungsbeurteilung, kein Upload in I2. */
export interface GbuDokument {
  titel: string; // z. B. 'GBU Lager 2025, Abschn. 3'
  url: string | null; // nur https://
}

// GEÄNDERT: gbuDokument ergänzt
export interface GeraetPruefart {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  katalogSchluessel: string | null;
  bezeichnung: string;
  herstellerfristMonate: number | null;
  herstellerfristQuelle: string | null;
  frist: FestgelegteFrist | null;
  letztePruefung: IsoDate | null;
  letztePruefungHerkunft: Datumsherkunft;
  zugewiesenerPrueferId: Id | null;
  gbuDokument: GbuDokument | null;
}

// GEÄNDERT: fristEmpfehlungMonate ergänzt
export interface Nachweis {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  geraetPruefartId: Id;
  pruefdatum: IsoDate;
  ergebnis: PruefErgebnis;
  pruefumfang: string;
  prueferName: string;
  prueferBenutzerId: Id | null;
  unterschriftImPdf: boolean;
  pdfDateiname: string;
  pdfSha256: string;
  fristEmpfehlungMonate: number | null; // Empfehlung des Prüfers, wirkt nie selbst (F-13)
  erfasstVon: Id;
  erfasstAm: IsoDateTime;
}

export interface Anlass {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  geraetPruefartId: Id;
  art: AnlassArt;
  datum: IsoDate;
  beschreibung: string;
  erfasstVon: Id;
  erfasstVonName: string;
  erfasstAm: IsoDateTime;
  aufgehobenVon: Id | null;
  aufgehobenVonName: string | null;
  aufgehobenAm: IsoDateTime | null;
  aufhebungsgrund: string | null;
}

export interface AnlassAnsicht extends Anlass {
  pruefartBezeichnung: string;
  offen: boolean; // F-10
  erledigtDurchNachweisId: Id | null;
}

export interface Mangel {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  geraetPruefartId: Id | null; // null = freier Mangel am Gerät
  nachweisId: Id | null;
  beschreibung: string;
  schwere: MangelSchwere;
  termin: IsoDate;
  status: MangelStatus;
  verantwortlichId: Id | null; // Benutzer-ID; null bis Kenntnisnahme, wenn vom Prüfer erfasst
  erfasstVon: Id;
  erfasstVonName: string;
  erfasstAm: IsoDateTime;
  kenntnisVon: Id | null;
  kenntnisVonName: string | null;
  kenntnisAm: IsoDateTime | null;
  behobenAm: IsoDate | null; // Datum der Behebung
  behobenDurch: string | null; // Person oder Firma, die behoben hat
  behebung: string | null; // Maßnahme
  behebungErfasstVon: Id | null;
  behebungErfasstVonName: string | null;
  behebungErfasstAm: IsoDateTime | null;
}

export interface MangelAnsicht extends Mangel {
  geraetBezeichnung: string;
  inventarnummer: string | null;
  bereichId: Id;
  bereichName: string;
  pruefartBezeichnung: string | null;
  verantwortlichName: string | null;
  terminUeberschritten: boolean; // status ≠ behoben und termin < heute
}

export interface MangelFilter {
  status?: 'offen' | 'behoben' | 'alle'; // Default 'offen' = offen + in_bearbeitung
  bereichId?: Id;
  schwere?: MangelSchwere;
}

export interface PersonOption {
  benutzerId: Id;
  name: string;
  rolle: Rolle;
}

export interface PrueferOption {
  benutzerId: Id;
  name: string;
  prueferTypen: PrueferTyp[];
}

export interface MangelFormularKontext {
  geraet: Pick<Geraet, 'id' | 'bezeichnung' | 'inventarnummer'>;
  bereichName: string;
  pruefarten: { id: Id; bezeichnung: string }[]; // im Geltungsbereich; Prüfer: nur zugewiesene
  nachweis: Pick<Nachweis, 'id' | 'geraetPruefartId' | 'pruefdatum' | 'ergebnis'> | null;
  vorbelegtePruefartId: Id | null;
  verantwortliche: PersonOption[]; // leer für Prüfer → Feld ausblenden
  heute: IsoDate;
}

// ---------- Verwaltung ----------

export interface BereichAnsicht {
  bereich: Bereich;
  geraeteAnzahl: number;
  verantwortliche: PersonOption[];
}

export interface MitgliedAnsicht {
  mitgliedschaftId: Id;
  benutzer: Benutzer;
  rolle: Rolle;
  bereichIds: Id[];
  bereichNamen: string[];
  prueferTypen: PrueferTyp[];
  aktiv: boolean;
  istEigeneMitgliedschaft: boolean;
}

// ---------- Lesemodelle ----------

// GEÄNDERT: I2-Felder ergänzt
export interface PruefartAnsicht {
  pruefart: GeraetPruefart;
  vorschlag: FristVorschlag;
  status: StatusErgebnis; // nach F-9 (Kontext: Betriebsstatus, Anlass, nicht bestanden)
  katalogEintrag: KatalogEintrag | null;
  weiterbetriebUnzulaessig: boolean; // letzter Nachweis 'nicht_bestanden'
  zugewiesenerPrueferName: string | null;
  qualifikationsWarnung: string | null; // F-15
  offeneAnlaesse: AnlassAnsicht[];
  offeneMaengel: number; // offen + in_bearbeitung an dieser Prüfart
  letzterNachweis: Pick<Nachweis, 'id' | 'pruefdatum' | 'ergebnis' | 'fristEmpfehlungMonate' | 'erfasstAm'> | null;
  fristHinweis: 'empfehlung_abweichend' | 'kuerzerer_vorschlag' | null; // F-13, F-16
  maengelErfassenFuerNachweisId: Id | null; // F-12: letzter Nachweis ≠ ohne_maengel ohne verknüpften Mangel
}

// GEÄNDERT: offeneMaengel ergänzt
export interface GeraetListenEintrag {
  geraet: Geraet;
  bereichName: string;
  gesamtStatus: FristStatus;
  naechsteFaelligkeit: IsoDate | null;
  offeneMaengel: number;
  pruefarten: { id: Id; bezeichnung: string; status: FristStatus; faelligAm: IsoDate | null }[];
}

// GEÄNDERT: maengel, anlaesse, gesamtStatusGrund ergänzt
export interface GeraetDetail {
  geraet: Geraet;
  bereich: Bereich;
  einsatzort: Einsatzort;
  gesamtStatus: FristStatus;
  gesamtStatusGrund: VorNutzungGrund | null; // gesetzt bei gesamtStatus 'vor_nutzung_pruefen'
  naechsteFaelligkeit: IsoDate | null;
  pruefarten: PruefartAnsicht[];
  nachweise: NachweisAnsicht[];
  maengel: MangelAnsicht[]; // offene zuerst, dann nach termin; leer ohne 'mangel.lesen'
  anlaesse: AnlassAnsicht[]; // absteigend nach datum
  verlauf: Ereignis[];
}
```

### 5.2 `src/domain/schemas.ts` (Ergänzungen, Zod 4)

```ts
import {
  ANLASS_ARTEN, EINLADBARE_ROLLEN, EINSATZORTE, MANGEL_SCHWEREN, PRUEFER_TYPEN, WAEHLBARER_BETRIEBSSTATUS,
} from './types';

const pflichtId = z.string().min(1);
const optId = z.preprocess(leerZuNull, z.string().min(1).nullable());
const checkbox = z.preprocess((v) => v === 'on', z.boolean());
const email = z.preprocess(
  (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
  z.email({ error: 'Bitte eine gültige E-Mail-Adresse angeben.' }),
);
export const PASSWORT_MIN = 10;

// Auth
export const anmeldenSchema = z.object({ email, passwort: z.string().min(1, 'Passwort fehlt') });
export const passwortVergessenSchema = z.object({ email });
export const passwortSetzenSchema = z
  .object({ passwort: z.string().min(PASSWORT_MIN, `Mindestens ${PASSWORT_MIN} Zeichen`).max(72), passwortWiederholung: z.string() })
  .refine((d) => d.passwort === d.passwortWiederholung, { message: 'Passwörter stimmen nicht überein.', path: ['passwortWiederholung'] });
export const organisationWaehlenSchema = z.object({ organisationId: pflichtId });

// Verwaltung
export const bereichSpeichernSchema = z.object({
  bereichId: optId, // null = neu
  name: z.string().trim().min(2).max(80),
  einsatzort: z.enum(EINSATZORTE),
});
export const mitgliedEinladenSchema = z
  .object({
    email,
    name: z.string().trim().min(2).max(120),
    rolle: z.enum(EINLADBARE_ROLLEN),
    bereichIds: z.array(pflichtId).max(50), // formData.getAll
    prueferTypen: z.array(z.enum(PRUEFER_TYPEN)).max(PRUEFER_TYPEN.length), // formData.getAll
  })
  .refine((d) => d.rolle !== 'verantwortlicher' || d.bereichIds.length > 0, {
    message: 'Verantwortliche brauchen mindestens einen Bereich.',
    path: ['bereichIds'],
  });
export const mitgliedAendernSchema = z
  .object({
    mitgliedschaftId: pflichtId,
    name: z.string().trim().min(2).max(120),
    rolle: z.enum(EINLADBARE_ROLLEN),
    bereichIds: z.array(pflichtId).max(50),
    prueferTypen: z.array(z.enum(PRUEFER_TYPEN)).max(PRUEFER_TYPEN.length),
    aktiv: checkbox,
  })
  .refine((d) => d.rolle !== 'verantwortlicher' || d.bereichIds.length > 0, {
    message: 'Verantwortliche brauchen mindestens einen Bereich.',
    path: ['bereichIds'],
  });
// Dienst normalisiert: bereichIds nur bei 'verantwortlicher', prueferTypen nur bei 'pruefer', sonst [].

// Geräte und Prüfarten
export const prueferZuweisenSchema = z.object({ geraetPruefartId: pflichtId, prueferId: optId }); // null = Zuweisung entfernen
export const gbuDokumentSetzenSchema = z
  .object({
    geraetPruefartId: pflichtId,
    titel: optText(200), // null = Verweis entfernen
    url: z.preprocess(leerZuNull, z.url({ protocol: /^https$/, error: 'Nur https-Links.' }).max(500).nullable()),
  })
  .refine((d) => d.titel !== null || d.url === null, { message: 'Link nur mit Titel.', path: ['titel'] });
export const betriebsstatusSetzenSchema = z.object({
  geraetId: pflichtId,
  betriebsstatus: z.enum(WAEHLBARER_BETRIEBSSTATUS),
  begruendung: optText(500),
});
export const geraetVerschiebenSchema = z.object({ geraetId: pflichtId, bereichId: pflichtId, begruendung: optText(500) });

// Anlass
export const anlassErfassenSchema = z.object({
  geraetId: pflichtId,
  geraetPruefartIds: z.array(pflichtId).min(1, 'Mindestens eine Prüfart wählen.').max(10), // formData.getAll
  art: z.enum(ANLASS_ARTEN),
  datum: isoDate, // zusätzlich im Dienst: ≤ heute
  beschreibung: z.string().trim().min(5).max(1000),
});
export const anlassAufhebenSchema = z.object({ anlassId: pflichtId, grund: z.string().trim().min(10).max(500) });

// Mängel
export const mangelErfassenSchema = z.object({
  geraetId: pflichtId,
  geraetPruefartId: optId,
  nachweisId: optId,
  beschreibung: z.string().trim().min(5).max(1000),
  schwere: z.enum(MANGEL_SCHWEREN),
  termin: isoDate, // zusätzlich im Dienst: ≥ heute
  verantwortlichId: optId, // Prüfer: immer null
  zurueck: optText(300), // relativer Pfad für Redirect, sonst Default
});
export const mangelKenntnisSchema = z.object({ mangelId: pflichtId, verantwortlichId: pflichtId, termin: isoDate });
export const mangelBehebenSchema = z.object({
  mangelId: pflichtId,
  behobenAm: isoDate, // ≤ heute und ≥ Erfassungsdatum
  behobenDurch: z.string().trim().min(2).max(120),
  behebung: z.string().trim().min(5).max(1000),
});

// GEÄNDERT: fristFreigebenSchema – beide Varianten zusätzlich
//   nachweisId: optId, // F-13: Bezug auf Nachweis, muss zur selben Prüfart gehören
// GEÄNDERT: nachweisErfassenSchema – zusätzlich
//   fristEmpfehlungMonate: z.preprocess(leerZuNull, z.coerce.number().int().min(1).max(120).nullable()),
```

Formularfelder je neuer/geänderter Action (Mehrfachfelder = mehrere Inputs gleichen Namens):

| Action | Felder |
|---|---|
| `anmelden` | `email`, `passwort` |
| `passwortVergessen` | `email` |
| `passwortSetzen` | `passwort`, `passwortWiederholung` |
| `waehleOrganisation` | `organisationId` |
| `bereichSpeichern` | `bereichId` (leer = neu), `name`, `einsatzort` |
| `mitgliedEinladen` | `email`, `name`, `rolle`, `bereichIds`*, `prueferTypen`* |
| `mitgliedAendern` | `mitgliedschaftId`, `name`, `rolle`, `bereichIds`*, `prueferTypen`*, `aktiv` (Checkbox) |
| `prueferZuweisen` | `geraetPruefartId`, `prueferId` (leer = entfernen) |
| `gbuDokumentSetzen` | `geraetPruefartId`, `titel` (leer = entfernen), `url` |
| `betriebsstatusSetzen` | `geraetId`, `betriebsstatus`, `begruendung` |
| `geraetVerschieben` | `geraetId`, `bereichId`, `begruendung` |
| `anlassErfassen` | `geraetId`, `geraetPruefartIds`*, `art`, `datum`, `beschreibung` |
| `anlassAufheben` | `anlassId`, `grund` |
| `mangelErfassen` | `geraetId`, `geraetPruefartId`, `nachweisId`, `beschreibung`, `schwere`, `termin`, `verantwortlichId`, `zurueck` |
| `mangelKenntnisNehmen` | `mangelId`, `verantwortlichId`, `termin` |
| `mangelBeheben` | `mangelId`, `behobenAm`, `behobenDurch`, `behebung` |
| `fristFreigeben` | wie I1 + `nachweisId` |
| `nachweisErfassen` | wie I1 + `fristEmpfehlungMonate` |

### 5.3 `src/domain/rechte.ts`

```ts
// GEÄNDERT
export const RECHTE: Record<Aktion, readonly Rolle[]> = {
  'geraet.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer'],
  'geraet.anlegen': ['admin', 'verantwortlicher'],
  'geraet.bearbeiten': ['admin', 'verantwortlicher'],
  'frist.freigeben': ['sifa', 'verantwortlicher'],
  'nachweis.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer'],
  'nachweis.erfassen': ['verantwortlicher', 'pruefer'],
  'pruefaufgaben.lesen': ['pruefer'],
  'pruefer.zuweisen': ['admin', 'verantwortlicher'],
  'anlass.erfassen': ['sifa', 'verantwortlicher'],
  'mangel.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer'],
  'mangel.erfassen': ['sifa', 'verantwortlicher', 'pruefer'],
  'mangel.bearbeiten': ['admin', 'sifa', 'verantwortlicher'],
  'verlauf.lesen': ['admin', 'sifa', 'verantwortlicher'],
  'katalog.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'],
  'katalog.freigeben': [],
  'bereich.verwalten': ['admin'],
  'mitglied.verwalten': ['admin'],
};

export function can(rolle: Rolle, aktion: Aktion): boolean; // unverändert
export function imGeltungsbereich(/* unverändert */): boolean;

/** F-16: admin immer (Ziel in eigener Organisation); verantwortlicher nur, wenn Quelle und Ziel eigene Bereiche sind; sonst false. */
export function darfVerschieben(
  sitzung: Pick<Sitzung, 'rolle' | 'bereichIds'>,
  vonBereichId: Id,
  nachBereichId: Id,
): boolean;
```

### 5.4 `src/server/data.ts` (Ergänzungen)

```ts
import type {
  Anmeldestatus, BereichAnsicht, Betriebsmodus, Id, MangelAnsicht, MangelFilter, MangelFormularKontext,
  MitgliedAnsicht, OrganisationOption, PersonOption, PrueferOption,
} from '@/domain/types';

/** F-8: 'supabase' bei URL + Anon-Key; 'demo' wenn beide fehlen und (NODE_ENV ≠ 'production' oder READYLOOP_DEMO === '1'); sonst 'unkonfiguriert'. */
export function betriebsmodus(): Betriebsmodus;

/** GEÄNDERT: betriebsmodus() === 'demo'. */
export function istDemoModus(): boolean;

/** Für '/' und Login: 'unkonfiguriert' | 'abgemeldet' | 'ohne_mitgliedschaft' (Supabase-Login ohne aktive Mitgliedschaft) | 'angemeldet'. */
export async function holeAnmeldestatus(): Promise<Anmeldestatus>;

/** true, wenn ein Supabase-Auth-Benutzer angemeldet ist (auch ohne Mitgliedschaft) – für /passwort-neu. Demo: false. */
export async function hatAuthSitzung(): Promise<boolean>;

/** Aktive Mitgliedschaften des angemeldeten Benutzers, alphabetisch (= sitzung.organisationen). */
export async function listeMeineOrganisationen(): Promise<OrganisationOption[]>;

// --- Mängel ---

/** mangel.lesen + Geltungsbereich (Prüfer: Mängel zugewiesener Prüfarten). Sortierung: Schwere, termin aufsteigend, erfasstAm. */
export async function listeMaengel(filter?: MangelFilter): Promise<MangelAnsicht[]>;

/** null ohne Recht oder außerhalb des Geltungsbereichs. */
export async function holeMangel(mangelId: Id): Promise<MangelAnsicht | null>;

/** mangel.erfassen + Gerät im Geltungsbereich; nachweisId muss zum Gerät gehören (setzt vorbelegtePruefartId). Sonst null. */
export async function holeMangelFormular(
  geraetId: Id,
  vorbelegung?: { geraetPruefartId?: Id; nachweisId?: Id },
): Promise<MangelFormularKontext | null>;

/** mangel.bearbeiten: aktive Mitglieder mit Rolle admin, sifa, verantwortlicher; alphabetisch. */
export async function listeMangelVerantwortliche(): Promise<PersonOption[]>;

// --- Prüfer ---

/** pruefer.zuweisen: aktive Mitglieder mit Rolle pruefer, alphabetisch. Sonst []. */
export async function listePrueferOptionen(): Promise<PrueferOption[]>;

// --- Verwaltung ---

/** bereich.verwalten, sonst notFound(). Alphabetisch. */
export async function listeBereicheVerwaltung(): Promise<BereichAnsicht[]>;

/** mitglied.verwalten, sonst notFound(). Aktive zuerst, dann alphabetisch. */
export async function listeMitglieder(): Promise<MitgliedAnsicht[]>;

/** mitglied.verwalten; null, wenn nicht in der Organisation. */
export async function holeMitglied(mitgliedschaftId: Id): Promise<MitgliedAnsicht | null>;

// Unverändert in der Signatur, inhaltlich erweitert: holeSitzung (organisationen), listeBereiche,
// listeGeraete (offeneMaengel, Status F-9), holeGeraetDetail (maengel, anlaesse, PruefartAnsicht I2),
// listeGeraetegruppen, listePrueferAufgaben (nur aktuelle Organisation), holeNachweisKontext, holeNachweisPdf.
```

### 5.5 `src/server/actions.ts` (Ergänzungen und Änderungen)

Alle Actions: `(prev: ActionState, formData: FormData) => Promise<ActionState>`, Sitzung + Recht + Geltungsbereich serverseitig, Validierung mit §5.2, `feldfehler` mit Formularfeldnamen.

```ts
'use server';
import type { ActionState } from '@/domain/types';

// --- Auth (BE-12) ---

/** Nur Modus supabase. signInWithPassword; Fehler immer 'E-Mail oder Passwort ist falsch.' (keine Unterscheidung).
 *  Erfolg: redirect('/'). */
export async function anmelden(prev: ActionState, formData: FormData): Promise<ActionState>;

/** Nur Modus supabase. resetPasswordForEmail mit redirectTo SITE_URL + '/api/auth/confirm?next=/passwort-neu'.
 *  Antwort immer { status: 'ok', meldung: 'Wenn ein Konto existiert, ist eine E-Mail unterwegs.' }. */
export async function passwortVergessen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** Verlangt Auth-Sitzung (aus Einladungs- oder Reset-Link). updateUser({ password }). Erfolg: redirect('/'). */
export async function passwortSetzen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** Nur eigene aktive Mitgliedschaft; setzt Cookie rl_org (httpOnly, sameSite lax, path '/'). Erfolg: redirect('/'). */
export async function waehleOrganisation(prev: ActionState, formData: FormData): Promise<ActionState>;

/** GEÄNDERT: Supabase signOut (Modus supabase), Cookies rl_org und rl_demo_rolle löschen; redirect('/login'). */
export async function abmelden(): Promise<void>;

// --- Verwaltung ---

/** bereich.verwalten. Neu oder ändern (Name, Einsatzort). Erfolg: revalidatePath('/admin/bereiche'),
 *  { status: 'ok', meldung: 'Bereich gespeichert', id: bereichId }. */
export async function bereichSpeichern(prev: ActionState, formData: FormData): Promise<ActionState>;

/** mitglied.verwalten. F-17. Erfolg: revalidatePath('/admin/mitglieder'),
 *  { status: 'ok', id: mitgliedschaftId, meldung: 'Einladung an … versendet.' | '… hat bereits ein Konto; Zugang angelegt.' }.
 *  Doppelte Mitgliedschaft → feldfehler.email. */
export async function mitgliedEinladen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** mitglied.verwalten. F-17 (letzter Admin, eigene Mitgliedschaft). Erfolg: { status: 'ok', meldung: 'Gespeichert', id }. */
export async function mitgliedAendern(prev: ActionState, formData: FormData): Promise<ActionState>;

// --- Geräte und Prüfarten ---

/** pruefer.zuweisen + Geltungsbereich; F-15. Erfolg: revalidatePath(`/geraete/${geraetId}`), '/pruefer';
 *  { status: 'ok', meldung: 'Prüfer zugewiesen' | 'Zuweisung entfernt', id: geraetPruefartId }. Warnung blockiert nicht. */
export async function prueferZuweisen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** frist.freigeben + Geltungsbereich; F-18. Erfolg: { status: 'ok', meldung: 'GBU-Verweis gespeichert', id: geraetPruefartId }. */
export async function gbuDokumentSetzen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** geraet.bearbeiten + Geltungsbereich; F-11. Erfolg: { status: 'ok', meldung: 'Betriebsstatus geändert', id: geraetId }. */
export async function betriebsstatusSetzen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** geraet.bearbeiten + darfVerschieben; F-16. Erfolg: revalidatePath('/geraete'), redirect(`/geraete/${geraetId}`).
 *  (Redirect, weil VER das Gerät nach dem Verschieben evtl. nicht mehr sieht → dann redirect('/geraete').) */
export async function geraetVerschieben(prev: ActionState, formData: FormData): Promise<ActionState>;

/** anlass.erfassen + Geltungsbereich; F-10; datum ≤ heute; alle Prüfarten gehören zum Gerät.
 *  Erfolg: { status: 'ok', meldung: 'Anlass erfasst', id: geraetId }. */
export async function anlassErfassen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** anlass.erfassen + Geltungsbereich; nur offene, nicht aufgehobene Anlässe. Erfolg: { status: 'ok', meldung: 'Anlass aufgehoben', id: anlassId }. */
export async function anlassAufheben(prev: ActionState, formData: FormData): Promise<ActionState>;

/** GEÄNDERT: zusätzlich nachweisId (F-13). Rückgabe wie I1. */
export async function fristFreigeben(prev: ActionState, formData: FormData): Promise<ActionState>;

/** GEÄNDERT: zusätzlich fristEmpfehlungMonate. Erfolg: Ergebnis ≠ 'ohne_maengel' und can(rolle, 'mangel.erfassen') →
 *  redirect(`/maengel/neu?geraet=${geraetId}&pruefart=${pruefartId}&nachweis=${nachweisId}&zurueck=${encodeURIComponent(ziel)}`)
 *  mit ziel = '/pruefer' (pruefer) bzw. `/geraete/${geraetId}`; sonst wie I1. */
export async function nachweisErfassen(prev: ActionState, formData: FormData): Promise<ActionState>;

// --- Mängel ---

/** mangel.erfassen + Geltungsbereich; F-14. Erfolg: revalidatePath('/maengel', `/geraete/${geraetId}`),
 *  redirect(zurueck ?? (pruefer ? '/pruefer' : `/maengel/${mangelId}`)). */
export async function mangelErfassen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** mangel.bearbeiten + Geltungsbereich; nur Status 'offen'; verantwortlichId aus listeMangelVerantwortliche.
 *  Erfolg: { status: 'ok', meldung: 'Zur Kenntnis genommen', id: mangelId }. */
export async function mangelKenntnisNehmen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** mangel.bearbeiten + Geltungsbereich; Status 'offen' oder 'in_bearbeitung'. Erfolg: { status: 'ok', meldung: 'Mangel behoben', id: mangelId }. */
export async function mangelBeheben(prev: ActionState, formData: FormData): Promise<ActionState>;
```

### 5.6 `src/server/repo/types.ts` (intern, BE)

```ts
// Ergänzungen zum Repository-Interface. Supabase: Ereignisse entstehen per Trigger; der Parameter `ereignis`
// wird dort ignoriert und dient der Demo. Gleiche Ereignisdaten in beiden Implementierungen (F-19).
export interface Repository {
  // … I1-Methoden unverändert, außer:
  setzeFrist(daten: { pruefartId: Id; frist: FestgelegteFrist; nachweisId: Id | null; ereignis: Ereignis }): Promise<void>;

  // Lesen I2
  listeAnlaesse(organisationId: Id): Promise<Anlass[]>;
  holeAnlass(id: Id): Promise<Anlass | null>;
  listeMaengel(organisationId: Id): Promise<Mangel[]>;
  holeMangel(id: Id): Promise<Mangel | null>;

  // Schreiben I2 (je Aufruf atomar)
  speichereBereich(daten: { bereich: Bereich; neu: boolean; ereignis: Ereignis }): Promise<void>;
  ladeBenutzerEin(daten: { email: string; name: string }): Promise<{ benutzerId: Id; neu: boolean }>;
  speichereMitgliedschaft(daten: { mitgliedschaft: Mitgliedschaft; benutzer: Benutzer; neu: boolean; ereignis: Ereignis }): Promise<void>;
  setzePruefer(daten: { pruefartId: Id; prueferId: Id | null; ereignis: Ereignis }): Promise<void>;
  setzeGbuDokument(daten: { pruefartId: Id; gbuDokument: GbuDokument | null; ereignis: Ereignis }): Promise<void>;
  verschiebeGeraet(daten: { geraetId: Id; bereichId: Id; begruendung: string | null; ereignis: Ereignis }): Promise<void>;
  setzeBetriebsstatus(daten: { geraetId: Id; betriebsstatus: WaehlbarerBetriebsstatus; begruendung: string | null; ereignis: Ereignis }): Promise<void>;
  erfasseAnlaesse(daten: { anlaesse: Anlass[]; ereignisse: Ereignis[] }): Promise<void>;
  hebeAnlassAuf(daten: { anlass: Anlass; ereignis: Ereignis }): Promise<void>; // anlass mit gesetzten aufgehoben*-Feldern
  erfasseMangel(daten: { mangel: Mangel; ereignis: Ereignis }): Promise<void>;
  aktualisiereMangel(daten: { mangel: Mangel; ereignis: Ereignis }): Promise<void>; // nur Übergänge nach F-14
}

// src/server/sitzung.ts – GEÄNDERT
export function betriebsmodus(): Betriebsmodus;
export async function holeRepository(): Promise<Repository>; // war synchron
export const ORG_COOKIE = 'rl_org';
```

### 5.7 Domänenfunktionen I2 (BE-8)

```ts
// src/domain/status.ts
export interface StatusKontext {
  betriebsstatus: Betriebsstatus;
  anlassOffen: boolean;
  nichtBestanden: boolean; // letzter Nachweis der Prüfart 'nicht_bestanden'
}
/** F-9. Ohne Kontext-Abweichung identisch zu berechneStatus. */
export function berechneStatusImKontext(
  pruefart: Pick<GeraetPruefart, 'frist' | 'letztePruefung'>,
  heute: IsoDate,
  kontext: StatusKontext,
  vorlaufTage?: number,
): StatusErgebnis;
/** GEÄNDERT: optional gefährlicher offener Mangel → mindestens 'vor_nutzung_pruefen'. */
export function gesamtStatus(status: readonly FristStatus[], gefaehrlicherMangelOffen?: boolean): FristStatus;
/** GEÄNDERT: 'ok' → 'spaeter', alles andere (inkl. vor_nutzung_pruefen) → 'faellig'. */
export function prueferGruppe(status: FristStatus): 'faellig' | 'spaeter';

// src/domain/anlass.ts
/** F-10: nicht aufgehoben und kein bestandener Nachweis derselben Prüfart mit pruefdatum ≥ anlass.datum. */
export function anlassErledigtDurch(
  anlass: Pick<Anlass, 'geraetPruefartId' | 'datum' | 'aufgehobenAm'>,
  nachweise: readonly Pick<Nachweis, 'id' | 'geraetPruefartId' | 'pruefdatum' | 'ergebnis'>[],
): { offen: boolean; nachweisId: Id | null };

// src/domain/maengel.ts
export function mangelUebergangErlaubt(von: MangelStatus, nach: MangelStatus): boolean;
export function terminVorschlag(schwere: MangelSchwere, heute: IsoDate): IsoDate;
export function istMangelOffen(m: Pick<Mangel, 'status'>): boolean; // offen | in_bearbeitung

// src/domain/qualifikation.ts
/** F-15. null = passt oder keine Anforderung. Sonst Warntext mit Labels aus PRUEFER_TYP_LABEL. */
export function qualifikationsWarnung(
  prueferTypen: readonly PrueferTyp[],
  gefordert: readonly PrueferTyp[] | null,
): string | null;

// src/domain/fristen.ts
export function fristRichtung(altMonate: number | null, neuMonate: number): 'erstmalig' | 'kuerzer' | 'laenger' | 'gleich';
```

### 5.8 Routen I2

| Route | Besitzer | Zugriff |
|---|---|---|
| `/login` | FE | öffentlich (Modus-abhängig) |
| `/passwort-vergessen` | FE | öffentlich, nur Modus supabase |
| `/passwort-neu` | FE | Auth-Sitzung (`hatAuthSitzung()`) |
| `/organisation` | FE | angemeldet |
| `/kein-zugang` | FE | Auth-Sitzung ohne aktive Mitgliedschaft |
| `/maengel` | FE | `mangel.lesen` |
| `/maengel/neu` | FE | `mangel.erfassen` + `holeMangelFormular` ≠ null |
| `/maengel/[id]` | FE | `mangel.lesen` + Geltungsbereich |
| `/admin/bereiche` | FE | `bereich.verwalten` |
| `/admin/mitglieder`, `/admin/mitglieder/neu`, `/admin/mitglieder/[id]` | FE | `mitglied.verwalten` |
| `GET /api/auth/confirm` | BE | öffentlich (Token im Link) |
| `src/middleware.ts` | BE | alle Seiten, nur Session-Refresh |

## 6. Inkrement I3M – Mitarbeiter – Pakete

Fachregeln F-20 bis F-29, Rechte-Matrix (MA), Datenkatalog §6a, User Stories US-17, US-18, US-27 bis US-33, offene Fragen Q-28 bis Q-46: `docs/requirements.md`. Vertrag: §7 unten.

Nicht in I3M: NFC, Offline, Service Worker, PWA-Manifest, Push, Mehrsprachigkeit, Foto zum Mangel, serverseitiges PDF, E-Mail-Benachrichtigungen (I3).

**Status (23.11.2026):** Alle Pakete BE-15 bis BE-20, D-I3M, FE-11 bis FE-16 und QA-3 sind erledigt, einschließlich der Review-Fixes (Commits 989f2ef, 5e4e748; Migration `supabase/migrations/20261129000000_review_i3m.sql`) und Design-Entscheidung E-5. Offen sind nur:
- **FE-15a** (einfarbige Prüfplakette auf dem Etikett): wartet auf die Freigabe von Max zu Designsystem §9.7. Bis dahin druckt FE-15 über den Ersatzweg (`PLAKETTE = 'statusfarbe'` in `src/app/etiketten/page.tsx`).
- **Gate G-4** (Betriebsrat) vor der ersten Mitarbeiter-Einladung im Pilot und **Gate G-5** (Migrationen inkl. `pg_cron`, `supabase test db` mit `rls_inkrement3m.test.sql` und `cron_pseudonymisierung.test.sql`) vor dem ersten echten Datensatz.

### Dateibesitz

| Besitzer | Dateien |
|---|---|
| backend-dev | `src/domain/**`, `src/server/**`, `src/app/api/**`, `src/middleware.ts`, `supabase/**`, `tests/**`, `.env.example`; **ausnahmsweise** `package.json` und Lockfile nur in BE-15 (neue Abhängigkeiten `qrcode`, `@types/qrcode` – von Max freigegeben) |
| frontend-dev | `src/app/**` außer `src/app/api/**`, `src/components/**` |
| designer | `docs/design/**` |
| niemand ohne Absprache | `tsconfig.json`, `next.config.*`, `eslint.config.*`, `src/app/globals.css` (Druckstile über eigene Datei `src/app/etiketten/druck.css`) |

Die FE-Pakete haben untereinander **keine gemeinsamen Dateien** (Tabelle unten); geteilte Komponenten werden nur vom erstellenden Paket geschrieben und von späteren nur importiert. Innerhalb von backend-dev laufen die Pakete nacheinander (gemeinsame Dateien `dienste*.ts`, `repo/**`). `src/app/geraete/[id]/page.tsx` (FE-14) und `src/components/AppHeader.tsx`, `src/app/login/page.tsx` (FE-11) gehören auch zu Designsystem-Paketen in `docs/design/umsetzung.md`: FE-11 und FE-14 erst starten, wenn die dort laufenden Pakete für diese Dateien abgeschlossen sind.

### Designer zuerst

| FE-Paket | Designer vorher? | Was der designer liefert (`docs/design/designsystem.md` §8.12 ff., Paket in `umsetzung.md`) |
|---|---|---|
| FE-11 Login, Startseite, Navigation | nein | bestehende Muster §6.1, §8.1 genügen |
| **FE-12 Öffentliche QR-Seite** | **ja** | Seitenmuster `/g/[token]` Handy zuerst; Darstellung „Nicht verwenden“ (Banner, Größe, Position vor allem anderen); Kurzliste Prüfarten mit Frist/Quelle/Stufe; Aktionsleiste (angemeldet/abgemeldet); Leerzustand „Aufkleber nicht gültig“ |
| **FE-13 Meine Geräte, Suche, Mangel melden** | **ja** | Kartenmuster „Mein Gerät“ (Handy) und Tabellen-/Listenmuster ab `lg` (Büro-PC); Abschnitte „Mir zugeordnet“/„Von mir übernommen“; Suchseite; Formular „Mangel melden“ (Schwere als Radio-Kacheln wie §8.8) |
| **FE-14 Geräteakte: Nutzung, Zuordnung, Aufkleber** | **ja (klein)** | Platz und Aufbau des Abschnitts „Nutzung“ in §8.5 (rechte Spalte), Disclosures „Zuordnung“, „Übernahme beenden“, „Aufkleber erneuern“ (Disclosure mit Pflicht-Checkbox statt Dialog, §10 E-5), ADM-Liste „Übernahmen der letzten 90 Tage“ |
| **FE-15 Etiketten drucken** | **ja** | Etikett 70 × 37 mm: Lage von QR (min. 20 mm Kantenlänge), Prüfplakette, Texten; Druckregeln (`@page`, Ränder, Schwarzweiß-Tauglichkeit der Plakette); Bildschirmansicht der Druckseite mit Filter |
| FE-16 Mitarbeiter einladen (VER) | nein | Muster §8.10 (Tabelle, Formular) genügen |

### Reihenfolge

```
BE-15 ──┬── BE-16 ── BE-17 ── BE-18 ──┬── BE-20 ──┐
        └── BE-19 ────────────────────┘           │
BE-15 ── FE-11 ── FE-16                           ├── QA-3
designer D-I3M ──┬── FE-12 ── FE-13               │
                 ├── FE-14, FE-15 (nach FE-12) ───┘
                 └── FE-15a (nur nach OK Max §9.7) ── Umstellung FE-15 auf Druckvariante
```

- Nach BE-15 kompiliert alles gegen Stubs (`npm run typecheck` grün, auch FE: nur additive Typänderungen; `DEMO_ROLLEN` wächst um `mitarbeiter`, `ROLLE_LABEL` enthält es schon).
- FE-12 bis FE-16 laufen mit Demo-Daten ab BE-18, mit Supabase ab BE-20.
- FE-13 importiert `NutzungsHinweis` und `PruefartKurzliste` aus FE-12, deshalb FE-12 zuerst. FE-14 und FE-15 haben keine Dateiabhängigkeit zu FE-12/FE-13 und laufen danach nur, weil frontend-dev nacheinander arbeitet.
- BE-19 (Migration) kann parallel zu BE-16 bis BE-18 laufen (eigene Dateien unter `supabase/**` und `tests/migration.test.ts`).

Status: alle Pakete dieser Tabelle **erledigt**, außer FE-15a (**wartet auf Max**, §9.7).

| Paket | Besitzer | Inhalt | Hängt ab von |
|---|---|---|---|
| BE-15 | backend-dev | Vertrag I3M: `types.ts`, `schemas.ts`, `rechte.ts`, `nutzung.ts` (fertig, klein), Typ-Erweiterung `status.ts`, Repository-Interface, Stubs Demo/Supabase-Repository, Stubs `data.ts`/`actions.ts`, `Geraet.zugeordnetAn` in Demo-Daten und Mapping, `qrcode` installieren; Tests Rechte + Nutzung | – |
| BE-16 | backend-dev | Demo-Daten I3M (MA, Zuordnung, Übernahmen, Tokens), Demo-Repository I3M, `token.ts`, `qr.ts` + Tests | BE-15 |
| BE-17 | backend-dev | Dienste I3M (`dienste-mitarbeiter.ts`, `dienste-etiketten.ts`, Ergänzungen `dienste.ts`, `dienste-verwaltung.ts`, `dienste-maengel.ts`) + Tests | BE-16 |
| BE-18 | backend-dev | `data.ts`, `actions.ts`, `auth.ts` (Login mit `next`), Demo-Sitzung MA, Kopfzeilen `/g/*` in `src/middleware.ts` | BE-17 |
| BE-19 | backend-dev | Migration I3M: Tabellen, RLS, Trigger, RPCs, `pg_cron`, pgTAP, statischer Migrationstest | BE-15 |
| BE-20 | backend-dev | Supabase-Repository I3M (neue Methoden, RPC-Aufrufe, Mapping) + Tests | BE-18, BE-19 |
| D-I3M | designer | Muster für FE-12 bis FE-15 (Tabelle oben) | – |
| FE-11 | frontend-dev | Demo-Rollenwahl mit MA, Login mit `next` und Hinweis gemeinsamer PC, Startseite MA, Navigation MA/VER | BE-15 |
| FE-12 | frontend-dev | Öffentliche QR-Seite `/g/[token]` | BE-15, D-I3M |
| FE-13 | frontend-dev | `/meine-geraete`, `/meine-geraete/suchen`, `/mangel-melden/[geraetId]` | FE-12 |
| FE-14 | frontend-dev | Geräteakte: Abschnitt Nutzung (Zuordnung, Halter, Übernahme beenden, ADM-Verlauf, Etikett-Link, Aufkleber erneuern) | FE-12, D-I3M |
| FE-15 | frontend-dev | `/etiketten` Druckseite mit QR und Prüfplakette | FE-12, D-I3M |
| FE-15a | frontend-dev | Prüfplakette Variante Druck (einfarbig) in `Pruefplakette.tsx`; danach `/etiketten` auf `'druck'` umstellen | FE-15, **Freigabe Max §9.7** |
| FE-16 | frontend-dev | `/mitarbeiter` (VER lädt MA ein), Hinweis E-Mail im ADM-Formular | FE-11 |
| QA-3 | test-runner | typecheck, lint, test, build (ohne Env, Dummy-Env); Demo-Durchlauf I3M; Prüfung 360 px und 1280 px | alle |

---

### BE-15 Vertrag I3M

Dateien: `package.json` + Lockfile (`qrcode`, `@types/qrcode`), `src/domain/types.ts`, `src/domain/schemas.ts`, `src/domain/rechte.ts` (wörtlich §7.1–7.3), `src/domain/nutzung.ts` (§7.4, vollständig), `src/domain/status.ts` (nur Parametertyp §7.4), `src/server/repo/types.ts` (§7.7), `src/server/repo/demo/repository.ts` (neue Methoden `throw new Error('nicht implementiert (BE-16)')`), `src/server/repo/supabase/repository.ts` (neue Methoden `throw new Error('nicht implementiert (BE-20)')`), `src/server/repo/supabase/mapping.ts` (Spalte `zugeordnet_an`), `src/server/repo/demo/daten.ts` (nur `zugeordnetAn: null` an allen Geräten), `src/server/data.ts`, `src/server/actions.ts` (neue Signaturen §7.5/§7.6, Rümpfe `throw new Error('nicht implementiert (BE-18)')`), `tests/rechte.test.ts`, `tests/nutzung.test.ts`.

Abnahme:
- `npm run typecheck` grün im ganzen Projekt (inkl. FE); bestehende Tests grün.
- `tests/rechte.test.ts`: vollständige Matrix aus `requirements.md` §6 (jede Aktion × jede Rolle, inkl. neuer Aktionen); `darfEinladen` (ADM alle `EINLADBARE_ROLLEN`, VER nur `mitarbeiter`, sonst false); `istMeinGeraet` (zugeordnet → true; offene eigene Übernahme → true; fremde → false); `imGeltungsbereich` für MA weiter `false`.
- `tests/nutzung.test.ts`: `nutzungAus` für alle 6 Status × 3 Betriebsstatus; `uebernahmeHinweis` Reihenfolge `nicht_wechselnd` > `ausser_betrieb` > `nicht_verwenden`, `unklar` → `null`; `istTokenFormat` (22 Zeichen ok, 21/23 Zeichen, `+`, `/`, `=` → false); `imUebernahmeVerlauf` (offen → false; bis vor 89 Tagen → true; vor 91 Tagen → false; `benutzerId` null → false).

### BE-16 Demo-Daten, Demo-Repository, Token, QR

Dateien: `src/server/repo/demo/daten.ts`, `src/server/repo/demo/repository.ts`, `src/server/token.ts`, `src/server/qr.ts`, `tests/demo-i3m.test.ts`, `tests/qr.test.ts`.

Demo-Daten (Ergänzung zu BE-5/BE-10; Statusverteilung und Geräteanzahl bleiben unverändert):

| Was | Inhalt |
|---|---|
| Benutzer | Jonas Richter (fiktiv, MA, Demo-Rolle „Mitarbeiter“), Aylin Demir (fiktiv, MA, kein Demo-Login); beide aktive Mitgliedschaft Rolle `mitarbeiter` in „Elbtal Fördertechnik GmbH“, fiktive E-Mail wie die übrigen Demo-Benutzer |
| Zuordnung | P-008 Auffanggurt-Set 1 → Jonas |
| Offene Übernahmen | L-002 Elektro-Hubwagen → Jonas seit −3 Tagen; L-008 Stehleiter → Jonas seit −40 Tagen; P-003 Akku-Bohrschrauber → Aylin seit −1 Tag |
| Abgeschlossene Übernahmen | L-006 Anschlagkette: Aylin von −20 bis −18 Tage, `rueckgabe`; P-004 Winkelschleifer: von −130 bis −120 Tage, `rueckgabe`, Person bereits entfernt (`benutzerId`/`benutzerName`/`beendetVon` null) |
| Tokens | je Gerät ein aktiver Token, 22 Zeichen: `demo` + Inventarnummer ohne Bindestrich, mit `x` aufgefüllt (z. B. L-001 → `demoL001xxxxxxxxxxxxxx`); Geräte der Organisation „Muster Metallbau GmbH“: `demoM001xxxxxxxxxxxxxx`, `demoM002xxxxxxxxxxxxxx`; zusätzlich für L-001 ein deaktivierter Token `demoL001altxxxxxxxxxxx`. Nur Demo; echte Tokens kommen aus `neuerToken()` |

- Demo-Repository implementiert alle I3M-Methoden aus §7.7. `listeOffeneUebernahmen` liefert nur offene Zeilen, `listeUebernahmeVerlauf` abgeschlossene Zeilen eines Geräts mit Person, Ende ≤ 90 Tage, ohne `beendetVon`; die Rollenprüfung nach F-27 machen in der Demo die Dienste (Supabase zusätzlich RLS bzw. RPC). `holeTokenRohdaten(token, fuer)` liefert `eigeneOrganisation` nur, wenn `fuer.organisationId` die Geräte-Organisation ist und dort eine aktive Mitgliedschaft besteht. `listeKurzRohdaten` filtert `suche` case-insensitiv über Bezeichnung, Inventarnummer, Seriennummer, Hersteller, höchstens 50 Treffer, sortiert nach Bezeichnung. `holeTokenRohdaten` nur für aktive Tokens.
- `token.ts`: `neuerToken()` = `randomBytes(16).toString('base64url')`; `tokenUrl(token)` = `${NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}/g/${token}` ohne doppelten Schrägstrich; `kurzUrl(url)` ohne Schema.
- `qr.ts`: `qrMatrix(text)` über `QRCode.create(text, { errorCorrectionLevel: 'M' })` → `{ groesse, module }`.

Abnahme: `neuerToken()` erfüllt `istTokenFormat` und liefert in 1.000 Aufrufen keine Dublette; `qrMatrix('https://example.org/g/' + 'a'.repeat(22)).groesse` ≥ 25 und `module.length === groesse²`; Demo: Jonas hat 1 Zuordnung und 2 offene Übernahmen; je Gerät genau ein aktiver Token; bestehende Tests (Statusverteilung, 20 Geräte) grün.

### BE-17 Dienste I3M

Dateien: `src/server/dienste-mitarbeiter.ts` (neu), `src/server/dienste-etiketten.ts` (neu), `src/server/dienste.ts` (`holeGeraetDetail` → `nutzung`, `geraetAnlegen` → Token, `sitzungFuerDemoRolle` → MA), `src/server/dienste-verwaltung.ts` (`mitarbeiterEinladen`, Austritt bei Deaktivierung/Rollenwechsel → `loeseNutzungen`), `src/server/dienste-maengel.ts` (`mangelMelden`; `mangelErfassen` und `holeMangelFormular` lehnen Rolle `mitarbeiter` ab), `src/server/dienste-basis.ts` (Kurzansicht aus Rohdaten), `tests/dienste-i3m.test.ts`.

Regeln:
- Kurzansichten und öffentliche Ansicht berechnen den Gesamtstatus aus **allen** Prüfarten und **allen** offenen Mängeln des Geräts (F-21), mit `berechneStatusImKontext`, `anlassErledigtDurch`, `gesamtStatus`, `nutzungAus`. Prüfarten in der Ansicht nach Status-Schwere (`FRIST_STATUS`), dann Bezeichnung.
- `OeffentlichePruefart.letzterNachweis` = neuester Nachweis (Prüfdatum, dann Erfassung) mit Prüfername; `frist` nur bei freigegebener Frist.
- `geraetUebernehmen`: Rolle MA; Gerät der Organisation; F-23 über `uebernahmeHinweis`; offene fremde Übernahme → `vorherige` mit `bis = jetzt`, `endeArt = 'uebergabe'`, `beendetVon = sitzung.benutzer.id`; eigene offene → Fehler „Sie haben dieses Gerät bereits übernommen.“; `benutzerName = sitzung.benutzer.name`.
- `geraetZurueckgeben`: nur eigene offene Übernahme → `rueckgabe`. `uebernahmeBeenden`: `geraet.zuordnen` + Geltungsbereich → `beendet_verwaltung`.
- `geraetZuordnen`: F-22; Ereignis `zuordnung_geaendert` mit `{ zugeordnet }`.
- `etikettErneuern`: alter Token `aktiv = false`, `deaktiviertAm = jetzt`; neuer aus `neuerToken()`; Ereignis `etikett_erneuert`.
- `holeEtiketten`: `etikett.verwalten`; Filter nach §7.1 `EtikettenFilter` (ohne `kategorie` = alle Kategorien; den Default `wechselnd` setzt die Seite); nur Geräte im Geltungsbereich; Sortierung Bereich, Inventarnummer, Bezeichnung; Rückgabe `EtikettenErgebnis` mit höchstens `ETIKETTEN_MAX` Etiketten, `gesamt` vor der Kappung und `gekappt`.
- `holeGeraetDetail().nutzung`: PRF → `null`; `uebernahme` aus `listeOffeneUebernahmen`; `verlauf` nur bei `uebernahmen.lesen` über `listeUebernahmeVerlauf` (ein Gerät, ≤ 90 Tage, ohne `beendetVon`); `etikett` nur bei `etikett.verwalten` + Geltungsbereich.
- `mitarbeiterEinladen`: wie `mitgliedEinladen` mit fester Rolle `mitarbeiter`, ohne Bereiche; ADM und VER.

Abnahme (Tests gegen Dienste mit Demo-Repository, je Fall ein Test):
- `listeMeineGeraete` Jonas → 3 Geräte, L-008 zuerst mit `nutzung = 'nicht_verwenden'`; Aylin → 1 (P-003).
- `geraetUebernehmen`: L-001 → Fehler (nicht verwenden); L-003 → Fehler (nicht wechselnd); P-003 durch Jonas → ok, Aylins Übernahme `uebergabe`, Aylin hat 0 Geräte; L-002 durch Jonas erneut → Fehler; als VER → Fehler.
- `geraetZurueckgeben` P-003 durch Aylin nach Übergabe → Fehler; L-002 durch Jonas → ok.
- `uebernahmeBeenden` VER Lager L-002 → ok `beendet_verwaltung`; VER Lager P-003 → Fehler.
- `geraetZuordnen` ADM P-008 → Aylin: ok, Ereignisdaten exakt `{ zugeordnet: true }`; L-001 → Fehler; Ziel VER-Benutzer → Fehler; VER Lager P-008 → Fehler.
- `mangelMelden` Jonas, V-001, gefährlich → Kurzansicht V-001 `vor_nutzung_pruefen`/`nicht_verwenden`; Mangel `termin = heute`, `geraetPruefartId = null`, `verantwortlichId = null`; `mangelErfassen` als MA → Fehler.
- `holeTokenSeite('demoL001xxxxxxxxxxxxxx')` ohne Sitzung → `nutzung = 'nicht_verwenden'`, `kurz = null`, `akteUrl = null`; `JSON.stringify(ergebnis)` enthält keinen der Namen Katrin Vogel, Dr. Jens Hartmann, Marco Lindner, Sabine Krüger, Jonas Richter, Aylin Demir (Prüfername Tobias Berger erlaubt); deaktivierter Token, unbekannter Token und `'abc'` → `null` (letzterer ohne Repository-Aufruf).
- `holeTokenSeite` als Jonas für L-002 → `kurz.uebernahme = 'von_mir'`; als VER Lager für L-003 → `akteUrl = '/geraete/{id}'`, für P-001 → `null`.
- `holeGeraetDetail(L-006)` als ADM → `nutzung.verlauf` 1 Eintrag (−20); als VER und SIF → `[]`; `holeGeraetDetail(L-002)` als VER → `uebernahme.benutzerName = 'Jonas Richter'`; als PRF (zugewiesen) → `nutzung = null`.
- `holeEtiketten({ bereichId: Lager, kategorie: 'wechselnd' })` als VER Lager → 4 Etiketten (L-001, L-002, L-006, L-008), `url` endet auf den aktiven Token; `{ geraetIds: [P-001] }` → `[]`.
- `etikettErneuern(L-002)` → alter Token liefert `null` in `holeTokenSeite`, neuer funktioniert; Ereignis `etikett_erneuert`.
- `mitarbeiterEinladen` als VER → Mitgliedschaft `mitarbeiter`, `bereichIds = []`; `mitgliedAendern` ADM deaktiviert Jonas → P-008 `zugeordnetAn = null`, L-002 und L-008 `austritt`.
- `sucheGeraete('leiter')` als Jonas → L-008 mit `uebernahme = 'von_mir'`; als Aylin → `von_anderen`; `sucheGeraete('a')` → `[]`.

### BE-18 Datenzugriff, Actions, Login mit Rücksprung

Dateien: `src/server/data.ts`, `src/server/actions.ts`, `src/server/auth.ts`, `src/server/sitzung.ts` (Demo-Rolle `mitarbeiter`), `src/middleware.ts` (Kopfzeilen für `/g/*`), `tests/actions-i3m.test.ts`.

- Alle Funktionen aus §7.5/§7.6 für den Demo-Modus.
- `holeTokenSeite` ruft **nicht** `erfordereSitzung` (kein Redirect), sondern `leseSitzung()`; bei falschem Format sofort `null`.
- `anmelden` und `setzeDemoRolle` lesen `next` und leiten über `sichererRuecksprung(next, standard)` weiter; Standard `setzeDemoRolle`: PRF `/pruefer`, MA `/meine-geraete`, sonst `/geraete`.
- `src/middleware.ts` (Kopfzeilen aus `src/server/kopfzeilen.ts`, `QR_KOPFZEILEN`): für Pfade `/g` und `/g/*` `Cache-Control: no-store`, `Referrer-Policy: same-origin`, `X-Robots-Tag: noindex, nofollow`; keine Weiterleitung auf `/login` für `/g/*` (Session-Refresh im Modus supabase bleibt).
  - **`same-origin` statt `no-referrer` (Review-Fix):** Bei `no-referrer` sendet Chrome beim Formular-POST ohne JavaScript `Origin: null`; Next.js lehnt die Server Action dann ab (500), und „Gerät übernehmen“/„Zurückgeben“ ohne JS (I3M-0 Punkt 7) scheitern. `same-origin` gibt den Referrer nur an die eigene Origin; fremde Seiten, externe Links und Ressourcen erhalten die Token-URL weiterhin nicht.
- `holeTokenSeite` übergibt `fuer = { benutzerId, organisationId }` der Sitzung (ohne Sitzung `null`) an `holeTokenRohdaten`; `kurz` und `akteUrl` nur, wenn `eigeneOrganisation` gesetzt ist. Die Geräte-ID geht nie an anonyme oder fremde Aufrufer.
- `revalidatePath` nach Übernahme/Rückgabe/Mangel: `/meine-geraete`, `/meine-geraete/suchen`, `/g/[token]` (Typ `page`), `/geraete/${id}`, `/geraete`.

Abnahme: `npm run build` ohne Env grün; `/g/[token]` ist dynamisch; `sichererRuecksprung` lehnt `//evil.example`, `https://…` und `javascript:` ab (Test); jede neue Action prüft Recht und liefert `feldfehler` mit Formularfeldnamen.

### BE-19 Migration I3M

Dateien: `supabase/migrations/20261128000000_inkrement3m.sql` (20261127… war durch `review_i2` belegt), Review-Fixes in `supabase/migrations/20261129000000_review_i3m.sql` (ersetzt Teile der I3M-Migration, diese bleibt unverändert), `supabase/tests/rls_inkrement3m.test.sql` und `supabase/tests/cron_pseudonymisierung.test.sql` (pgTAP), `tests/migration.test.ts` (erweitert). Frühere Migrationen unverändert.

**Stand nach Review-Fixes (verbindlich, ersetzt die betroffenen Punkte unten):**
- `app.geraet_status_json(p_geraet)` (security definer, kein `execute` für `anon`/`public`): Status-JSON **ohne interne IDs** – Gerät (Bezeichnung, Inventarnummer, Hersteller, Typ, Kategorie, Betriebsstatus), Prüfarten mit laufender Nummer `nr` (Reihenfolge Bezeichnung, ID), Frist (Monate, Quelle, Stufe, Fundstelle), letzte Prüfung + Herkunft; Nachweise nur der neueste je Prüfart (`pruefart_nr`, Datum, Ergebnis, Erfassungszeit, Prüfername); Anlässe nur offene (`pruefart_nr`, Datum, Erfassungszeit, Aufhebungszeit); offene Mängel nur Schwere.
- `public.geraet_oeffentlich(p_token text, p_organisation uuid default null) returns jsonb` (alte Signatur `(text)` per `drop function` ersetzt): Status-JSON + `organisation_name`; `geraet_id` und `gleiche_organisation` nur bei `auth.uid() is not null`, `p_organisation` = Geräte-Organisation und `app.ist_mitglied`. `grant execute` an `anon, authenticated`.
- `public.ma_kurzansichten`: Status-JSON + `geraet_id` auf oberster Ebene, `bereich_name`, `zugeordnet_mir`, `offene_uebernahme`.
- `uebernahme` SELECT-Policy: nur `bis is null` – MA eigene offene, admin/sifa offene der Organisation, VER offene im Bereich, Prüfer nichts.
- `public.uebernahmen_verlauf(p_geraet uuid)` (security definer, `grant execute … to authenticated`, `revoke … from public, anon`): nur admin, ein Gerät, `bis` in den letzten 90 Tagen, Person vorhanden, nicht pseudonymisiert; Spalten `id, organisation_id, geraet_id, benutzer_id, benutzer_name, von, bis, ende_art` (ohne `beendet_von`), `order by bis desc`.
- `pg_cron`: Job `readyloop_uebernahmen_pseudonymisieren`, Zeitplan `15 1,2 * * *` UTC, ausgeführt nur in der Stunde 03 Europe/Berlin (= 03:15 Ortszeit, sommer- und winterzeitfest). Fehlt `pg_cron` im Supabase-Kontext (Rolle `supabase_admin` vorhanden): `raise warning` „READYLOOP F-27: pg_cron fehlt …“ mit Anleitung; außerhalb von Supabase `notice`.

Inhalt:
- `geraet.zugeordnet_an uuid references auth.users`, Check `zugeordnet_an is null or kategorie = 'personenbezogen'`; Spalten-Grant UPDATE `zugeordnet_an`; BEFORE-UPDATE-Trigger: nur admin oder VER (Bereich), Ziel aktives Mitglied Rolle `mitarbeiter` derselben Organisation; AFTER-Trigger Ereignis `zuordnung_geaendert` mit `{ zugeordnet }` ohne Person.
- `geraet_token`: Spalten nach `requirements.md` §5, `token text not null unique check (token ~ '^[A-Za-z0-9_-]{22}$')`, partieller Unique-Index `(geraet_id) where aktiv`. Token-Erzeugung `app.neuer_token()` = 16 Byte `gen_random_bytes`, base64url ohne `=`. AFTER-INSERT-Trigger auf `geraet` legt Token an (security definer). Bestand: `insert … select` für alle Geräte ohne aktiven Token. RLS: SELECT/INSERT/UPDATE admin, VER (Bereich); UPDATE nur `aktiv true → false` (Trigger setzt `deaktiviert_am`).
- `uebernahme`: Spalten nach §5, `ende_art` Check mit `UEBERNAHME_ENDE_ARTEN`, Check `(bis is null) = (ende_art is null)`, partieller Unique-Index `(geraet_id) where bis is null`. RLS: SELECT nach `requirements.md` §6 „RLS I3M“ (nur offene Zeilen); keine INSERT/UPDATE/DELETE-Policies. Abgeschlossene nur über `uebernahmen_verlauf`.
- RPCs `security definer`, `search_path` gesetzt, `revoke execute … from public, anon`, `grant execute … to authenticated` (Ausnahme `geraet_oeffentlich`: zusätzlich `anon`):
  - `public.geraet_oeffentlich(p_token text, p_organisation uuid default null) returns jsonb` – `null` bei falschem Format, unbekanntem oder inaktivem Token; liefert nur die Felder von `TokenRohdaten` (§7.7) ohne interne IDs (Details oben „Stand nach Review-Fixes“), `uebernommen` nicht.
  - `public.ma_kurzansichten(p_org uuid, p_art text, p_suche text, p_ids uuid[]) returns jsonb` – Aufrufer aktives MA-Mitglied von `p_org`, sonst `42501`; `p_art` `meine` | `suche` (≥ 2 Zeichen, max. 50) | `ids`; Felder wie `KurzRohdaten`; `offeneUebernahme.vonMir`, `seit` nur bei eigener.
  - `public.uebernahme_starten(p_geraet uuid)` – Aufrufer aktives MA-Mitglied der Organisation des Geräts; `kategorie = 'wechselnd'`, `betriebsstatus = 'in_betrieb'`; keine eigene offene; fremde offene → `uebergabe`; Name aus `mitgliedschaft.anzeigename`. Umgesetzt prüft die DB zusätzlich „nicht verwenden“ (überfällig, offener Anlass, gefährlicher Mangel → Fehler `23514`), damit ein direkter RPC-Aufruf mit MA-JWT die Regel nicht umgeht; der Dienst prüft dieselbe Regel vorher für die Fehlermeldung.
  - `public.uebernahme_beenden(p_geraet uuid)` – eigene offene → `rueckgabe`; sonst admin oder VER (Bereich) → `beendet_verwaltung`; sonst `42501`.
- RPC `public.etikett_erneuern(p_geraet uuid) returns text` `security invoker`: alten Token deaktivieren, neuen anlegen, eine Transaktion; Trigger-Ereignis `etikett_erneuert`.
- `mangel`: INSERT-Policy zusätzlich für MA (Bedingungen `requirements.md` §6 „RLS I3M“); BEFORE-INSERT-Trigger prüft `termin = current_date + Tage nach Schwere` (Zeitzone Europe/Berlin) für MA.
- `mitgliedschaft`: INSERT-Policy für VER nur `rolle = 'mitarbeiter'`; `mitglied_speichern` lässt VER nur dieses zu. AFTER-UPDATE-Trigger: `aktiv` wird false oder `rolle` wechselt weg von `mitarbeiter` → `geraet.zugeordnet_an = null` für diese Person und offene Übernahmen `bis = now()`, `ende_art = 'austritt'`.
- `app.uebernahmen_pseudonymisieren()` (security definer): `benutzer_id`, `benutzer_name`, `beendet_von` → null, `pseudonymisiert_am = now()` für `bis < now() - interval '90 days'`. Zeitplan per `pg_cron` täglich 03:15 Europe/Berlin, nur wenn die Erweiterung verfügbar ist (`do $$ … pg_available_extensions …$$`).
- `ereignis.typ`-Check um `zuordnung_geaendert`, `etikett_erneuert` erweitern.

Abnahme:
- `tests/migration.test.ts`: `geraet_token` und `uebernahme` mit `enable row level security`; weiterhin einzige `for delete`-Policy auf `bereich_verantwortung`; keine INSERT/UPDATE-Policy auf `uebernahme`; `grant execute` an `anon` kommt genau einmal vor (für `geraet_oeffentlich`); jede neue Funktion hat `revoke execute … from public, anon` außer `geraet_oeffentlich`; alle Werte aus `UEBERNAHME_ENDE_ARTEN` und den neuen `EREIGNIS_TYPEN` stehen in Checks; Token-Check-Muster entspricht `TOKEN_MUSTER`.
- `grant execute` an `anon` genau einmal (für `geraet_oeffentlich(text, uuid)`); `uebernahmen_verlauf` und `app.geraet_status_json` mit `revoke execute … from public, anon`.
- Abgedeckt teils durch pgTAP `rls_inkrement3m.test.sql` (19 Fälle, Ausführung = Gate G-5), vollständig durch das SQL-Szenario `tests/sql/rls-szenario-i3m.sql` (läuft in `tests/migration.test.ts` mit `RL_TEST_PG`): anon liest `geraet` nicht, `geraet_oeffentlich` liefert für aktiven Token JSON ohne Schlüssel `zugeordnet_an`, `benutzer_name`, `erfasst_von_name` und ohne `geraet_id`/UUIDs (anon und fremde Organisation), mit `geraet_id` nur für Mitglied mit passendem `p_organisation`; MA sieht keine Zeile in `geraet`, `mangel`, `nachweis`; MA sieht nur eigene offene Übernahmen; MA übernimmt ortsgebundenes Gerät → Fehler; zweite offene Übernahme desselben Geräts → Unique-Fehler; direkter SELECT liefert für niemanden abgeschlossene Übernahmen (auch ADM nicht); `uebernahmen_verlauf` liefert für ADM die Übernahme der letzten 90 Tage ohne `beendet_von`, für VER/SIF nichts; `cron_pseudonymisierung.test.sql`: `pg_cron` installiert, genau ein aktiver Job mit Zeitplan `15 1,2 * * *`; VER lädt `verantwortlicher` ein → Fehler; MA-Mangel mit `verantwortlich_id` → Fehler; Deaktivieren eines MA beendet seine Übernahmen.

### BE-20 Supabase-Repository I3M

Dateien: `src/server/repo/supabase/repository.ts`, `src/server/repo/supabase/mapping.ts`, `tests/supabase-mapping.test.ts` (erweitert).

- Neue Methoden aus §7.7 über RPCs bzw. Tabellenzugriffe; `legeGeraetAn` ignoriert `token` (Trigger), `loeseNutzungen` ist ein No-op (Trigger).
- `holeTokenRohdaten(token, fuer)` funktioniert ohne Sitzung (`holeRepository(null)`), Aufruf `rpc('geraet_oeffentlich', { p_token, p_organisation: fuer?.organisationId ?? null })`; `geraet_id` aus der Antwort → `eigeneOrganisation: { geraetId }`, sonst `null`.
- `listeOffeneUebernahmen(org, geraetId?)`: Tabelle `uebernahme` mit Filter `bis is null` (RLS liefert ohnehin nur offene). `listeUebernahmeVerlauf(geraetId)`: `rpc('uebernahmen_verlauf', { p_geraet })`, Mapping `zuUebernahmeVerlauf` mit `beendetVon: null`; Nicht-Admin → `[]`.
- `erfasseMangel` für MA ohne `.select()` nach dem Insert (MA hat keine SELECT-Policy auf `mangel`).
- Mapping `GeraetToken`, `Uebernahme`, `UebernahmeVerlaufEintrag`, `StatusRohdaten` (über `nr`/`pruefart_nr`), `KurzRohdaten`, `TokenRohdaten` hin und zurück.

Abnahme: Mapping-Tests je neuer Entität; typecheck/test grün; manuelle Prüfung gegen Supabase in QA-3 bzw. G-5.

### FE-11 Login, Startseite, Navigation (MA)

Dateien: `src/app/page.tsx`, `src/app/login/page.tsx`, `src/components/LoginForm.tsx`, `src/components/AppHeader.tsx`.

- Demo-Rollenwahl iteriert `DEMO_ROLLEN` (fünf Rollen). Login (beide Modi) übernimmt `searchParams.next` als verstecktes Feld `next`. Unter dem Formular Hinweis „An gemeinsam genutzten Computern nach der Arbeit abmelden.“
- `/`: MA → `/meine-geraete` (Rest wie FE-7).
- Navigation: MA „Meine Geräte“ (`/meine-geraete`), „Gerät suchen“ (`/meine-geraete/suchen`); „Etiketten“ bei `etikett.verwalten`; „Mitarbeiter“ bei `mitarbeiter.einladen` und nicht `mitglied.verwalten`.

Abnahme: Demo: Mitarbeiter wählen → `/meine-geraete`; `/login?next=/g/demoL002xxxxxxxxxxxxxx` → nach Rollenwahl Mitarbeiter auf der QR-Seite; `next=https://evil.example` → `/meine-geraete`; Navigation je Rolle wie oben; 360 px ohne horizontales Scrollen.

### FE-12 Öffentliche QR-Seite (Design zuerst)

Dateien: `src/app/g/[token]/page.tsx`, `src/app/g/[token]/not-found.tsx`, `src/components/{OeffentlicheGeraeteansicht,NutzungsHinweis,PruefartKurzliste,TokenAktionen}.tsx`.

- Daten: `holeTokenSeite(token)`; `null` → `notFound()` mit Text „Dieser Aufkleber ist nicht gültig.“ `generateMetadata`: `robots: { index: false, follow: false }`.
- Seite funktioniert ohne Sitzung; kein Header-Menü ohne Sitzung (nur Wortmarke), mit Sitzung normaler Header.
- `NutzungsHinweis` (Props `{ nutzung: Nutzung; gesamtStatus: FristStatus; grund: VorNutzungGrund | null; betriebsstatus: Betriebsstatus }`) steht vor allem anderen; Text aus `NUTZUNG_LABEL` plus Grund.
- `PruefartKurzliste` (Props `{ pruefarten: OeffentlichePruefart[] }`): je Prüfart Status, fällig am, Frist mit `StufeBadge` (mit Text), Quelle (`FRIST_QUELLE_LABEL`), Fundstelle; ohne Frist „Frist über GBU festlegen“; letzte Prüfung mit `DATUMSHERKUNFT_LABEL`; letzter Nachweis mit Ergebnis und Prüfername.
- `TokenAktionen` (Props `{ seite: TokenSeite }`): ohne Anmeldung Links „Anmelden und übernehmen“ (nur `kategorie === 'wechselnd'`) und „Anmelden und Mangel melden“ → `/login?next=/g/{token}`; mit `seite.kurz`: „Gerät übernehmen“ (`geraetUebernehmen`, nur wenn `uebernahme ∈ {frei, von_anderen}` und `uebernahmeHinweis === null`; bei `von_anderen` Hinweis „Wird von einer anderen Person genutzt“, bei `nutzung === 'unklar'` Hinweis vorher), „Zurückgeben“ (`geraetZurueckgeben`, bei `von_mir`), Link „Mangel melden“ → `/mangel-melden/{geraetId}?zurueck=/g/{token}`; sonst `UEBERNAHME_HINWEIS_LABEL`. Mit `akteUrl`: Link „Geräteakte öffnen“.

Abnahme: US-18 vollständig (Demo-Tokens aus BE-16); keine Personennamen außer Prüfername im HTML; 320 px und 1280 px ohne horizontales Scrollen; Übernehmen ohne JavaScript funktionsfähig (Formular-Action).

### FE-13 Meine Geräte, Suche, Mangel melden (Design zuerst)

Dateien: `src/app/meine-geraete/page.tsx`, `src/app/meine-geraete/suchen/page.tsx`, `src/app/mangel-melden/[geraetId]/page.tsx`, `src/components/{MeinGeraetKarte,GeraeteSucheForm,MangelMeldenForm}.tsx`. Importiert `NutzungsHinweis`, `PruefartKurzliste` (FE-12, unverändert).

- `/meine-geraete`: `erfordereSitzung('meine_geraete.lesen')`, `listeMeineGeraete()`; Abschnitte „Mir zugeordnet“, „Von mir übernommen“ (mit „seit“); je Gerät Plakette, `NutzungsHinweis`, nächste Fälligkeit, `PruefartKurzliste` (zugeklappt bei `verwendbar`), Aktionen „Zurückgeben“ (übernommen), „Mangel melden“; Leerzustand nach US-17.
- `/meine-geraete/suchen?q=`: `geraet.suchen`; Formular mit Label und Button „Suchen“; `sucheGeraete(q)`; Ergebnis je Gerät Plakette, Bezeichnung, Inventarnummer, Bereich, Nutzbarkeit, offene Mängel als Zahl, Aktion „Gerät übernehmen“/„Zurückgeben“/Hinweis wie FE-12, „Mangel melden“. Unter 2 Zeichen Hinweis statt Ergebnis.
- `/mangel-melden/[geraetId]?zurueck=`: `holeMangelMeldung(geraetId)`, `null` → `notFound()`; Formular Schwere (Radio-Kacheln mit `MANGEL_SCHWERE_LABEL`), Beschreibung; Hinweis „Bei Gefahr: Gerät nicht verwenden und den Verantwortlichen sofort ansprechen.“; Erfolg: Meldung aus `meldung` + Link zurück (`zurueck`, nur relativ, sonst `/meine-geraete`).

Abnahme: US-17, US-28 (Suche), US-30, US-33 im Demo-Modus; Touch-Ziele ≥ 48 px; ab `lg` Listen-/Tabellenmuster nach Design.

### FE-14 Geräteakte: Nutzung (Design zuerst, klein)

Dateien: `src/app/geraete/[id]/page.tsx` (nur Abschnitt einbinden), `src/components/{NutzungAbschnitt,ZuordnungForm,UebernahmeBeendenForm,EtikettErneuernForm,UebernahmeVerlauf}.tsx`.

- `NutzungAbschnitt` (Props `{ geraet: Geraet; nutzung: GeraetNutzung }`), nur wenn `detail.nutzung !== null`: personenbezogen → „Zugeordnet an …“ oder „Nicht zugeordnet“, `ZuordnungForm` (Auswahl aus `listeMitarbeiterOptionen()`, leer = lösen) bei `darfZuordnen`; wechselnd → „Übernommen von … seit …“ oder „Nicht übernommen“, `UebernahmeBeendenForm` bei `darfZuordnen` und offener Übernahme; `UebernahmeVerlauf` bei `verlauf.length > 0` mit Überschrift „Übernahmen der letzten 90 Tage“ und Satz „Ältere Einträge werden automatisch ohne Namen gespeichert.“; bei `etikett`: Link „Etikett drucken“ → `/etiketten?geraet={id}`, `EtikettErneuernForm` in einer Disclosure „Aufkleber erneuern“.
- **E-5 (Design-Entscheidung, ersetzt den früheren Bestätigungsdialog §6.16):** kein `<dialog>`. `EtikettErneuernForm` zeigt die Warnung „Der alte Aufkleber wird sofort ungültig.“ (Zusatz: neues Etikett drucken und überkleben), eine Pflicht-Checkbox `bestaetigung` („Ich habe verstanden, dass der alte Aufkleber ungültig wird.“) und den gefährlichen Button „Aufkleber erneuern“. Das Formular ist `noValidate`; die fehlende Bestätigung meldet der Server mit dem Schema-Text „Bitte bestätigen, dass der alte Aufkleber ungültig wird.“ am Feld. Grund: funktioniert ohne JavaScript (I3M-0 Punkt 7) und am Handy ohne modales Overlay.

Abnahme: US-29, US-31 (Erneuern: ohne Checkbox Feldfehler, mit Checkbox Meldung „Aufkleber erneuert. …“ und neue Kurz-URL), US-32 im Demo-Modus je Rolle (ADM, SIF, VER, PRF). Status: erledigt.

### FE-15 Etiketten drucken (Design zuerst)

Dateien: `src/app/etiketten/page.tsx`, `src/app/etiketten/druck.css`, `src/components/{Etikett,QrCode,EtikettenAuswahl}.tsx`. Prüfplakette über die bestehende Komponente `Pruefplakette` (nur importieren; braucht der designer eine Druckvariante, ist das ein eigenes Design-Paket für `Pruefplakette.tsx`).

- `erfordereSitzung('etikett.verwalten')`; `searchParams`: `geraet` (mehrfach, hat Vorrang), `bereich`, `kategorie`, `start` (1–24, erstes freies Feld). Kategorie: Parameter fehlt → `wechselnd`; Parameter leer oder `alle` → kein Kategoriefilter (alle Kategorien). `holeEtiketten(filter)` liefert `EtikettenErgebnis`; bei `gekappt` Warnhinweis „Es passen {gesamt} Geräte, gedruckt werden nur die ersten 120. Bitte nach Bereich oder Kategorie auswählen.“
- Plakette: bis FE-15a Ersatzweg (`PLAKETTE = 'statusfarbe'`, normale `Pruefplakette` in Statusfarbe mit `print-color-adjust: exact`); nach FE-15a auf `'druck'` umstellen.
- `EtikettenAuswahl`: Bereich (aus `listeBereiche()`), Kategorie, Button „Etiketten anzeigen“, Button „Drucken“ (`window.print()`), Anzahl.
- `QrCode` (Props `{ matrix: QrMatrix; groesseMm: number; label: string }`): SVG aus der Matrix, Ruhezone 4 Module, Farbe `currentColor`, `role="img"`, `aria-label`.
- `Etikett` (Props `{ etikett: Etikett }`): 70 × 37 mm nach Design, QR, Kurz-URL in Mono, Bezeichnung, Inventarnummer, Betrieb, Plakette, „Stand {Datum}“, „Aktueller Status: QR scannen“.
- `druck.css`: `@page { size: A4; margin: … }`, Raster 3 × 8, Bedienelemente `print:hidden`.

Abnahme: US-31; Druckvorschau Chrome und Firefox zeigt 24 Etiketten je Seite ohne Umbruch innerhalb eines Etiketts; gedruckter QR (Testausdruck) lässt sich mit einer Handy-Kamera-App öffnen; `/etiketten` ohne Parameter nur `wechselnd`, `?kategorie=alle` alle Kategorien; Kappungshinweis ab 121 Geräten. Status: erledigt (Ersatzweg Plakette).

### FE-15a Prüfplakette Variante Druck (freigegeben, eingeplant in §16.1)

Besitzer frontend-dev. **Freigegeben von Max am 01.12.2026** (Designsystem §9.7, einfarbige Plakette auf dem Etikett). Erledigbar; eingeplant in I4c (§16.1, US-67), parallel zu allen anderen Paketen. Dateiliste dort ergänzt um `src/components/Etikett.tsx` (Typ `EtikettPlakette` um `'druck'`). Hängt ab von FE-15. Gestaltung und Abnahme im Detail: `docs/design/umsetzung.md` Abschnitt „FE-15a“.

Dateien: `src/components/Pruefplakette.tsx` (+ Test, falls vorhanden); danach eine Zeile in `src/app/etiketten/page.tsx` (`PLAKETTE = 'druck'`). Kein anderes Paket ändert `Pruefplakette.tsx` gleichzeitig.

- Neue optionale Prop `druck?: boolean`: nur `black`/`white`, aktives Segment schwarz gefüllt, inaktive weiß, Segmentrahmen 1,5 viewBox-Einheiten, GBU weiter gestrichelt, Mitte wie bisher („!“ schwarz statt brick); kein `color-mix`.
- `width`/`height` bei `druck` = `100%` (Etikett setzt 13 mm; `groesse` wird ignoriert).
- `aria-label` ohne Statuswort, z. B. „Nächste Prüfung 03/2027“.

Abnahme: In einem 13-mm-Container als PDF gedruckt sind Ring, gefüllter Monat und Jahr bei 100 % klar erkennbar, keine Graustufenflächen; ohne `druck` ist die Plakette in allen bisherigen Varianten unverändert (bestehende Tests grün, Sichtprüfung `/geraete`); Etiketten zeigen danach die Druckvariante.

### FE-16 Mitarbeiter einladen (VER)

Dateien: `src/app/mitarbeiter/page.tsx`, `src/components/{MitarbeiterEinladenForm,MitarbeiterTabelle}.tsx`, `src/components/MitgliedForm.tsx` (nur Hinweis bei Rolle `mitarbeiter`).

- `/mitarbeiter`: `erfordereSitzung('mitarbeiter.einladen')`; `listeMitarbeiter()` als Tabelle (Name, E-Mail, aktiv) ohne Aktionen; Formular E-Mail, Name, Button „Mitarbeiter einladen“ (`mitarbeiterEinladen`); Hinweis „Bitte dienstliche E-Mail-Adresse verwenden. Ohne E-Mail ist keine Anmeldung möglich; der Prüfstatus bleibt über den QR-Code am Gerät sichtbar.“; Satz „Deaktivieren übernimmt der Admin.“ für VER.
- `MitgliedForm`: bei Rolle `mitarbeiter` derselbe E-Mail-Hinweis.

Abnahme: US-27 im Demo-Modus (VER und ADM).

### QA-3

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (a) ohne Env, (b) mit Dummy-Supabase-Env. Demo-Durchlauf: VER lädt Mitarbeiterin ein; VER druckt Etiketten Lager/wechselnd; QR-Seite L-001 ohne Login („Nicht verwenden“, kein Name außer Prüfer); „Anmelden und übernehmen“ für L-002 → Rollenwahl Mitarbeiter → zurück → übernehmen; MA übernimmt P-003 (Übergabe von Aylin); MA meldet gefährlichen Mangel an V-001 → „Nicht verwenden“ überall; MA gibt L-002 zurück; ADM ordnet P-008 Aylin zu; ADM sieht Übernahme-Verlauf L-006, VER nicht; VER erneuert Aufkleber L-002 → alter Link ungültig; ADM deaktiviert Jonas → Zuordnung und Übernahmen beendet. Jede MA-Seite bei 360 px und 1280 px, MA-Ablauf am Desktop nur mit Tastatur. Supabase-Durchlauf und `supabase test db` nur mit lokaler Supabase, sonst als offen melden (G-5).

---

## 7. TypeScript-Vertrag Inkrement I3M

Verbindlich für BE und FE. Ergänzt/ändert §3 und §5. „GEÄNDERT“ ersetzt die bisherige Definition vollständig; nicht aufgeführte Teile gelten unverändert.

### 7.1 `src/domain/types.ts`

```ts
// Vertrag Inkrement I3M – siehe docs/backlog.md §7.1 (ergänzt §3.1, §5.1)

// ---------- Rollen ----------

// GEÄNDERT: Mitarbeiter in der Demo-Rollenwahl (F-20)
export const DEMO_ROLLEN = ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'] as const;
export type DemoRolle = (typeof DEMO_ROLLEN)[number];

// GEÄNDERT: 'mitarbeiter' einladbar (F-20). Verantwortliche dürfen nur 'mitarbeiter' einladen (darfEinladen).
export const EINLADBARE_ROLLEN = ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'] as const;
export type EinladbareRolle = (typeof EINLADBARE_ROLLEN)[number];

// ---------- Ereignisse und Aktionen ----------

// GEÄNDERT: + zuordnung_geaendert, etikett_erneuert (F-28). Übernahmen erzeugen bewusst KEIN Ereignis (F-27).
export const EREIGNIS_TYPEN = [
  'geraet_angelegt',
  'frist_freigegeben',
  'nachweis_erfasst',
  'pruefer_zugewiesen',
  'gbu_dokument_gesetzt',
  'geraet_verschoben',
  'betriebsstatus_geaendert',
  'anlass_erfasst',
  'anlass_aufgehoben',
  'mangel_erfasst',
  'mangel_kenntnis',
  'mangel_behoben',
  'bereich_gespeichert',
  'mitglied_gespeichert',
  'zuordnung_geaendert',
  'etikett_erneuert',
] as const;
export type EreignisTyp = (typeof EREIGNIS_TYPEN)[number];

// GEÄNDERT
export const EREIGNIS_LABEL: Record<EreignisTyp, string> = {
  geraet_angelegt: 'Gerät angelegt',
  frist_freigegeben: 'Frist freigegeben',
  nachweis_erfasst: 'Nachweis erfasst',
  pruefer_zugewiesen: 'Prüfer zugewiesen',
  gbu_dokument_gesetzt: 'GBU-Verweis gesetzt',
  geraet_verschoben: 'Gerät verschoben',
  betriebsstatus_geaendert: 'Betriebsstatus geändert',
  anlass_erfasst: 'Anlass erfasst',
  anlass_aufgehoben: 'Anlass aufgehoben',
  mangel_erfasst: 'Mangel erfasst',
  mangel_kenntnis: 'Mangel zur Kenntnis genommen',
  mangel_behoben: 'Mangel behoben',
  bereich_gespeichert: 'Bereich gespeichert',
  mitglied_gespeichert: 'Mitglied gespeichert',
  zuordnung_geaendert: 'Zuordnung geändert',
  etikett_erneuert: 'Aufkleber erneuert',
};

// GEÄNDERT
export const AKTIONEN = [
  'geraet.lesen',
  'geraet.anlegen',
  'geraet.bearbeiten', // verschieben, Betriebsstatus
  'frist.freigeben', // inkl. GBU-Verweis
  'nachweis.lesen',
  'nachweis.erfassen',
  'pruefaufgaben.lesen',
  'pruefer.zuweisen',
  'anlass.erfassen', // inkl. aufheben
  'mangel.lesen',
  'mangel.erfassen', // MA: nur über mangelMelden (F-26)
  'mangel.bearbeiten', // Kenntnisnahme, Behebung
  'verlauf.lesen',
  'katalog.lesen',
  'katalog.freigeben',
  'bereich.verwalten',
  'mitglied.verwalten',
  'meine_geraete.lesen', // I3M
  'geraet.suchen', // I3M: Kurzansicht für MA
  'geraet.uebernehmen', // I3M: inkl. zurückgeben
  'geraet.zuordnen', // I3M: personenbezogen zuordnen/lösen, fremde Übernahme beenden
  'uebernahmen.lesen', // I3M: abgeschlossene Übernahmen, 90 Tage
  'etikett.verwalten', // I3M: drucken, erneuern
  'mitarbeiter.einladen', // I3M
] as const;
export type Aktion = (typeof AKTIONEN)[number];

// ---------- Geräte ----------

// GEÄNDERT: zugeordnetAn ergänzt
export interface Geraet {
  id: Id;
  organisationId: Id;
  bereichId: Id;
  bezeichnung: string;
  inventarnummer: string | null;
  geraetegruppe: string;
  kategorie: GeraeteKategorie;
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  baujahr: number | null;
  einsatzort: Einsatzort | null;
  betriebsstatus: Betriebsstatus;
  angelegtAm: IsoDateTime;
  zugeordnetAn: Id | null; // Benutzer-ID eines Mitarbeiters; nur kategorie 'personenbezogen' (F-22)
}

// ---------- Nutzbarkeit (F-21) ----------

export const NUTZUNG = ['nicht_verwenden', 'unklar', 'verwendbar'] as const;
export type Nutzung = (typeof NUTZUNG)[number];

export const NUTZUNG_LABEL: Record<Nutzung, string> = {
  nicht_verwenden: 'Nicht verwenden',
  unklar: 'Prüfstatus unklar – vor Nutzung Verantwortlichen fragen',
  verwendbar: 'Verwendbar',
};

// ---------- Übernahme (F-23, F-27) ----------

export const UEBERNAHME_ENDE_ARTEN = ['rueckgabe', 'uebergabe', 'beendet_verwaltung', 'austritt'] as const;
export type UebernahmeEndeArt = (typeof UEBERNAHME_ENDE_ARTEN)[number];

export const UEBERNAHME_ENDE_LABEL: Record<UebernahmeEndeArt, string> = {
  rueckgabe: 'Zurückgegeben',
  uebergabe: 'Von anderer Person übernommen',
  beendet_verwaltung: 'Durch Verantwortlichen beendet',
  austritt: 'Zugang beendet',
};

/** Gründe, warum „Gerät übernehmen“ nicht angeboten wird; Prüfreihenfolge wie im Array. */
export const UEBERNAHME_HINWEISE = ['nicht_wechselnd', 'ausser_betrieb', 'nicht_verwenden'] as const;
export type UebernahmeHinweis = (typeof UEBERNAHME_HINWEISE)[number];

export const UEBERNAHME_HINWEIS_LABEL: Record<UebernahmeHinweis, string> = {
  nicht_wechselnd: 'Nur Geräte mit wechselndem Einsatzort werden übernommen.',
  ausser_betrieb: 'Gerät ist außer Betrieb – nicht verwenden.',
  nicht_verwenden: 'Prüfung überfällig oder vor Nutzung zu prüfen – nicht verwenden. Bitte Verantwortlichen informieren.',
};

export const UEBERNAHME_ZUSTAENDE = ['frei', 'von_mir', 'von_anderen'] as const;
export type UebernahmeZustand = (typeof UEBERNAHME_ZUSTAENDE)[number];

/** F-27: abgeschlossene Übernahmen mit Person nur so lange (ADM), danach pseudonymisiert. */
export const UEBERNAHME_AUFBEWAHRUNG_TAGE = 90;

export interface Uebernahme {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  benutzerId: Id | null; // null nach Pseudonymisierung
  benutzerName: string | null; // null nach Pseudonymisierung
  von: IsoDateTime;
  bis: IsoDateTime | null; // null = offen
  endeArt: UebernahmeEndeArt | null; // null ⇔ bis === null
  beendetVon: Id | null; // Benutzer-ID der beendenden Person; null bei offen oder nach Pseudonymisierung
}

// ---------- Token und Etikett (F-24, F-25) ----------

export interface GeraetToken {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  token: string; // 22 Zeichen base64url (16 Zufallsbytes)
  aktiv: boolean;
  erstelltAm: IsoDateTime;
  deaktiviertAm: IsoDateTime | null;
}

/** QR-Code als Modulraster, zeilenweise, groesse × groesse Einträge, true = dunkel; ohne Ruhezone. */
export interface QrMatrix {
  groesse: number;
  module: boolean[];
}

export const ETIKETTEN_MAX = 120;

export interface EtikettenFilter {
  geraetIds?: Id[]; // hat Vorrang vor bereichId/kategorie
  bereichId?: Id;
  kategorie?: GeraeteKategorie; // fehlt = alle Kategorien; den Default 'wechselnd' (ohne URL-Parameter) setzt die Seite /etiketten
}

/** GEÄNDERT (Review I3M): Rückgabe von holeEtiketten, vorher Etikett[]. */
export interface EtikettenErgebnis {
  etiketten: Etikett[]; // höchstens ETIKETTEN_MAX, sortiert nach Bereich, Inventarnummer, Bezeichnung
  gesamt: number; // Anzahl aller passenden Geräte vor der Kappung
  gekappt: boolean; // gesamt > ETIKETTEN_MAX → UI-Hinweis „nur die ersten 120“
}

export interface Etikett {
  geraetId: Id;
  bezeichnung: string;
  inventarnummer: string | null;
  organisationName: string;
  url: string; // absolute Token-URL
  kurzUrl: string; // ohne Schema, z. B. 'app.readyloop.de/g/AbC…'
  qr: QrMatrix;
  status: FristStatus; // Gesamtstatus (F-9) zum Druckzeitpunkt, für die Plakette
  faelligAm: IsoDate | null; // nächste Fälligkeit zum Druckzeitpunkt
  stand: IsoDate; // Druckdatum
}

// ---------- Öffentliche Ansicht und Kurzansicht (F-21, F-24) ----------

export interface OeffentlicheFrist {
  monate: number;
  quelle: FristQuelle;
  stufe: Stufe;
  fundstelle: string;
}

export interface OeffentlichePruefart {
  bezeichnung: string;
  status: StatusErgebnis; // F-9
  frist: OeffentlicheFrist | null; // null = keine freigegebene Frist → „Frist über GBU festlegen“
  letztePruefung: IsoDate | null;
  letztePruefungHerkunft: Datumsherkunft;
  letzterNachweis: { pruefdatum: IsoDate; ergebnis: PruefErgebnis; prueferName: string } | null;
}

/** Gemeinsamer Kern der öffentlichen Ansicht und der Kurzansicht; enthält keine Personennamen außer Prüfernamen. */
export interface GeraetStatusKern {
  bezeichnung: string;
  inventarnummer: string | null;
  hersteller: string | null;
  typ: string | null;
  kategorie: GeraeteKategorie;
  betriebsstatus: Betriebsstatus;
  gesamtStatus: FristStatus; // über alle Prüfarten und alle offenen Mängel (F-21)
  gesamtStatusGrund: VorNutzungGrund | null;
  naechsteFaelligkeit: IsoDate | null;
  nutzung: Nutzung;
  pruefarten: OeffentlichePruefart[]; // nach Status-Schwere (FRIST_STATUS), dann Bezeichnung
}

export interface OeffentlicheGeraeteansicht extends GeraetStatusKern {
  organisationName: string;
  stand: IsoDateTime; // Zeitpunkt der Berechnung
}

export interface GeraetKurzansicht extends GeraetStatusKern {
  geraetId: Id;
  bereichName: string;
  offeneMaengel: number; // Anzahl offen + in_bearbeitung, ohne Details
  zugeordnetMir: boolean;
  uebernahme: UebernahmeZustand | null; // null = nicht kategorie 'wechselnd'
  /** null = Übernahme möglich. FE zeigt „Gerät übernehmen“ nur bei uebernahme ∈ {frei, von_anderen} und uebernahmeHinweis === null. */
  uebernahmeHinweis: UebernahmeHinweis | null;
}

export interface MeinGeraet extends GeraetKurzansicht {
  bezug: 'zugeordnet' | 'uebernommen';
  uebernommenSeit: IsoDateTime | null; // nur bei bezug 'uebernommen'
}

export interface TokenSeite {
  token: string;
  ansicht: OeffentlicheGeraeteansicht;
  angemeldet: boolean;
  andereOrganisation: boolean; // angemeldet, Gerät gehört nicht zur aktuellen Organisation → nur öffentliche Ansicht
  kurz: GeraetKurzansicht | null; // nur Rolle mitarbeiter derselben Organisation (Aktionen)
  akteUrl: string | null; // '/geraete/{id}' bei geraet.lesen + Geltungsbereich
}

// ---------- Geräteakte (F-22, F-27) ----------

export interface GeraetNutzung {
  zugeordnet: PersonOption | null; // nur kategorie 'personenbezogen'
  uebernahme: { benutzerName: string; seit: IsoDateTime } | null; // offene Übernahme
  verlauf: Uebernahme[]; // nur uebernahmen.lesen: abgeschlossen, Person vorhanden, ≤ 90 Tage nach Ende, neueste zuerst; sonst []
  darfZuordnen: boolean; // geraet.zuordnen + Geltungsbereich
  etikett: { token: string; url: string } | null; // nur etikett.verwalten + Geltungsbereich
}

// GEÄNDERT: nutzung ergänzt
export interface GeraetDetail {
  geraet: Geraet;
  bereich: Bereich;
  einsatzort: Einsatzort;
  gesamtStatus: FristStatus;
  gesamtStatusGrund: VorNutzungGrund | null;
  naechsteFaelligkeit: IsoDate | null;
  pruefarten: PruefartAnsicht[];
  nachweise: NachweisAnsicht[];
  maengel: MangelAnsicht[];
  anlaesse: AnlassAnsicht[];
  verlauf: Ereignis[];
  nutzung: GeraetNutzung | null; // null für Rolle pruefer (F-27)
}
```

### 7.2 `src/domain/schemas.ts` (Ergänzungen, Zod 4)

```ts
import { DEMO_ROLLEN, ETIKETTEN_MAX, GERAETE_KATEGORIEN, MANGEL_SCHWEREN } from './types';
// pflichtId, optId, optText, leerZuNull, email wie §3.2/§5.2

/** Relativer Rücksprung; Prüfung auf Sicherheit zusätzlich mit sichererRuecksprung. */
const ruecksprung = optText(300);

// GEÄNDERT: + next
export const demoRolleSchema = z.object({ rolle: z.enum(DEMO_ROLLEN), next: ruecksprung });
// GEÄNDERT: + next
export const anmeldenSchema = z.object({ email, passwort: z.string().min(1, 'Passwort fehlt'), next: ruecksprung });

// Mitarbeiter
export const geraetAktionSchema = z.object({ geraetId: pflichtId }); // uebernehmen, zurueckgeben, uebernahmeBeenden
export const mangelMeldenSchema = z.object({
  geraetId: pflichtId,
  schwere: z.enum(MANGEL_SCHWEREN),
  beschreibung: z.string().trim().min(5, 'Mindestens 5 Zeichen').max(1000),
});
export const geraeteSucheSchema = z.object({ q: z.string().trim().min(2, 'Mindestens 2 Zeichen').max(80) });

// Verwaltung
export const geraetZuordnenSchema = z.object({ geraetId: pflichtId, benutzerId: optId }); // null = Zuordnung lösen
export const etikettErneuernSchema = z.object({
  geraetId: pflichtId,
  bestaetigung: z.literal('on', { error: 'Bitte bestätigen, dass der alte Aufkleber ungültig wird.' }),
});
export const mitarbeiterEinladenSchema = z.object({ email, name: z.string().trim().min(2).max(120) });

// Etiketten (searchParams, nicht FormData)
export const etikettenFilterSchema = z.object({
  geraetIds: z.array(pflichtId).max(ETIKETTEN_MAX).default([]),
  bereichId: optId,
  kategorie: z.preprocess(leerZuNull, z.enum(GERAETE_KATEGORIEN).nullable()),
});
```

Formularfelder je neuer/geänderter Action:

| Action | Felder |
|---|---|
| `setzeDemoRolle` | `rolle`, `next` |
| `anmelden` | `email`, `passwort`, `next` |
| `geraetUebernehmen` | `geraetId` |
| `geraetZurueckgeben` | `geraetId` |
| `mangelMelden` | `geraetId`, `schwere`, `beschreibung` |
| `geraetZuordnen` | `geraetId`, `benutzerId` (leer = lösen) |
| `uebernahmeBeenden` | `geraetId` |
| `etikettErneuern` | `geraetId`, `bestaetigung` (Checkbox, Wert `on`) |
| `mitarbeiterEinladen` | `email`, `name` |

### 7.3 `src/domain/rechte.ts`

```ts
// GEÄNDERT
export const RECHTE: Record<Aktion, readonly Rolle[]> = {
  'geraet.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer'],
  'geraet.anlegen': ['admin', 'verantwortlicher'],
  'geraet.bearbeiten': ['admin', 'verantwortlicher'],
  'frist.freigeben': ['sifa', 'verantwortlicher'],
  'nachweis.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer'],
  'nachweis.erfassen': ['verantwortlicher', 'pruefer'],
  'pruefaufgaben.lesen': ['pruefer'],
  'pruefer.zuweisen': ['admin', 'verantwortlicher'],
  'anlass.erfassen': ['sifa', 'verantwortlicher'],
  'mangel.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer'],
  'mangel.erfassen': ['sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'],
  'mangel.bearbeiten': ['admin', 'sifa', 'verantwortlicher'],
  'verlauf.lesen': ['admin', 'sifa', 'verantwortlicher'],
  'katalog.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'],
  'katalog.freigeben': [],
  'bereich.verwalten': ['admin'],
  'mitglied.verwalten': ['admin'],
  'meine_geraete.lesen': ['mitarbeiter'],
  'geraet.suchen': ['mitarbeiter'],
  'geraet.uebernehmen': ['mitarbeiter'],
  'geraet.zuordnen': ['admin', 'verantwortlicher'],
  'uebernahmen.lesen': ['admin'],
  'etikett.verwalten': ['admin', 'verantwortlicher'],
  'mitarbeiter.einladen': ['admin', 'verantwortlicher'],
};

export function can(rolle: Rolle, aktion: Aktion): boolean; // unverändert
/** Unverändert; für mitarbeiter weiter false (keine Geräteakte). */
export function imGeltungsbereich(/* unverändert */): boolean;
export function darfVerschieben(/* unverändert */): boolean;

/** F-20: admin darf jede EINLADBARE_ROLLE einladen; verantwortlicher nur 'mitarbeiter'; sonst false. */
export function darfEinladen(rolle: Rolle, zielRolle: Rolle): boolean;

/** F-22/F-23: Gerät gehört zu „Meine Geräte“ (zugeordnet oder offene eigene Übernahme). */
export function istMeinGeraet(
  benutzerId: Id,
  geraet: Pick<Geraet, 'zugeordnetAn'>,
  offeneUebernahme: Pick<Uebernahme, 'benutzerId'> | null,
): boolean;
```

### 7.4 Domänenfunktionen I3M

```ts
// src/domain/nutzung.ts (neu)
/** F-21. Reihenfolge: Betriebsstatus ≠ in_betrieb → nicht_verwenden; ueberfaellig/vor_nutzung_pruefen → nicht_verwenden;
 *  unbekannt/gbu → unklar; bald_faellig/ok → verwendbar. */
export function nutzungAus(gesamtStatus: FristStatus, betriebsstatus: Betriebsstatus): Nutzung;

/** F-23. null = Übernahme möglich. Reihenfolge wie UEBERNAHME_HINWEISE. 'unklar' blockiert nicht. */
export function uebernahmeHinweis(
  geraet: Pick<Geraet, 'kategorie' | 'betriebsstatus'>,
  nutzung: Nutzung,
): UebernahmeHinweis | null;

export const TOKEN_MUSTER = /^[A-Za-z0-9_-]{22}$/;
export function istTokenFormat(wert: string): boolean;

/** F-27: abgeschlossen, Person vorhanden und bis ≥ jetzt − tage. */
export function imUebernahmeVerlauf(
  u: Pick<Uebernahme, 'bis' | 'benutzerId'>,
  jetzt: Date,
  tage?: number, // Default UEBERNAHME_AUFBEWAHRUNG_TAGE
): boolean;

// src/domain/status.ts – GEÄNDERT nur der Parametertyp (strukturell kompatibel zu Pick<GeraetPruefart, 'frist' | 'letztePruefung'>)
export function berechneStatus(
  pruefart: { frist: Pick<FestgelegteFrist, 'monate'> | null; letztePruefung: IsoDate | null },
  heute: IsoDate,
  vorlaufTage?: number,
): StatusErgebnis;
export function berechneStatusImKontext(
  pruefart: { frist: Pick<FestgelegteFrist, 'monate'> | null; letztePruefung: IsoDate | null },
  heute: IsoDate,
  kontext: StatusKontext,
  vorlaufTage?: number,
): StatusErgebnis;
```

### 7.5 `src/server/data.ts` (Ergänzungen und Änderungen)

```ts
import type {
  EtikettenErgebnis, EtikettenFilter, GeraetKurzansicht, Id, MeinGeraet, MitgliedAnsicht, PersonOption, TokenSeite,
} from '@/domain/types';

/** F-24. Ohne Sitzung aufrufbar, nie Redirect. null bei falschem Format (ohne Datenzugriff), unbekanntem oder
 *  deaktiviertem Token. kurz nur für Rolle mitarbeiter derselben Organisation; akteUrl bei geraet.lesen + Geltungsbereich. */
export async function holeTokenSeite(token: string): Promise<TokenSeite | null>;

/** meine_geraete.lesen (sonst notFound()). Sortierung: nutzung (nicht_verwenden, unklar, verwendbar),
 *  dann naechsteFaelligkeit aufsteigend (null zuerst), dann Bezeichnung. */
export async function listeMeineGeraete(): Promise<MeinGeraet[]>;

/** geraet.suchen (sonst notFound()). suche < 2 Zeichen → []. Höchstens 50 Treffer, nach Bezeichnung. */
export async function sucheGeraete(suche: string): Promise<GeraetKurzansicht[]>;

/** Kontext für /mangel-melden/[geraetId]: nur Rolle mitarbeiter, Gerät der eigenen Organisation; sonst null. */
export async function holeMangelMeldung(geraetId: Id): Promise<GeraetKurzansicht | null>;

/** geraet.zuordnen: aktive Mitglieder mit Rolle mitarbeiter, alphabetisch. Sonst []. */
export async function listeMitarbeiterOptionen(): Promise<PersonOption[]>;

/** mitarbeiter.einladen (sonst notFound()): Mitglieder mit Rolle mitarbeiter, aktive zuerst, dann alphabetisch. */
export async function listeMitarbeiter(): Promise<MitgliedAnsicht[]>;

/** GEÄNDERT (Review I3M). etikett.verwalten (sonst notFound()). F-25: nur Geräte im Geltungsbereich;
 *  ohne kategorie alle Kategorien (Default 'wechselnd' setzt die Seite, wenn der URL-Parameter fehlt).
 *  Sortierung Bereich, Inventarnummer, Bezeichnung. Höchstens ETIKETTEN_MAX; gesamt/gekappt zeigen die Kappung. */
export async function holeEtiketten(filter: EtikettenFilter): Promise<EtikettenErgebnis>;

// GEÄNDERT (Signatur gleich): holeGeraetDetail liefert nutzung (F-22, F-27).
```

### 7.6 `src/server/actions.ts` (Ergänzungen und Änderungen)

Alle Actions: `(prev: ActionState, formData: FormData) => Promise<ActionState>`, Sitzung + Recht + Geltungsbereich serverseitig, Validierung mit §7.2, `feldfehler` mit Formularfeldnamen.

```ts
'use server';
import type { ActionState } from '@/domain/types';

// --- Anmeldung (GEÄNDERT) ---

/** Zusätzlich next (F-20). Erfolg: redirect(sichererRuecksprung(next, standard)) mit standard
 *  pruefer → '/pruefer', mitarbeiter → '/meine-geraete', sonst '/geraete'. */
export async function setzeDemoRolle(prev: ActionState, formData: FormData): Promise<ActionState>;

/** Zusätzlich next (F-20). Erfolg: redirect(sichererRuecksprung(next, '/')). Fehlertext unverändert. */
export async function anmelden(prev: ActionState, formData: FormData): Promise<ActionState>;

// --- Mitarbeiter ---

/** geraet.uebernehmen; F-23. Erfolg: { status: 'ok', id: geraetId, meldung: 'Gerät übernommen.' |
 *  'Gerät übernommen. Die vorherige Übernahme wurde beendet.' }. */
export async function geraetUebernehmen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** geraet.uebernehmen; nur eigene offene Übernahme. Erfolg: { status: 'ok', id: geraetId, meldung: 'Gerät zurückgegeben.' }. */
export async function geraetZurueckgeben(prev: ActionState, formData: FormData): Promise<ActionState>;

/** mangel.erfassen + Rolle mitarbeiter; F-26. Erfolg: { status: 'ok', id: mangelId,
 *  meldung: 'Mangel gemeldet. Er steht beim Verantwortlichen in der Mängelliste.' }. */
export async function mangelMelden(prev: ActionState, formData: FormData): Promise<ActionState>;

// --- Verwaltung ---

/** geraet.zuordnen + Geltungsbereich; F-22. Erfolg: { status: 'ok', id: geraetId, meldung: 'Zuordnung gespeichert' | 'Zuordnung gelöst' }. */
export async function geraetZuordnen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** geraet.zuordnen + Geltungsbereich; F-23 (c). Erfolg: { status: 'ok', id: geraetId, meldung: 'Übernahme beendet' }. */
export async function uebernahmeBeenden(prev: ActionState, formData: FormData): Promise<ActionState>;

/** etikett.verwalten + Geltungsbereich; F-24. Erfolg: { status: 'ok', id: geraetId,
 *  meldung: 'Aufkleber erneuert. Der alte Aufkleber ist ungültig; bitte neues Etikett drucken.' }. */
export async function etikettErneuern(prev: ActionState, formData: FormData): Promise<ActionState>;

/** mitarbeiter.einladen; F-20 (Rolle fest 'mitarbeiter', keine Bereiche). Erfolg: revalidatePath('/mitarbeiter', '/admin/mitglieder'),
 *  { status: 'ok', id: mitgliedschaftId, meldung: 'Einladung an … versendet.' | '… hat bereits ein Konto; Zugang angelegt.' }.
 *  Doppelte Mitgliedschaft → feldfehler.email. */
export async function mitarbeiterEinladen(prev: ActionState, formData: FormData): Promise<ActionState>;

// GEÄNDERT (Signatur gleich): mangelErfassen lehnt Rolle mitarbeiter ab (KEIN_RECHT).
// GEÄNDERT (Signatur gleich): mitgliedAendern löst bei Deaktivierung/Rollenwechsel eines MA Zuordnungen und Übernahmen (F-20).
```

### 7.7 `src/server/repo/types.ts` und Server-Hilfen (intern, BE)

Stand nach Review-Fixes (Commits 989f2ef, 5e4e748); entspricht dem Code.

```ts
import type {
  Anlass, Ereignis, Geraet, GeraetPruefart, GeraetToken, Id, IsoDateTime, MangelSchwere, Nachweis, OeffentlicheFrist,
  QrMatrix, Uebernahme,
} from '@/domain/types';

export type KurzAuswahl =
  | { art: 'meine' }
  | { art: 'suche'; suche: string } // ≥ 2 Zeichen, höchstens 50 Treffer
  | { art: 'ids'; geraetIds: Id[] };

/** Höchstzahl Treffer der Suche (F-26/US-28). */
export const SUCHE_MAX = 50;

/**
 * GEÄNDERT (Review I3M, F-24): Öffentliche Statusdaten wie app.geraet_status_json – keine Personennamen außer
 * Prüfernamen und KEINE internen IDs. Prüfarten tragen eine laufende Nummer je Gerät (nr, ab 1);
 * Nachweise und Anlässe verweisen über pruefartNr darauf.
 */
export interface StatusRohdaten {
  geraet: Pick<Geraet, 'bezeichnung' | 'inventarnummer' | 'hersteller' | 'typ' | 'kategorie' | 'betriebsstatus'>;
  pruefarten: (Pick<GeraetPruefart, 'bezeichnung' | 'letztePruefung' | 'letztePruefungHerkunft'> & { nr: number; frist: OeffentlicheFrist | null })[];
  nachweise: (Pick<Nachweis, 'pruefdatum' | 'ergebnis' | 'erfasstAm'> & { pruefartNr: number; prueferName: string | null })[]; // nur neuester je Prüfart
  anlaesse: (Pick<Anlass, 'datum' | 'erfasstAm' | 'aufgehobenAm'> & { pruefartNr: number })[]; // nur offene
  offeneMaengel: { schwere: MangelSchwere }[];
}

/** GEÄNDERT: Kurzansicht für Mitarbeiter derselben Organisation (RPC ma_kurzansichten): Statusdaten + Geräte-ID + eigener Bezug. */
export interface KurzRohdaten extends StatusRohdaten {
  geraetId: Id;
  bereichName: string;
  zugeordnetMir: boolean;
  offeneUebernahme: { vonMir: boolean; seit: IsoDateTime | null } | null; // seit nur bei vonMir
}

/** GEÄNDERT: Öffentliche Ansicht (RPC geraet_oeffentlich). */
export interface TokenRohdaten extends StatusRohdaten {
  organisationName: string;
  /** Nur wenn die aktuelle Organisation des Aufrufers die Geräte-Organisation ist und er dort aktives Mitglied ist;
   *  sonst null (anon, fremde Organisation). */
  eigeneOrganisation: { geraetId: Id } | null;
}

/** NEU: abgeschlossene Übernahme im Verlauf (F-27), ohne beendetVon. */
export type UebernahmeVerlaufEintrag = Omit<Uebernahme, 'beendetVon'> & { beendetVon: null };

export interface Repository {
  // … I1/I2-Methoden unverändert, außer:
  /** GEÄNDERT: + token. Supabase: Token per Trigger, Parameter ignoriert. */
  legeGeraetAn(daten: { geraet: Geraet; pruefarten: GeraetPruefart[]; ereignis: Ereignis; token: GeraetToken }): Promise<void>;

  // Lesen I3M
  /** RLS: ADM, VER (Bereich). */
  listeTokens(organisationId: Id): Promise<GeraetToken[]>;
  /** GEÄNDERT (ersetzt listeUebernahmen): nur OFFENE Übernahmen. RLS: MA eigene; ADM/SIF alle der Organisation;
   *  VER Bereich; PRF keine. */
  listeOffeneUebernahmen(organisationId: Id, geraetId?: Id): Promise<Uebernahme[]>;
  /** NEU (F-27/US-32): abgeschlossene Übernahmen genau eines Geräts, nur admin, Ende innerhalb der letzten 90 Tage,
   *  Person vorhanden, neueste zuerst, ohne beendetVon. Supabase: RPC uebernahmen_verlauf (Nicht-Admin → []).
   *  Demo: ohne Rollenprüfung, der Dienst prüft uebernahmen.lesen. */
  listeUebernahmeVerlauf(geraetId: Id, jetzt: Date): Promise<UebernahmeVerlaufEintrag[]>;
  /** Nur für Rolle mitarbeiter. Supabase: RPC ma_kurzansichten. */
  listeKurzRohdaten(organisationId: Id, auswahl: KurzAuswahl, fuerBenutzerId: Id): Promise<KurzRohdaten[]>;
  /** GEÄNDERT: + fuer. Ohne Sitzung aufrufbar (fuer = null). Nur aktive Tokens. Supabase: RPC geraet_oeffentlich(p_token,
   *  p_organisation); der Benutzer ergibt sich dort aus dem JWT. eigeneOrganisation nur, wenn fuer.organisationId die
   *  Geräte-Organisation ist und der Benutzer dort aktives Mitglied ist; die Geräte-ID geht nie an anonyme oder fremde Aufrufer. */
  holeTokenRohdaten(token: string, fuer: { benutzerId: Id; organisationId: Id } | null): Promise<TokenRohdaten | null>;

  // Schreiben I3M (je Aufruf atomar)
  /** vorherige: fremde offene Übernahme mit gesetztem bis/endeArt 'uebergabe'. Supabase: RPC uebernahme_starten. */
  starteUebernahme(daten: { uebernahme: Uebernahme; vorherige: Uebernahme | null }): Promise<void>;
  /** uebernahme mit gesetztem bis/endeArt/beendetVon. Supabase: RPC uebernahme_beenden. */
  beendeUebernahme(daten: { uebernahme: Uebernahme }): Promise<void>;
  setzeZuordnung(daten: { geraetId: Id; benutzerId: Id | null; ereignis: Ereignis }): Promise<void>;
  /** Supabase: RPC etikett_erneuern (erzeugt den Token selbst; neu.token wird durch den Rückgabewert ersetzt). */
  erneuereToken(daten: { geraetId: Id; neu: GeraetToken; ereignis: Ereignis }): Promise<string>;
  /** F-20 Austritt. Demo: Zuordnungen lösen, offene Übernahmen 'austritt'. Supabase: No-op (Trigger). */
  loeseNutzungen(daten: { organisationId: Id; benutzerId: Id; jetzt: IsoDateTime }): Promise<void>;
}

// src/server/token.ts (neu)
export function neuerToken(): string; // randomBytes(16).toString('base64url') → 22 Zeichen
export function tokenUrl(token: string): string; // `${NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}/g/${token}`
export function kurzUrl(url: string): string; // ohne 'https://' bzw. 'http://'

// src/server/qr.ts (neu)
export function qrMatrix(text: string): QrMatrix; // npm 'qrcode': QRCode.create(text, { errorCorrectionLevel: 'M' })

// src/server/pfade.ts – unverändert, wird für next und zurueck verwendet
export function sichererRuecksprung(wert: unknown, standard: string): string;
```

### 7.8 Routen I3M

| Route | Besitzer | Zugriff |
|---|---|---|
| `/g/[token]` | FE (FE-12) | öffentlich, ohne Login; Kopfzeilen nach F-24 (Middleware, BE-18) |
| `/meine-geraete` | FE (FE-13) | `meine_geraete.lesen` |
| `/meine-geraete/suchen` | FE (FE-13) | `geraet.suchen` |
| `/mangel-melden/[geraetId]` | FE (FE-13) | Rolle `mitarbeiter` + `holeMangelMeldung` ≠ null |
| `/etiketten` | FE (FE-15) | `etikett.verwalten` |
| `/mitarbeiter` | FE (FE-16) | `mitarbeiter.einladen` |
| `/login?next=` | FE (FE-11) | öffentlich; `next` nur relativ |
| `/` | FE (FE-11) | MA → `/meine-geraete` |

## 8. Inkrement I3 – E-Mail-Erinnerungen – Pakete

Fachregeln F-30 bis F-43, User Stories US-34 bis US-43, Rechte-Matrix (I3-Zeilen), RLS I3, Datenkatalog §6a, offene Fragen Q-47 bis Q-60, Gate G-6: `docs/requirements.md`. Vertrag: §9 unten.

### 8.0 Stand 25.11.2026: erledigt

Alle Pakete erledigt: BE-21 bis BE-28, BE-24b, D-I3 (D-I3a in `docs/design/mail-vorlagen.md`), FE-17, FE-18a, FE-18b, FE-19, FE-20, FE-21 (Branch `erinnerungen`, Commits 900881a, a5672ba). QA-4 läuft ohne Supabase und ohne Resend; der Supabase-Durchlauf, `supabase test db` und der echte Resend-Versand gehören zu den Gates.

Gegenüber der Planung geändert (Code ist maßgeblich, Pakete und §9 unten sind nachgezogen):

| # | Änderung | Wo im Code | Regel |
|---|---|---|---|
| 1 | `MAIL_MAX_POSTEN` 100 → **50** (Mailgröße unter Gmails Kürzungsgrenze); Paket BE-24b | `src/domain/types.ts`, `src/server/mail/vorlagen.ts` | F-38 |
| 2 | Gekappte Posten (ab Platz 51) werden **mitgebucht**, Feld `ErinnerungPosten.inSumme` bzw. Spalte `erinnerung_posten.in_summe`; Kennzeichen `POSTEN_IN_SUMME_LABEL` = „in Summe genannt“; `kappePosten()` in der Domäne | `src/domain/erinnerungen.ts`, `src/server/erinnerungen/lauf.ts`, System-RPC `erinnerung_versand_reservieren` | F-33 |
| 3 | Navigation: **ein** Hauptpunkt „Erinnerungen“ (ADM → `/admin/erinnerungen`, SIF → `/erinnerungen/protokoll`) mit Untertabs `ErinnerungenNav` statt drei Hauptpunkten (designsystem §10 E-8); FE-18 geteilt in FE-18a/FE-18b | `src/components/AppHeader.tsx`, `src/components/ErinnerungenNav.tsx` | – |
| 4 | Ungültiger Abmeldelink als eigene 404-Seite; `OeffentlicheKopfleiste` ohne „Anmelden“ (`anmeldenHref={null}`) | `src/app/abmelden/not-found.tsx` | F-40 |
| 5 | Laufstatus **`teilweise`**: Zeitbudget 20 s je Aufruf (`LAUF_BUDGET_MS`), Prüfung vor jeder Organisation und vor jeder Reservierung; Fortsetzungs-Auslöser **05:20 UTC** (zweiter Eintrag in `vercel.json`, `pg_cron`-Job `readyloop_erinnerungen_fortsetzung`); Organisationen ohne heutigen Versand zuerst (`listeOrganisationIds(heute)`); hängende `vorbereitet`-Versände → `fehler`/`abgebrochen` | `lauf.ts`, `vercel.json`, Migration I3, `supabase/tests/cron_erinnerungen.test.sql` | F-36 |
| 6 | Vorschau im Supabase-Modus = **Trockenlauf** (kein Lauf-Datensatz, keine Reservierung, kein Status; `istTrockenlauf()`); `vorschau` zählt nur im Demo-Modus als erinnert (`VERSAND_ERFOLGREICH_DEMO`); Vorschau filtert nach `organisationId`; manueller Lauf nur für die Organisation der Sitzung | `src/server/erinnerungen/system.ts`, `routen.ts`, `src/server/mail/vorschau.ts` | F-33, F-37 |
| 7 | `CRON_SECRET` kürzer als 32 Zeichen → 503 `nicht_konfiguriert` (`CRON_SECRET_MIN_LAENGE`) | `src/server/erinnerungen/routen.ts` | F-36 |
| 8 | `NEXT_PUBLIC_SITE_URL` Pflicht in Produktion (Supabase und `NODE_ENV = production`): fehlt sie, 503 `nicht_konfiguriert` vor jedem Schreibzugriff (`mailSiteUrl()` liefert null) | `src/server/mail/index.ts`, `routen.ts`, `lauf.ts`, `.env.example` | F-36 |

Offen nach I3:
- **Gates** G-5 (Migrationen inkl. I3 gegen echte Supabase, pgTAP) und G-6 (Resend, Domain, Secrets, `pg_cron` + `pg_net`, Probelauf) – `requirements.md` §4. G-4 vor dem ersten eingeladenen MA.
- **R-I3-1 Kennzeichen „in Summe genannt“ im Versandprotokoll anzeigen** (BE + FE, klein; **eingeplant in I4d: BE-49/BE-50, FE-35, US-68**): `in_summe` wird gespeichert, aber `ProtokollPosten` hat noch kein Feld `inSumme`, und `ProtokollTabelle` zeigt das Kennzeichen nicht; `POSTEN_IN_SUMME_LABEL` ist ungenutzt. BE: `ProtokollPosten.inSumme: boolean` (Demo-Dienst und RPC `mail_protokoll`), FE: Zusatz „in Summe genannt“ in der Spalte „Erinnerung“ (Tabelle und Liste). Vorschlag Default: als erstes Paket der nächsten Runde, BE vor FE. Bis dahin sieht das Protokoll diese Posten wie einzeln gezeigte.
- FE-15a (freigegeben 01.12.2026, eingeplant §16.1); Anhang A `mail-vorlagen.md` (Supabase-Auth-Vorlagen Einladung/Passwort) als eigenes kleines Paket vor G-5 entscheiden.

Nicht in I3: SMS, Push, Kalender-Export (ICS), Terminbuchung, Mail bei gemeldeten Mängeln/Anlässen (Q-50), Mail bei Einladung bekannter Konten (Q-56), Protokoll-Export, „erneut senden“-Knopf (Q-60). **Keine neuen Abhängigkeiten:** Resend über `fetch`, HMAC und Svix-Signatur über `node:crypto`, HTML-Mail als String-Vorlage (kein React Email).

### Dateibesitz

| Besitzer | Dateien |
|---|---|
| backend-dev | `src/domain/**`, `src/server/**` (neu u. a. `src/server/mail/**`, `src/server/erinnerungen/**`, `src/server/dienste-erinnerungen.ts`, `src/server/supabase/system.ts`, `src/server/repo/{demo,supabase}/system-repository.ts`), `src/app/api/**` (neu `api/cron/erinnerungen`, `api/mail/abmelden`, `api/mail/webhook`), `src/middleware.ts`, `supabase/**`, `tests/**`, `.env.example`, `vercel.json` (neu oder ergänzen) |
| frontend-dev | `src/app/**` außer `src/app/api/**`, `src/components/**` |
| designer | `docs/design/**` |
| niemand ohne Absprache | `package.json` + Lockfile (keine neuen Pakete in I3), `tsconfig.json`, `next.config.*`, `eslint.config.*`, `src/app/globals.css` |

FE-Pakete haben untereinander keine gemeinsamen Dateien; `src/components/AppHeader.tsx` und `src/components/ErinnerungenNav.tsx` schreibt nur FE-18a (FE-20 und FE-21 importieren `ErinnerungenNav`), `VersandStatusBadge` schreibt nur FE-20 (FE-21 importiert). `AppHeader.tsx` gehört auch zu Designsystem-Paketen in `docs/design/umsetzung.md`: FE-18a erst starten, wenn dort keine Arbeit an der Datei offen ist. FE-17 (Bugfix) berührt nur `src/components/TokenAktionen.tsx` und kann sofort und parallel zu allem laufen. Innerhalb von backend-dev laufen BE-22 bis BE-26 und BE-28 nacheinander (gemeinsame Dateien `repo/**`, `data.ts`, `actions.ts`); BE-27 (nur `supabase/**`, `tests/migration.test.ts`, `tests/sql/**`) parallel ab BE-21.

### Designer zuerst (D-I3)

Der designer liefert in `docs/design/designsystem.md` (neue Abschnitte §8.x „Erinnerungen“) und `docs/design/umsetzung.md` (Paket „D-I3“). Corporate Design und Prüfplakette nach `docs/design/corporate-design.md`.

| Paket | Designer vorher? | Was der designer liefert |
|---|---|---|
| **BE-24 Mail-Vorlagen** | **ja (D-I3a, zuerst)** | HTML-Mail-Layout für alle drei Arten: Tabellenlayout, nur Inline-Styles, max. 600 px, Systemschrift-Fallback (keine Webfonts), Farben Steel/Moss/Ochre/Brick stets mit Text, **Prüfplakette als Text-Badge** (kein SVG, kein Bild – Mailprogramme blocken beides), dunkler Modus lesbar; Kopf mit Betrieb, Gruppenüberschriften je Dringlichkeit, Postenzeile (Gerät, Inventarnummer, Bereich, Prüfart, fällig am, Frist-Zeile mit Quelle/Stufe/Fundstelle, Rolle, Hinweise, Link-Button), Entwurfshinweis, Fußzeile Pflicht bzw. Abbestellen; Regeln für den Textteil (Zeilenlänge, Trenner); Betreffmuster. Liefert die Vorlage als annotiertes HTML-Gerüst mit Platzhaltern, damit BE-24 sie 1:1 übernimmt |
| FE-17 Bugfix QR-Seite | nein | – (nur Knopf ausblenden) |
| **FE-18a/FE-18b Navigation, Übersicht, Einstellungen je Bereich** | **ja** | Navigation: ein Hauptpunkt „Erinnerungen“ mit Untertabs (§6.26, E-8). Übersicht `/admin/erinnerungen` (je Bereich Zusammenfassung „Vorlauf 90/60/30 · Eskalation 0/7/14 · Sifa in Kopie“, Kennzeichen „Standard“/„Angepasst am … von …“, Warnungen); Formular `/admin/erinnerungen/[bereichId]` (Staffel als 3 Zahlfelder, Eskalationskette als sichtbare Kette VER → SIF → ADM mit Tagen, Empfängerwahl „alle aktiven“/„Auswahl“ mit Checkboxen, VER-Liste nur lesend, „Auf Standard zurücksetzen“ als Sekundäraktion); Navigationseinträge |
| **FE-19 Benachrichtigungen + Abmeldeseite** | **ja** | `/einstellungen/benachrichtigungen`: Karte je Mailart – Pflicht mit Schloss-Symbol und Begründungstext, abbestellbar mit Schalter (als Formular-Button, ohne JS nutzbar); lesende Übersicht der Bereichsregeln (SIF/VER/ADM); öffentliche Seite `/abmelden` (Muster wie QR-Seite, nur Wortmarke, ein Satz, ein Button, Bestätigung, ungültiger Link) |
| **FE-20 Versandprotokoll** | **ja** | Filterleiste (Zeitraum, Status inkl. „Probleme“, Art, Bereich), Tabelle ab `lg`/Karten am Handy, `VersandStatusBadge` (Text + Farbe + Symbol), aufklappbare Posten (Disclosure, ohne JS), maskierte MA-Zeile, „Letzter Lauf“, Leerzustand, Paginierung |
| **FE-21 Mail-Vorschau** | **ja (klein)** | Liste der Vorschau-Mails (Empfänger, Art, Betreff, Zeit), Vorschau im Iframe in Mailbreite, Umschalter HTML/Text, Box „Kopfzeilen“ (An, Betreff, List-Unsubscribe), Formular „Erinnerungslauf jetzt ausführen“ (Datum nur Demo), Banner „Nur Vorschau – nichts wird versendet“ |

### Reihenfolge

```
BE-21 ──┬── BE-22 ── BE-23 ── BE-24* ── BE-25 ── BE-26 ──┬── BE-28 ──┐
        └── BE-27 ───────────────────────────────────────┘           │
D-I3a (Mail) ──► BE-24*                                               ├── QA-4
D-I3 (Seiten) ──┬── FE-18a ── FE-18b ──┬── FE-19 ──────────────────────┤
BE-21 ──────────┘                       └── FE-20 ── FE-21 ─────────────┘
                    (FE kompiliert gegen Stubs ab BE-21, Daten ab BE-26)
FE-17 (Bugfix, sofort, unabhängig) ───────────────────────────────────┘
BE-24 ── BE-24b (parallel zu FE) ─────────────────────────────────────┘
```

\* BE-24 darf den Textteil vor D-I3a bauen; der HTML-Teil und die Abnahme brauchen D-I3a. FE-19 und FE-20 haben keine gemeinsamen Dateien und durften parallel laufen.

| Paket | Besitzer | Inhalt | Hängt ab von |
|---|---|---|---|
| BE-21 | backend-dev | Vertrag I3: `types.ts`, `schemas.ts`, `rechte.ts`, `repo/types.ts`, `mail/types.ts`; Stubs Domäne, Demo-/Supabase-Repository, System-Repository, `data.ts`, `actions.ts`; Tests Rechte | – |
| BE-22 | backend-dev | Domäne: `erinnerungen.ts` (Stufen, Plan, Schlüssel, Zustandskennung), `datum.ts` (Wochentag, ISO-Woche) + Tests | BE-21 |
| BE-23 | backend-dev | Mail-Infrastruktur: Modus, Resend-Adapter, Vorschau-Adapter, Abmelde-Token, Svix-Prüfung + Tests | BE-21 |
| BE-24 | backend-dev | Mail-Vorlagen (Betreff, Text, HTML, Kopfzeilen) + Tests | BE-22, BE-23, **D-I3a** |
| BE-24b | backend-dev | Mail-Größe: `MAIL_MAX_POSTEN` 50, schlankere Postenzeile, Kappungszeile und Gruppenkopf „{gezeigt} von {gesamt}“ (`docs/design/umsetzung.md` BE-24b) | BE-24 |
| BE-25 | backend-dev | Lauf-Dienst, Laufdaten, Session-Dienste I3, Demo-System-Repository, Demo-Repository I3, Demo-Daten + Tests | BE-24 |
| BE-26 | backend-dev | `data.ts`, `actions.ts`, Routen Cron/Abmelden/Webhook, Kopfzeilen `/abmelden`, `vercel.json`, `.env.example` + Tests | BE-25 |
| BE-27 | backend-dev | Migration I3: Tabellen, RLS, Trigger, RPCs, `pg_cron` + `pg_net`, Pseudonymisierung, pgTAP, statischer Test | BE-21 |
| BE-28 | backend-dev | Supabase-Repository I3, Supabase-System-Repository, `system.ts` (Service-Role), Mapping + Tests, statischer Service-Role-Test | BE-26, BE-27 |
| D-I3 | designer | D-I3a Mail-Vorlagen (zuerst), dann Seitenmuster FE-18 bis FE-21 | – |
| FE-17 | frontend-dev | Bugfix QR-Seite: „Anmelden und übernehmen“ nur ohne Übernahme-Hinweis | – |
| FE-18a | frontend-dev | Navigation I3 in `AppHeader` (ein Punkt „Erinnerungen“, Menü „Benachrichtigungen“), Untertabs `ErinnerungenNav`, Übersicht `/admin/erinnerungen` | BE-21, D-I3 |
| FE-18b | frontend-dev | `/admin/erinnerungen/[bereichId]` (Formular, Eskalationskette, Empfängerwahl) | FE-18a |
| FE-19 | frontend-dev | `/einstellungen/benachrichtigungen`, `/abmelden` inkl. 404-Seite für ungültige Links | FE-18b |
| FE-20 | frontend-dev | `/erinnerungen/protokoll`, `VersandStatusBadge` | FE-18b |
| FE-21 | frontend-dev | `/admin/mails` (Vorschau, Lauf auslösen) | FE-20 |
| QA-4 | test-runner | typecheck, lint, test, build (ohne Env, Dummy-Env); Demo-Durchlauf I3 | alle |

---

### BE-21 Vertrag I3

Dateien: `src/domain/types.ts` (§9.1), `src/domain/schemas.ts` (§9.2), `src/domain/rechte.ts` (§9.3), `src/domain/erinnerungen.ts` (§9.4: Konstanten, Typen und `stufeLabel` fertig; übrige Funktionen `throw new Error('nicht implementiert (BE-22)')`), `src/server/mail/types.ts` (§9.5, vollständig), `src/server/repo/types.ts` (§9.6), `src/server/repo/demo/repository.ts` und `src/server/repo/supabase/repository.ts` (neue Methoden mit `throw new Error('nicht implementiert (BE-25/BE-28)')`), `src/server/erinnerungen/system.ts` (Stub), `src/server/data.ts`, `src/server/actions.ts` (§9.7/§9.8, Rümpfe `throw new Error('nicht implementiert (BE-26)')`), `tests/rechte.test.ts`.

Abnahme:
- `npm run typecheck` grün im ganzen Projekt (inkl. FE); bestehende Tests grün. `EREIGNIS_LABEL` und Ereignis-Anzeige kennen `erinnerung_einstellung_gespeichert`.
- `tests/rechte.test.ts`: Matrix `requirements.md` §6 vollständig inkl. der vier neuen Aktionen; `darfAbbestellen` für jede Rolle × jede Mailart (nur PRF/`pruefer_woche` und MA/`ma_hinweis` true); `MAIL_ART_FUER_ROLLE` deckt alle Rollen ab.

### BE-22 Domäne Erinnerungen

Dateien: `src/domain/erinnerungen.ts`, `src/domain/datum.ts` (Ergänzungen §9.4), `tests/erinnerungen.test.ts`. Rein und deterministisch; kein `Date.now()`, keine Abhängigkeit zu Next, Supabase oder `src/server`.

Abnahme (je Fall ein Test; Standard-Einstellung 90/60/30, 0/7/14, Sifa in Kopie; heute = Di 2026-12-01):
- `faelligeStufe`: r = 91 → null; 90 → v90; 61 → v90; 60 → v60; 30 → v30; 1 → v30; 0 → e_verantwortlicher; −6 → e_verantwortlicher; −7 → e_sifa; −13 → e_sifa; −14 → e_admin; −200 → e_admin. Mit eVER = 3: r = 0 → null, r = −3 → e_verantwortlicher. Staffel [14]: r = 20 → null, r = 14 → v14.
- `stufeRang`: v90 < v60 < v30 < e_verantwortlicher < e_sifa < e_admin; `stufeCode`/`stufeAusCode` Hin- und Rückweg; `stufeAusCode('x')` → null.
- `istWerktag('2026-11-28')` false (Sa), `('2026-11-30')` true; `isoWocheMontag('2026-12-03')` = `'2026-11-30'`, `('2027-01-01')` = `'2026-12-28'`.
- `planeErinnerungen` (Fixture: Bereiche Lager, Produktion; VER Lager, VER Produktion, SIF, ADM A1, ADM A2, PRF, MA Jonas, MA Aylin):
  - Lager-Prüfart r = 60, nichts bisher → VER Lager `v60` zuständig, SIF `v60` Kopie; sonst niemand; Schlüssel exakt `frist:{pa}:v60:2027-01-30:{ver}`.
  - Dieselbe mit `bisherige` v60 für VER und SIF → keine Digests. Mit `bisherige` v90 → v60. Mit `bisherige` v30 (nach Staffeländerung) bei r = 45 → nichts.
  - r = −7, `bisherige` e_verantwortlicher → SIF zuständig `e_sifa`, VER Kopie. r = −14 → ADM A1 und A2 zuständig, SIF und VER Kopie; mit `adminEmpfaengerIds = [A2]` nur A2.
  - `sifaInKopie = false`: v60 nur VER; `e_sifa` weiterhin an SIF.
  - Produktion ohne aktiven VER, r = 0 → SIF zuständig mit Hinweis „Bereich ohne Verantwortlichen“; zusätzlich ohne SIF → ADM.
  - Deaktivierter VER (nicht in `mitglieder`) erhält nichts; `sifaEmpfaengerIds` nur mit Inaktiven → alle aktiven SIF.
  - Betriebsstatus `ausser_betrieb` → kein Frist-Posten; Status `gbu` oder `unbekannt` (restTage null) → kein Frist-Posten.
  - VER mit Posten aus zwei Bereichen → genau ein Digest, Posten nach `DRINGLICHKEITEN`, dann `faelligAm`, Bereich, Gerät sortiert.
  - SIF zugleich zuständig und Kopie für denselben Posten → ein Posten, Rolle `zustaendig`.
  - Prüfer: Mo 2026-11-30 → Digest `pruefer_woche` mit allen zugewiesenen Prüfarten außer `ok`, Schlüssel `pruefer:{pa}:woche:2026-11-30:{prf}`; Di 2026-12-01 mit `bisherige` aus dieser Woche → keiner; Di ohne `bisherige` → Digest (Nachholung); abgemeldet → keiner; keine fälligen → keiner.
  - MA: Jonas hält überfälliges Gerät → Digest `ma_hinweis` mit genau einem Posten, Schlüssel `ma:{geraet}:ueberfaellig:{faelligAm}:{jonas}`; mit `bisherige` desselben Schlüssels → keiner; Nutzung `unklar` → keiner; Gerät ohne Halter → keiner; Aylin erhält nie Geräte von Jonas; abgemeldet → keiner.
  - Je (Empfänger) höchstens ein Digest; Ergebnis deterministisch (zweimal gleiche Eingabe → gleiche Ausgabe, auch bei vertauschter Eingabereihenfolge).
- `zustandsKennung`: außer Betrieb mit Ereignis-ID → `ausser_betrieb:{id}`; überfällig → `ueberfaellig:{frühestes faelligAm}`; überfällig + gefährlicher Mangel → weiterhin `ueberfaellig:…`; `vor_nutzung_pruefen` Grund Mangel → `mangel:{älteste ID}`; Grund Anlass → `anlass:{…}`; Grund nicht bestanden → `nicht_bestanden:{nachweisId}`; Nutzung ≠ `nicht_verwenden` → null.
- `dringlichkeitAus`: `vor_nutzung_pruefen` → `nicht_verwenden`; r < 0 → `ueberfaellig`; 0 → `heute_faellig`; 1–30 → `bald_faellig`; > 30 → `vorlauf`; null → `ohne_termin`.

### BE-23 Mail-Infrastruktur

Dateien: `src/server/mail/index.ts`, `src/server/mail/resend.ts`, `src/server/mail/vorschau.ts`, `src/server/mail/abmelden.ts`, `src/server/mail/webhook.ts`, `tests/mail.test.ts`.

- `mailModus()` nach F-37; `holeMailAdapter()` liefert je Modus Resend- bzw. Vorschau-Adapter, bei `aus` null.
- `resendAdapter`: `POST https://api.resend.com/emails`, Kopfzeilen `Authorization: Bearer {key}`, `Content-Type: application/json`, `Idempotency-Key: {idempotenzSchluessel}`; Body `{ from, to: [an], subject, html, text, headers, reply_to? }`. Antwort 200 mit `id` → `{ ok: true, anbieterId: id }`. Fehlerabbildung: Netzwerk/Timeout (10 s, `AbortSignal.timeout`) → `netzwerk`, wiederholbar; 429 → `rate_limit`, wiederholbar; 5xx → `anbieter_fehler`, wiederholbar; 422 mit Adressbezug → `ungueltige_adresse`; 401/403 → `konfiguration`; sonst 4xx → `abgelehnt` (alle nicht wiederholbar). Keine Mail-Inhalte und keine Adresse in Logs (nur Code und Status).
- `vorschauAdapter`: legt `VorschauMail` in einem prozessweiten Speicher (`globalThis`) ab, höchstens `VORSCHAU_MAX` (älteste verworfen), Anbieter-ID `vorschau-{uuid}`; `listeVorschauMails()` neueste zuerst.
- `abmeldeToken`/`pruefeAbmeldeToken`: Nutzlast `{o, b, a}` als base64url-JSON + `.` + base64url(HMAC-SHA256); Vergleich mit `timingSafeEqual`; `MAIL_ABMELDE_SECRET` fehlt → im Modus `vorschau` fester Entwicklungsschlüssel `readyloop-dev-nur-vorschau`, sonst Fehler. Ungültige Art, kaputtes Format, falsche Signatur → null.
- `pruefeSvixSignatur`: Geheimnis `whsec_…` (base64 nach dem Präfix), signierter Inhalt `{id}.{zeitstempel}.{body}`, Kopfzeile `svix-signature` enthält eine oder mehrere `v1,{base64}`; gültig, wenn eine passt und |jetzt − zeitstempel| ≤ 300 s. `webhookStatus`: `email.delivered` → `zugestellt`, `email.bounced` → `bounce`, `email.complained` → `beschwerde`, sonst null.

Abnahme: `fetch` gemockt – Erfolg, 429, 500, 422, 401, Timeout je mit erwartetem Ergebnis; gesendeter Body enthält `Idempotency-Key` und die Kopfzeilen der Mail; Token Hin- und Rückweg, manipulierte Nutzlast/Signatur → null; Svix: gültig, falsche Signatur, Zeitstempel 6 Minuten alt → false; Vorschau-Speicher kappt bei 200.

### BE-24 Mail-Vorlagen (nach D-I3a)

Dateien: `src/server/mail/vorlagen.ts`, `tests/mail-vorlagen.test.ts`.

- `renderMail(digest, kontext)` liefert Betreff, Text, HTML und Kopfzeilen nach F-38 und D-I3a. Alle Werte aus Daten werden HTML-escaped (`& < > " '`); im Betreff werden CR/LF entfernt und auf 150 Zeichen gekürzt.
- Betreff: `frist_digest` „Readyloop · {Betrieb}: {n} überfällig, {m} heute fällig, {k} demnächst“ (Nullteile entfallen; nur Vorlauf: „{k} Prüfungen demnächst fällig“); `pruefer_woche` „Readyloop · {Betrieb}: {n} Prüfungen fällig (KW {ww})“; `ma_hinweis` „Readyloop · Nicht verwenden: {Bezeichnung}“ bzw. „Readyloop · {n} Ihrer Geräte nicht verwenden“.
- Frist-Zeile über `fristText(frist)`: „{monate} Monate · {FRIST_QUELLE_LABEL} · Stufe {stufe} · {fundstelle}“; `frist === null` → „Frist über GBU festlegen“. `ma_hinweis` ohne Frist-Zeile.
- Kopfzeilen: abbestellbar → `List-Unsubscribe: <{oneClickUrl}>`, `List-Unsubscribe-Post: List-Unsubscribe=One-Click`; Pflicht → keine. Immer `X-Readyloop-Art: {art}` (kein Personenbezug).
- `MAIL_MAX_POSTEN` Kappung über `kappePosten()` (nach BE-24b: 50, Kappungszeile „… und {n} weitere Prüfungen – in Readyloop ansehen“, F-38); Entwurfshinweis nach F-38; Fußzeile Pflicht `PFLICHTMAIL_BEGRUENDUNG` bzw. Abmeldelink.

Abnahme (Fixtures aus BE-22): Gruppenreihenfolge im Text; Frist-Zeile enthält „Stufe B“ und Fundstelle; Posten ohne Frist → „Frist über GBU festlegen“; kein Name aus `digest.empfaenger.name` oder einer Fixture-Person in Betreff/Text/HTML; Bezeichnung `<script>alert(1)</script>` erscheint escaped; Betreff mit `\r\n` in der Bezeichnung einzeilig; Pflichtmail ohne `List-Unsubscribe`, Prüfer- und MA-Mail mit beiden Kopfzeilen; 130 Posten → 50 + Kappungszeile (Stand nach BE-24b); Entwurfshinweis genau dann, wenn ein Posten `katalogEntwurf` hat; HTML enthält kein `<img`, `<script`, `<link`, `http://`; Snapshot-Test je Art (Text und HTML).

### BE-24b Mail-Größe (erledigt)

Dateien und Inhalt: `docs/design/umsetzung.md` Abschnitt BE-24b. Vertragsänderung: `MAIL_MAX_POSTEN = 50` (§9.1). Entscheidung zur Frage des designers dort: gekappte Posten werden **gebucht** (F-33, `inSumme`, umgesetzt in BE-25/BE-27/BE-28).

Abnahme: `mail-vorlagen.md` §10 Nr. 4 a–d, 5, 10 grün (100 Posten → 50 Zeilen, HTML < 95 000 Byte; Grenzfälle 50/51; Gruppenkopf „Vorlauf (20 von 70)“).

### BE-25 Lauf, Dienste, Demo

Dateien: `src/server/erinnerungen/lauf.ts`, `src/server/erinnerungen/laufdaten.ts`, `src/server/erinnerungen/system.ts`, `src/server/dienste-erinnerungen.ts`, `src/server/repo/demo/system-repository.ts`, `src/server/repo/demo/repository.ts` (I3-Methoden), `src/server/repo/demo/daten.ts` (I3-Demo-Daten), `tests/erinnerungen-lauf.test.ts`, `tests/dienste-i3.test.ts`.

- `planEingabeAus(laufDaten, heute)`: Status je Prüfart mit `berechneStatusImKontext`, `anlassErledigtDurch`, `gesamtStatus`, `nutzungAus` (wie `dienste-basis`, keine zweite Statuslogik); `frist` als `OeffentlicheFrist`; `katalogEntwurf` = `katalogSchluessel` gesetzt und kein `freigegeben`-Eintrag dieses Schlüssels; Halter = `zugeordnetAn` (aktives MA-Mitglied) und `benutzerId` offener Übernahmen; `zustandsKennung` aus §9.4; nur aktive Mitglieder mit E-Mail.
- `fuehreErinnerungslaufAus` nach F-36: `adapter === null` → `nicht_konfiguriert` ohne Schreibzugriff; kein Werktag und nicht `erzwingen` → `kein_werktag`; `starteLauf`; je Organisation `holeLaufDaten` → `planEingabeAus` → `planeErinnerungen` → je Digest `MailVersand` (Status `vorbereitet`, `versuche` 0) + `ErinnerungPosten` reservieren (Konflikt → überspringen) → `renderMail` → senden mit bis zu 3 Versuchen (Wartezeit über `opt.warte`, Default 1 s/4 s) → `setzeVersandStatus` (`versendet` bzw. `vorschau` im Vorschau-Modus, sonst `fehler` mit Code). Fehler je Organisation werden gezählt, Lauf läuft weiter; am Ende `beendeLauf('fertig')`, bei unerwarteter Ausnahme `fehler`. Anschließend `pseudonymisiereMaHinweise(jetzt)` (Demo; Supabase No-op).
- **Nachgezogen (Code-Stand):** `mailSiteUrl() === null` → `nicht_konfiguriert` vor jedem Schreibzugriff. Zeitbudget `LAUF_BUDGET_MS` = 45 000 (injizierbar `budgetMs`, `uhr`), geprüft vor jeder Organisation und vor jeder Reservierung; erschöpft → `beendeLauf('teilweise')`, Ergebnis `teilweise`. `listeOrganisationIds(heute)` liefert Organisationen ohne heutigen Versand zuerst. Versand reserviert **alle** Posten des Digests; Posten nach `kappePosten()` mit `inSumme = true` (F-33). `trockenlauf` (Vorschau im Supabase-Modus, `istTrockenlauf(adapter)`): kein `starteLauf`, keine Reservierung, kein `setzeVersandStatus`, keine Pseudonymisierung. Der manuelle Lauf übergibt `organisationIds = [sitzung.organisation.id]`.
- `dienste-erinnerungen.ts` (§9.9): Einstellungen lesen/speichern (ADM; Validierung der Auswahl gegen aktive Mitglieder der Rolle; Ereignis mit `alt`/`neu`), eigene Benachrichtigungen (Rolle → eine Art, `bereichsRegeln` nach Rolle), Abmeldung setzen (`darfAbbestellen`), Protokoll (Recht `erinnerung.protokoll`, Maskierung F-41 **im Dienst** – Supabase zusätzlich im RPC –, Namen über Mitgliedschaften, Posten mit Gerät/Prüfart/Bereich-Namen), Vorschau (`mail.vorschau` + Modus `vorschau`), Abmeldeseite per Token.
- Demo-Daten (Ergänzung, Statusverteilung unverändert): Bereich Produktion mit gespeicherter Einstellung Staffel 60/30/14, Eskalation 0/3/10, Sifa in Kopie aus, ADM-Auswahl = Demo-Admin, geändert von Demo-Admin vor 5 Tagen; Protokoll-Beispiele: gestern `frist_digest` an VER Lager `zugestellt` mit 2 Posten; letzter Montag `pruefer_woche` an den Demo-Prüfer `bounce`; ein `ma_hinweis` an Aylin von vor 10 Tagen `versendet` (für die Maskierung).

Abnahme (Demo-Repository, `heute` injiziert, `warte` sofort):
- Erster Lauf (Werktag) → `fertig`, je (Organisation, Empfänger) höchstens ein Versand; Jonas erhält `ma_hinweis` mit L-008; zweiter Lauf am selben Tag → `bereits_gelaufen`; mit `erzwingen` → `mails = 0`.
- Budget erschöpft (Uhr injiziert) → `teilweise`, kein Versand im Status `vorbereitet`; Folgeaufruf am selben Datum setzt fort, keine Doppelmail. 51 Posten an einen Empfänger → ein Versand mit 51 Posten, der 51. mit `inSumme = true`; Folgetag keine Mail zu diesen Stufen. Trockenlauf → Protokoll unverändert, Vorschau-Speicher gefüllt.
- Samstag → `kein_werktag`; Adapter null → `nicht_konfiguriert`, Protokoll unverändert.
- Adapter: zweimal `rate_limit`, dann ok → `versendet`, `versuche = 3`; dreimal `anbieter_fehler` → `fehler`; Folgetag → dieselben Posten in neuer Sammelmail; `ungueltige_adresse` → ein Versuch, `fehler`.
- Lauf über zwei Organisationen; eine wirft beim Lesen → andere wird trotzdem versendet, `fehler ≥ 1`, Status `fertig`.
- Gerenderte Mails (Vorschau-Speicher): keiner der Demo-Namen (Katrin Vogel, Dr. Jens Hartmann, Marco Lindner, Sabine Krüger, Tobias Berger, Jonas Richter, Aylin Demir) in Betreff/Text/HTML.
- Protokoll als SIF: MA-Hinweis-Zeile `empfaenger = null`, `posten = []`; Bounce-Zeile des Prüfers mit Name; als VER → kein Recht. Filter „probleme“ liefert nur die Bounce-Zeile; Filter Bereich Lager nur Mails mit Lager-Posten.
- Einstellungen: speichern Produktion → Ereignis `erinnerung_einstellung_gespeichert` mit `alt`/`neu`; SIF-Auswahl mit VER-ID → Feldfehler; VER → abgelehnt.
- Abmeldung: PRF `pruefer_woche` → im nächsten Montagslauf keine Übersicht; PRF `ma_hinweis` → abgelehnt; VER `frist_digest` → abgelehnt.
- MA-Hinweis-Posten älter als 90 Tage → nach Lauf ohne Empfänger.

### BE-26 Datenzugriff, Actions, Routen

Dateien: `src/server/data.ts`, `src/server/actions.ts`, `src/app/api/cron/erinnerungen/route.ts`, `src/app/api/mail/abmelden/route.ts`, `src/app/api/mail/webhook/route.ts`, `src/server/kopfzeilen.ts` + `src/middleware.ts` (Pfad `/abmelden` mit `QR_KOPFZEILEN`), `vercel.json`, `.env.example`, `tests/actions-i3.test.ts`, `tests/routen-i3.test.ts`.

- Funktionen §9.7/§9.8; Routen §9.10. Alle Routen `export const dynamic = 'force-dynamic'`, `runtime = 'nodejs'`; Cron-Route `maxDuration = 60`.
- `vercel.json` (Code-Stand): zwei Einträge auf `/api/cron/erinnerungen`, `"0 5 * * 1-5"` und `"20 5 * * 1-5"` (Fortsetzung nach `teilweise`, F-36).
- Cron-Route (Code-Stand, `src/server/erinnerungen/routen.ts`): `CRON_SECRET` fehlt oder < 32 Zeichen (`CRON_SECRET_MIN_LAENGE`) → 503; Modus `aus` → 503; `mailSiteUrl() === null` (Produktion ohne `NEXT_PUBLIC_SITE_URL`) → 503; `teilweise` → 200.
- `.env.example`: `NEXT_PUBLIC_SITE_URL` (Pflicht in Produktion), `CRON_SECRET` (≥ 32 Zeichen), `RESEND_API_KEY`, `MAIL_ABSENDER` (z. B. `Readyloop <erinnerung@mail.example.de>`), `MAIL_ANTWORT_AN` (optional), `MAIL_ABMELDE_SECRET` (≥ 32 Zeichen), `RESEND_WEBHOOK_SECRET`, jeweils mit Kommentar; Hinweis, dass Vercel `CRON_SECRET` selbst als Bearer sendet.

Abnahme: Cron-Route ohne `CRON_SECRET` oder mit 31 Zeichen → 503; gültiger Bearer, `NODE_ENV=production` + Supabase ohne `NEXT_PUBLIC_SITE_URL` → 503, nichts geschrieben; falscher/fehlender Bearer → 401 (Body ohne Details); richtig → 200 mit `LaufErgebnis` (nur Zahlen); `?heute=2026-11-30` wirkt im Demo-Modus, wird bei `NODE_ENV=production` mit Supabase ignoriert; GET und POST gleich. Abmelde-Route: gültiger Token → 200 und abgemeldet; ungültig → 400; GET → 405. Webhook: gültige Signatur + `email.bounced` → Status `bounce`; ungültige Signatur → 401; unbekannte Anbieter-ID → 200 ohne Änderung. Actions prüfen Recht und liefern `feldfehler` mit Formularfeldnamen. `npm run build` ohne Env grün; `/abmelden` und `/api/*` ohne Login-Weiterleitung.

### BE-27 Migration I3

Dateien: `supabase/migrations/20261130000000_inkrement3.sql`, `supabase/tests/rls_inkrement3.test.sql`, `supabase/tests/cron_erinnerungen.test.sql`, `tests/sql/rls-szenario-i3.sql`, `tests/migration.test.ts` (erweitert). Frühere Migrationen unverändert.

Inhalt:
- Tabellen `erinnerung_einstellung`, `mail_abmeldung`, `erinnerung_lauf`, `mail_versand`, `erinnerung_posten` nach `requirements.md` §5 (snake_case, `organisation_id` auf allen außer `erinnerung_lauf`). Checks: Staffel 1–3 Werte, je 1–365, absteigend, verschieden (Funktion `app.staffel_gueltig(int[])`); `0 ≤ eskalation_verantwortlicher ≤ eskalation_sifa ≤ eskalation_admin ≤ 90`; Enums (`art`, `status`, `rolle`, `fehler_code`, `ausloeser`) mit den Werten aus `types.ts`; `versuche between 0 and 3`; unique `(organisation_id, empfaenger_benutzer_id, lauf_datum)` auf `mail_versand`; unique `(versand_id, schluessel)` auf `erinnerung_posten`; partieller Unique-Index `erinnerung_lauf(lauf_datum) where status = 'laeuft'`.
- RLS nach `requirements.md` §6 „RLS I3“. `erinnerung_einstellung` AFTER-INSERT/UPDATE-Trigger schreibt `erinnerung_einstellung_gespeichert` (security definer, `alt`/`neu` als JSON in der Form von `ErinnerungEinstellung`); BEFORE-Trigger setzt `geaendert_von/_name/_am`; `sifa_empfaenger`/`admin_empfaenger` nur aktive Mitglieder mit passender Rolle derselben Organisation (sonst Fehler `23514`).
- Unveränderlichkeit (Trigger, gilt auch für `service_role`): `erinnerung_posten` UPDATE nur `empfaenger_benutzer_id → null`; `mail_versand` UPDATE nur `status`, `versuche`, `anbieter_id`, `fehler_code`, `versendet_am`, `status_am`, `empfaenger_benutzer_id → null`, `pseudonymisiert_am`, mit Statusübergängen nach F-41; kein DELETE (Trigger `raise`).
- RPCs (`security definer`, `search_path` gesetzt; System-RPCs `revoke execute … from public, anon, authenticated; grant … to service_role`):
  - `erinnerung_lauf_starten(p_datum date, p_ausloeser text, p_erzwingen boolean) returns jsonb` – hängende `laeuft` > 15 Min. → `fehler`; `fertig` für Datum und nicht `p_erzwingen` → `{"ergebnis":"bereits_gelaufen"}`; Unique-Konflikt → `{"ergebnis":"laeuft"}`; sonst neue Zeile → `{"ergebnis":"gestartet","lauf":{…}}`.
  - `erinnerung_lauf_beenden(p_lauf uuid, p_status text)`.
  - `erinnerung_versand_reservieren(p_versand jsonb, p_posten jsonb) returns boolean` – eine Transaktion; Konflikt auf `(organisation_id, empfaenger_benutzer_id, lauf_datum)` → `false`, nichts geschrieben.
  - `erinnerung_versand_status(p_versand uuid, p_status text, p_versuche int, p_anbieter_id text, p_fehler_code text)` und `erinnerung_status_per_anbieter(p_anbieter_id text, p_status text) returns boolean`.
  - `mail_abmelden_system(p_org uuid, p_benutzer uuid, p_art text, p_abgemeldet boolean) returns boolean` – nur, wenn der Benutzer aktives Mitglied mit der zur Art passenden Rolle ist.
  - `mail_protokoll(p_org uuid, p_von date, p_bis date, p_status text default null, p_art text default null, p_bereich uuid default null, p_limit int default 50, p_offset int default 0) returns jsonb` (`grant … to authenticated`, `revoke … from public, anon`): nur ADM/SIF (`app.hat_rolle`), sonst `42501`; `p_status = 'probleme'` = fehler/bounce/beschwerde; Bereichsfilter über Posten; Ergebnis `{ gesamt, versand: [… + empfaenger_name, empfaenger_rolle], posten: [...], letzter_lauf }`; `ma_hinweis`: `empfaenger_*` null außer Status in Problemen, Posten nie.
- Pseudonymisierung: `app.mail_pseudonymisieren()` setzt für `art = 'ma_hinweis'` und `erstellt_am < now() - interval '90 days'` den Empfänger in `mail_versand` und `erinnerung_posten` auf null (`pseudonymisiert_am = now()`); `pg_cron`-Job `readyloop_mail_pseudonymisieren` `20 1,2 * * *` UTC, ausgeführt nur in Stunde 03 Europe/Berlin (Muster wie F-27).
- Auslöser: `app.erinnerungen_ausloesen()` (security definer) liest `readyloop_cron_url` und `readyloop_cron_secret` aus `vault.decrypted_secrets`; fehlt eines → `raise warning 'READYLOOP F-36: Vault-Secrets fehlen …'` und Ende; sonst `net.http_post(url, body := '{"ausloeser":"pg_cron"}', headers := Authorization Bearer + Content-Type, timeout_milliseconds := 55000)`. `pg_cron`-Job `readyloop_erinnerungen` `0 5 * * 1-5`. Fehlen `pg_cron` oder `pg_net` im Supabase-Kontext → `raise warning 'READYLOOP F-36: …'` mit Anleitung (Erweiterungen aktivieren, Vault-Secrets anlegen), außerhalb Supabase `notice`.
- `ereignis.typ`-Check um `erinnerung_einstellung_gespeichert` erweitern.
- **Nachgezogen (Code-Stand):** `erinnerung_lauf.status` inkl. `teilweise`; `erinnerung_posten.in_summe boolean` (über `erinnerung_versand_reservieren` geschrieben, unveränderlich); `mail_versand.fehler_code` inkl. `abgebrochen` (Lauf-Start setzt `vorbereitet`-Versände nicht mehr laufender Läufe auf `fehler`/`abgebrochen`); zweiter `pg_cron`-Job `readyloop_erinnerungen_fortsetzung` `20 5 * * 1-5` (geprüft in `cron_erinnerungen.test.sql`).

Abnahme: `tests/migration.test.ts`: RLS an auf allen fünf Tabellen; keine Policy für `authenticated` auf `mail_versand`, `erinnerung_posten`, `erinnerung_lauf`; keine neue `for delete`-Policy; jede neue Funktion mit `revoke execute … from public, anon`; System-RPCs zusätzlich `from authenticated` und `grant … to service_role`; `grant execute` an `anon` weiterhin genau einmal; alle Enum-Werte aus `types.ts` (`MAIL_ARTEN`, `VERSAND_STATUS`, `MAIL_FEHLER_CODES`, `LAUF_AUSLOESER`, `POSTEN_ARTEN`, `POSTEN_ROLLEN`, neuer Ereignistyp) stehen in Checks. SQL-Szenario `tests/sql/rls-szenario-i3.sql` (mit `RL_TEST_PG`): VER liest eigene Bereichs-Einstellung, nicht fremde; SIF schreibt Einstellung → Fehler; ADM speichert → Ereignis; MA liest eigene Abmeldung, nicht fremde; `authenticated` liest `mail_versand` direkt → 0 Zeilen; `mail_protokoll` als VER → 42501, als SIF maskiert MA-Hinweise; zweite Reservierung gleicher Empfänger/Tag → false; Posten-UPDATE `schluessel` → Fehler; Status `zugestellt → vorbereitet` → Fehler; DELETE auf `mail_versand` → Fehler (auch Service). pgTAP `rls_inkrement3.test.sql` deckt dieselben Fälle (Ausführung Gate G-5/G-6); `cron_erinnerungen.test.sql`: `pg_cron` und `pg_net` installiert, Jobs `readyloop_erinnerungen` (`0 5 * * 1-5`) und `readyloop_mail_pseudonymisieren` (`20 1,2 * * *`) aktiv.

### BE-28 Supabase-Repository I3 und Service-Zugriff

Dateien: `src/server/repo/supabase/repository.ts`, `src/server/repo/supabase/mapping.ts`, `src/server/repo/supabase/system-repository.ts`, `src/server/supabase/system.ts`, `src/server/erinnerungen/system.ts` (Supabase-Zweig), `src/server/supabase/admin.ts` (nur Kommentar „Einladungen; I3-Service siehe system.ts“), `tests/supabase-mapping.test.ts` (erweitert), `tests/service-role.test.ts` (neu).

- Session-Methoden über Tabellen (`erinnerung_einstellung` Upsert, `mail_abmeldung` Upsert auf `(organisation_id, benutzer_id, art)`) und RPC `mail_protokoll`.
- `system.ts`: `erzeugeSystemClient()` mit `SUPABASE_SERVICE_ROLE_KEY` (fehlt → Fehler „Erinnerungen sind nicht eingerichtet (Service-Schlüssel fehlt).“). Importiert nur von `system-repository.ts`.
- `system-repository.ts`: jede Leseabfrage mit `.eq('organisation_id', …)`; `listeOrganisationIds` = Organisationen mit aktiver Mitgliedschaft; `holeLaufDaten` liest Fachtabellen der einen Organisation, `bisherigePosten` nur mit erfolgreichem Versand (`VERSAND_ERFOLGREICH`), Art `frist` mit `bezug_datum ≥ heute − 730 Tage`, `pruefer_woche` ab Montag der aktuellen Woche, `ma_hinweis` alle mit Empfänger; Schreiben ausschließlich über die System-RPCs; `pseudonymisiereMaHinweise` No-op (pg_cron).

Abnahme: Mapping-Tests für `ErinnerungEinstellung`, `MailVersand`, `ErinnerungPosten`, `ProtokollRohdaten` hin und zurück; `tests/service-role.test.ts`: `SUPABASE_SERVICE_ROLE_KEY` kommt nur in `src/server/supabase/admin.ts` und `src/server/supabase/system.ts` vor; `supabase/system` wird nur von `src/server/repo/supabase/system-repository.ts` importiert; nichts unter `src/app/**` außer `src/app/api/**` importiert `erinnerungen/system`. Manuelle Prüfung gegen Supabase in QA-4 bzw. G-6.

### D-I3 Designsystem Erinnerungen (designer)

Lieferung nach Tabelle „Designer zuerst“; **D-I3a (Mail-Vorlagen) zuerst**, weil BE-24 daran hängt. Zusätzlich Texte für Leerzustände und Hinweise: „Mailversand ist nicht eingerichtet.“, „Kein aktiver Verantwortlicher – Erinnerungen gehen an die Sifa.“, „Nur Vorschau – nichts wird versendet.“, Pflicht-Begründung (`PFLICHTMAIL_BEGRUENDUNG`), Abmeldeseite („Sie erhalten die {Art} von {Betrieb} nicht mehr.“ / „wieder“).

### FE-17 Bugfix QR-Seite (sofort, ohne Design)

Datei: `src/components/TokenAktionen.tsx` (nur dieser).

- Ohne Anmeldung: Link „Anmelden und übernehmen“ nur, wenn `uebernahmeHinweis(seite.ansicht, seite.ansicht.nutzung) === null` (Import aus `@/domain/nutzung`; prüft `wechselnd`, `in_betrieb`, nicht `nicht_verwenden`). „Anmelden und Mangel melden“ bleibt immer. Kein zusätzlicher Text – `NutzungsHinweis` oben erklärt bereits „Nicht verwenden“.

Abnahme: US-43 im Demo-Modus (`demoL001xxxxxxxxxxxxxx` ohne Knopf, `demoL002xxxxxxxxxxxxxx` mit Knopf); typecheck/lint grün; angemeldete Ansichten unverändert.

### FE-18a/FE-18b Einstellungen je Bereich + Navigation (Design zuerst, erledigt)

Geteilt nach `docs/design/umsetzung.md` (Abnahmen dort):
- **FE-18a** – `src/components/AppHeader.tsx`, neu `src/components/ErinnerungenNav.tsx`, `src/app/admin/erinnerungen/page.tsx`, neu `src/components/ErinnerungUebersicht.tsx`.
- **FE-18b** – `src/app/admin/erinnerungen/[bereichId]/page.tsx`, neu `src/components/{ErinnerungEinstellungForm,EskalationsKette,EmpfaengerWahl}.tsx`.

- Übersicht: `listeErinnerungEinstellungen()`; je Bereich Zusammenfassung, „Standard“ bzw. „Angepasst am {Datum} von {Name}“, Warnungen, Link „Bearbeiten“. Bei `mailModus() === 'aus'` Hinweis „Mailversand ist nicht eingerichtet.“
- Formular: `holeErinnerungEinstellung(bereichId)`, `null` → `notFound()`; Felder nach §9.8 `erinnerungEinstellungSpeichern` (Feldnamen exakt); drei Zahlfelder `staffel` (leere werden ignoriert); Eskalation drei Zahlfelder; Checkbox `sifaInKopie`; Radio `sifaAuswahl`/`adminAuswahl` + Checkboxen `sifaEmpfaenger`/`adminEmpfaenger` aus `sifaOptionen`/`adminOptionen`; VER des Bereichs als Liste (nicht wählbar) mit Satz „Verantwortliche des Bereichs erhalten Erinnerungen immer.“; zweites Formular „Auf Standard zurücksetzen“ (`erinnerungEinstellungZuruecksetzen`). Feldfehler am Feld.
- Navigation (`AppHeader`, designsystem §10 E-8 – ersetzt die ursprünglich geplanten drei Hauptpunkte): **ein** Hauptpunkt „Erinnerungen“ bei `erinnerung.protokoll` (ADM, SIF), Ziel ADM (`erinnerung.einstellen`) `/admin/erinnerungen`, sonst `/erinnerungen/protokoll`; Position nach „Etiketten“, vor „Verwaltung“; aktiv auf allen Unterseiten (`aktiv="erinnerungen"`). Untertabs `ErinnerungenNav` (Props `aktiv`, `zeigeEinstellungen`, `zeigeVorschau`): „Einstellungen je Bereich“ (`erinnerung.einstellen`), „Versandprotokoll“, „Mail-Vorschau“ (`mail.vorschau` und `mailModus() === 'vorschau'`); bei nur einem Tab (SIF) keine Tab-Zeile. Alle Rollen im Benutzermenü „Benachrichtigungen“ → `/einstellungen/benachrichtigungen` (bei `benachrichtigung.eigene`).

Abnahme: US-39 im Demo-Modus; ohne JavaScript speicherbar; 360 px und 1280 px ohne horizontales Scrollen; Navigation je Rolle wie oben (VER, PRF, MA ohne „Erinnerungen“).

### FE-19 Benachrichtigungen und Abmeldeseite (Design zuerst)

Dateien: `src/app/einstellungen/benachrichtigungen/page.tsx`, `src/app/abmelden/page.tsx`, `src/app/abmelden/not-found.tsx` (ungültiger Link), `src/components/{BenachrichtigungKarte,AbmeldenForm,BereichsRegelnListe}.tsx`, `src/components/OeffentlicheKopfleiste.tsx` (Prop `anmeldenHref?: string | null`, `null` = kein „Anmelden“; QR-Seite unverändert).

- `/einstellungen/benachrichtigungen`: `erfordereSitzung('benachrichtigung.eigene')`, `holeEigeneBenachrichtigungen()`; Karte der einen Mailart: Pflicht → Begründung, kein Schalter; abbestellbar → Status „Aktiv“/„Abbestellt“ und Button (`benachrichtigungSetzen`, Felder `art`, `abgemeldet` = `ja`/`nein`); E-Mail-Adresse anzeigen mit Satz „Adresse ändern: über den Admin.“; `bereichsRegeln` als Liste (nur wenn nicht leer).
- `/abmelden?t=`: ohne Sitzung; `holeAbmeldeSeite(t)`; `null` → `notFound()` → `abmelden/not-found.tsx`: „Dieser Link ist nicht gültig.“ (HTTP 404, Leer-Plakette „!“, Link „Anmelden“ → `/login?next=/einstellungen/benachrichtigungen`, Kopfleiste ohne „Anmelden“); sonst Satz mit Art und Betrieb, Button „Abbestellen“ bzw. „Wieder erhalten“ (`mailAbmeldenPerToken`, Felder `t`, `aktion`), danach Bestätigung. `generateMetadata`: `robots: { index: false, follow: false }`. Header wie QR-Seite ohne Sitzung (nur Wortmarke).

Abnahme: US-40 im Demo-Modus (Abmelde-Link aus der Mail-Vorschau öffnen); GET der Seite ändert nichts; ohne JavaScript nutzbar; Touch-Ziele ≥ 48 px.

### FE-20 Versandprotokoll (Design zuerst)

Dateien: `src/app/erinnerungen/protokoll/page.tsx`, `src/components/{ProtokollFilterLeiste,ProtokollTabelle,VersandStatusBadge}.tsx`.

- `erfordereSitzung('erinnerung.protokoll')`; `searchParams` → `protokollFilterSchema.safeParse` (ungültig → Defaults); `listeMailProtokoll(filter)`; Filter als GET-Formular (stehen in der URL); Bereichsauswahl aus `listeBereiche()`; Tabelle/Karten nach Design; Posten als `<details>`; MA-Zeile „Mitarbeiter/in“ ohne Posten; `VersandStatusBadge` (Props `{ status: VersandStatus }`, Text aus `VERSAND_STATUS_LABEL`); Fehlercode-Text aus `MAIL_FEHLER_LABEL`; Paginierung über `seite`; „Letzter Lauf“ oben. Keine Spalte, Sortierung oder Filter nach Person.

Untertabs über `ErinnerungenNav` (FE-18a, `aktiv="protokoll"`). „Letzter Lauf“ kennt auch `teilweise` (§9.1 `LAUF_STATUS`). Kennzeichen „in Summe genannt“ je Posten: noch offen (R-I3-1, §8.0).

Abnahme: US-41 im Demo-Modus (Seed-Daten BE-25); VER/PRF/MA → 404.

### FE-21 Mail-Vorschau (Design zuerst)

Dateien: `src/app/admin/mails/page.tsx`, `src/components/{MailVorschauListe,MailVorschauRahmen,ErinnerungslaufForm}.tsx`. Importiert `VersandStatusBadge` (FE-20).

- `erfordereSitzung('mail.vorschau')`; `holeMailVorschau()` (liefert `notFound()` außerhalb Modus `vorschau`); Formular „Erinnerungslauf jetzt ausführen“ (`erinnerungslaufStarten`, Feld `heute` nur bei `datumWaehlbar`); Liste; Auswahl per `?mail={id}`; `MailVorschauRahmen` rendert `html` in `<iframe sandbox="" srcDoc=…>` (kein `allow-scripts`, kein `allow-same-origin`) und `text` in `<pre>`; Kopfzeilen-Box mit An, Betreff, List-Unsubscribe (als Text, nicht als Link).

- Untertabs über `ErinnerungenNav` (`aktiv="vorschau"`). Im Supabase-Modus (Modus `vorschau` bei `NODE_ENV ≠ production` ohne Resend-Variablen) ist der Lauf ein **Trockenlauf** (F-33): nichts im Protokoll, beliebig wiederholbar, nur Organisation der Sitzung.

Abnahme: US-42 (Vorschau-Teil) im Demo-Modus: Lauf mit Datum Mo 30.11.2026 erzeugt Mails für VER, SIF, ADM (falls eskaliert), Prüfer und Jonas; erneuter Lauf meldet „Keine neuen Mails (bereits erinnert)“. Supabase-Modus: wiederholter Lauf zeigt erneut dieselben Mails, Protokoll bleibt leer (mit G-5 prüfen).

### QA-4

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (a) ohne Env, (b) mit Dummy-Supabase-Env und ohne Resend-Variablen (Modus `vorschau` in Entwicklung, `aus` mit `NODE_ENV=production`). Demo-Durchlauf: QR-Seite L-001 abgemeldet ohne „Anmelden und übernehmen“, L-002 mit; ADM stellt Produktion um und setzt zurück; ADM führt Lauf am 30.11.2026 aus → Vorschau zeigt je Empfänger eine Mail, keine Personennamen, Frist-Zeilen mit Quelle und Stufe, Entwurfshinweis; zweiter Lauf → keine neuen Mails; Prüfer bestellt die Wochenübersicht über den Link der Vorschau ab und wieder an; SIF filtert Protokoll auf „Probleme“; VER sieht kein Protokoll. `curl` gegen `/api/cron/erinnerungen` ohne/mit falschem/richtigem Bearer (lokal mit gesetztem `CRON_SECRET`). Supabase-Durchlauf, `supabase test db` und echter Resend-Versand nur mit lokaler Supabase bzw. Testkonto, sonst als offen melden (G-5/G-6).

---

## 9. TypeScript-Vertrag Inkrement I3

Verbindlich für BE und FE. Ergänzt §3, §5, §7. „GEÄNDERT“ ersetzt die bisherige Definition vollständig; nicht Aufgeführtes gilt unverändert.

### 9.1 `src/domain/types.ts`

```ts
// Vertrag Inkrement I3 – siehe docs/backlog.md §9.1 (ergänzt §3.1, §5.1, §7.1)

// ---------- Ereignisse und Aktionen ----------

// GEÄNDERT: + erinnerung_einstellung_gespeichert (F-42)
export const EREIGNIS_TYPEN = [
  'geraet_angelegt',
  'frist_freigegeben',
  'nachweis_erfasst',
  'pruefer_zugewiesen',
  'gbu_dokument_gesetzt',
  'geraet_verschoben',
  'betriebsstatus_geaendert',
  'anlass_erfasst',
  'anlass_aufgehoben',
  'mangel_erfasst',
  'mangel_kenntnis',
  'mangel_behoben',
  'bereich_gespeichert',
  'mitglied_gespeichert',
  'zuordnung_geaendert',
  'etikett_erneuert',
  'erinnerung_einstellung_gespeichert',
] as const;
export type EreignisTyp = (typeof EREIGNIS_TYPEN)[number];

// GEÄNDERT: + erinnerung_einstellung_gespeichert: 'Erinnerungen eingestellt' (übrige Einträge unverändert)
export const EREIGNIS_LABEL: Record<EreignisTyp, string>;

// GEÄNDERT: + vier Aktionen
export const AKTIONEN = [
  'geraet.lesen',
  'geraet.anlegen',
  'geraet.bearbeiten',
  'frist.freigeben',
  'nachweis.lesen',
  'nachweis.erfassen',
  'pruefaufgaben.lesen',
  'pruefer.zuweisen',
  'anlass.erfassen',
  'mangel.lesen',
  'mangel.erfassen',
  'mangel.bearbeiten',
  'verlauf.lesen',
  'katalog.lesen',
  'katalog.freigeben',
  'bereich.verwalten',
  'mitglied.verwalten',
  'meine_geraete.lesen',
  'geraet.suchen',
  'geraet.uebernehmen',
  'geraet.zuordnen',
  'uebernahmen.lesen',
  'etikett.verwalten',
  'mitarbeiter.einladen',
  'erinnerung.einstellen', // I3: Staffel, Eskalation, Empfänger je Bereich (F-39)
  'erinnerung.protokoll', // I3: Versandprotokoll (F-41)
  'mail.vorschau', // I3: /admin/mails, nur Mail-Modus 'vorschau' (F-37)
  'benachrichtigung.eigene', // I3: eigene Mails ansehen, abbestellbare ab-/anbestellen (F-40)
] as const;
export type Aktion = (typeof AKTIONEN)[number];

// ---------- Erinnerungen: Einstellungen (F-31, F-32, F-39) ----------

export const ERINNERUNG_STAFFEL_STANDARD: readonly number[] = [90, 60, 30];
export const STAFFEL_MAX_WERTE = 3;
export const STAFFEL_MAX_TAGE = 365;
export const ESKALATION_MAX_TAGE = 90;

export const ESKALATIONS_EBENEN = ['verantwortlicher', 'sifa', 'admin'] as const;
export type EskalationsEbene = (typeof ESKALATIONS_EBENEN)[number];

export const ESKALATION_STANDARD: Readonly<Record<EskalationsEbene, number>> = { verantwortlicher: 0, sifa: 7, admin: 14 };

export const ESKALATIONS_EBENE_LABEL: Record<EskalationsEbene, string> = {
  verantwortlicher: 'Verantwortliche des Bereichs',
  sifa: 'Sifa',
  admin: 'Admin/Geschäftsführung',
};

export interface ErinnerungEinstellung {
  organisationId: Id;
  bereichId: Id;
  staffelTage: number[]; // 1–3 Werte, je 1–365, verschieden, absteigend
  eskalationTage: Record<EskalationsEbene, number>; // 0 ≤ verantwortlicher ≤ sifa ≤ admin ≤ 90
  sifaInKopie: boolean;
  sifaEmpfaengerIds: Id[] | null; // Benutzer-IDs; null = alle aktiven SIF
  adminEmpfaengerIds: Id[] | null; // Benutzer-IDs; null = alle aktiven ADM
  standard: boolean; // true = keine gespeicherte Zeile oder Werte = Standard
  geaendertVon: Id | null;
  geaendertVonName: string | null;
  geaendertAm: IsoDateTime | null;
}

/** Stufe einer Fristerinnerung. Code: 'v{tage}' bzw. 'e_{ebene}' (stufeCode). */
export type ErinnerungStufe = { art: 'vorlauf'; tage: number } | { art: 'eskalation'; ebene: EskalationsEbene };

// ---------- Erinnerungen: Mails und Posten (F-30, F-33, F-38) ----------

export const MAIL_ARTEN = ['frist_digest', 'pruefer_woche', 'ma_hinweis'] as const;
export type MailArt = (typeof MAIL_ARTEN)[number];

export const MAIL_ART_LABEL: Record<MailArt, string> = {
  frist_digest: 'Fristen-Erinnerung',
  pruefer_woche: 'Wochenübersicht für Prüfer',
  ma_hinweis: 'Hinweis „Nicht verwenden“',
};

export const MAIL_ART_BESCHREIBUNG: Record<MailArt, string> = {
  frist_digest: 'Vorlauf vor Fälligkeiten und Eskalation überfälliger Prüfungen in Ihren Bereichen.',
  pruefer_woche: 'Montags eine Übersicht der Ihnen zugewiesenen fälligen Prüfungen.',
  ma_hinweis: 'Nachricht, wenn ein Gerät, das Sie haben, nicht mehr verwendet werden darf.',
};

export const ABBESTELLBARE_MAIL_ARTEN = ['pruefer_woche', 'ma_hinweis'] as const;
export type AbbestellbareMailArt = (typeof ABBESTELLBARE_MAIL_ARTEN)[number];

/** F-30: Rollen sind je Organisation exklusiv → genau eine Mailart je Mitgliedschaft. */
export const MAIL_ART_FUER_ROLLE: Record<Rolle, MailArt> = {
  admin: 'frist_digest',
  sifa: 'frist_digest',
  verantwortlicher: 'frist_digest',
  pruefer: 'pruefer_woche',
  mitarbeiter: 'ma_hinweis',
};

export const PFLICHTMAIL_BEGRUENDUNG =
  'Diese Erinnerung gehört zur Fristenüberwachung Ihres Betriebs (§ 3 Abs. 6, § 14 BetrSichV) und kann nicht abbestellt werden. Empfänger und Zeitpunkte legt der Admin je Bereich fest.';

export const POSTEN_ARTEN = ['frist', 'pruefer_woche', 'ma_hinweis'] as const;
export type PostenArt = (typeof POSTEN_ARTEN)[number];

export const POSTEN_ROLLEN = ['zustaendig', 'kopie'] as const;
export type PostenRolle = (typeof POSTEN_ROLLEN)[number];

export const POSTEN_ROLLE_LABEL: Record<PostenRolle, string> = {
  zustaendig: 'Sie sind zuständig',
  kopie: 'Zur Kenntnis',
};

/** Gruppen der Sammelmail; Reihenfolge = Dringlichkeit absteigend (F-38). */
export const DRINGLICHKEITEN = ['nicht_verwenden', 'ueberfaellig', 'heute_faellig', 'bald_faellig', 'vorlauf', 'ohne_termin'] as const;
export type Dringlichkeit = (typeof DRINGLICHKEITEN)[number];

export const DRINGLICHKEIT_LABEL: Record<Dringlichkeit, string> = {
  nicht_verwenden: 'Nicht verwenden',
  ueberfaellig: 'Überfällig',
  heute_faellig: 'Heute fällig',
  bald_faellig: 'In den nächsten 30 Tagen fällig',
  vorlauf: 'Vorlauf',
  ohne_termin: 'Ohne Termin',
};

// GEÄNDERT (BE-24b): 100 → 50. Kappung über kappePosten() (§9.4); gekappte Posten werden mit inSumme gebucht (F-33).
export const MAIL_MAX_POSTEN = 50;

// ---------- Erinnerungen: Versand und Protokoll (F-36, F-41) ----------

export const VERSAND_STATUS = ['vorbereitet', 'versendet', 'zugestellt', 'fehler', 'bounce', 'beschwerde', 'vorschau'] as const;
export type VersandStatus = (typeof VERSAND_STATUS)[number];

export const VERSAND_STATUS_LABEL: Record<VersandStatus, string> = {
  vorbereitet: 'In Vorbereitung',
  versendet: 'Versendet',
  zugestellt: 'Zugestellt',
  fehler: 'Fehler – nächster Werktag erneut',
  bounce: 'Nicht zustellbar – E-Mail-Adresse prüfen',
  beschwerde: 'Als Spam gemeldet',
  vorschau: 'Nur Vorschau, nicht versendet',
};

/** GEÄNDERT: F-33 – Posten dieser Versände gelten als gesendet (Supabase-Modus). `vorschau` zählt NICHT
 *  (Vorschau im Supabase-Modus = Trockenlauf ohne Datensätze). */
export const VERSAND_ERFOLGREICH: readonly VersandStatus[] = ['versendet', 'zugestellt', 'bounce', 'beschwerde'];
/** NEU: F-33 – nur Demo-Modus, dort ersetzt die Vorschau den Versand. */
export const VERSAND_ERFOLGREICH_DEMO: readonly VersandStatus[] = [...VERSAND_ERFOLGREICH, 'vorschau'];
/** F-41: Filter „Probleme“; MA-Hinweise zeigen nur dann den Namen. */
export const VERSAND_PROBLEME: readonly VersandStatus[] = ['fehler', 'bounce', 'beschwerde'];

export const VERSAND_MAX_VERSUCHE = 3;
export const MA_HINWEIS_AUFBEWAHRUNG_TAGE = 90;

// GEÄNDERT: + 'abgebrochen' (F-36: vorbereitet in einem abgebrochenen Lauf), Label 'Erinnerungslauf abgebrochen'
export const MAIL_FEHLER_CODES = ['netzwerk', 'rate_limit', 'anbieter_fehler', 'abgelehnt', 'ungueltige_adresse', 'konfiguration', 'abgebrochen'] as const;
export type MailFehlerCode = (typeof MAIL_FEHLER_CODES)[number];

export const MAIL_FEHLER_LABEL: Record<MailFehlerCode, string> = {
  netzwerk: 'Versanddienst nicht erreichbar',
  rate_limit: 'Versanddienst ausgelastet',
  anbieter_fehler: 'Fehler beim Versanddienst',
  abgelehnt: 'Vom Versanddienst abgelehnt',
  ungueltige_adresse: 'E-Mail-Adresse ungültig',
  konfiguration: 'Mailversand falsch eingerichtet',
  abgebrochen: 'Erinnerungslauf abgebrochen',
};

export interface MailVersand {
  id: Id;
  organisationId: Id;
  laufId: Id;
  laufDatum: IsoDate;
  art: MailArt;
  empfaengerBenutzerId: Id | null; // null nach Pseudonymisierung (nur ma_hinweis)
  status: VersandStatus;
  versuche: number; // 0–3
  anbieterId: string | null;
  fehlerCode: MailFehlerCode | null;
  postenAnzahl: number;
  erstelltAm: IsoDateTime;
  versendetAm: IsoDateTime | null;
  statusAm: IsoDateTime;
  // bewusst KEIN Betreff, KEIN Inhalt, KEINE E-Mail-Adresse (F-41)
}

export interface ErinnerungPosten {
  id: Id;
  organisationId: Id;
  versandId: Id;
  schluessel: string; // F-33
  art: PostenArt;
  stufe: string; // 'v90' | 'e_sifa' | … | 'woche' | 'nicht_verwenden'
  geraetId: Id;
  geraetPruefartId: Id | null; // null bei ma_hinweis
  bereichId: Id;
  bezugDatum: IsoDate | null; // frist: faelligAm; pruefer_woche: Montag der ISO-Woche; ma_hinweis: null
  rolle: PostenRolle;
  empfaengerBenutzerId: Id | null; // null nach Pseudonymisierung (nur ma_hinweis)
  inSumme: boolean; // NEU (F-33): wegen MAIL_MAX_POSTEN nicht einzeln gezeigt, nur in Summe genannt; gilt trotzdem als erinnert
  erstelltAm: IsoDateTime;
}

/** NEU: Kennzeichen im Versandprotokoll für Posten mit inSumme (F-33). Anzeige noch offen (R-I3-1, §8.0). */
export const POSTEN_IN_SUMME_LABEL = 'in Summe genannt';

export const LAUF_AUSLOESER = ['vercel_cron', 'pg_cron', 'manuell'] as const;
export type LaufAusloeser = (typeof LAUF_AUSLOESER)[number];

/** GEÄNDERT (F-36): + 'teilweise' = Zeitbudget erschöpft, der nächste Auslöser (05:20 UTC) setzt fort. */
export const LAUF_STATUS = ['laeuft', 'fertig', 'teilweise', 'fehler'] as const;
export type LaufStatus = (typeof LAUF_STATUS)[number];

export interface ErinnerungLauf {
  id: Id;
  laufDatum: IsoDate;
  ausloeser: LaufAusloeser;
  status: LaufStatus;
  gestartetAm: IsoDateTime;
  beendetAm: IsoDateTime | null;
}

/** F-37. */
export type MailModus = 'resend' | 'vorschau' | 'aus';

// ---------- Erinnerungen: Lesemodelle für die UI ----------

export interface ErinnerungEinstellungAnsicht {
  bereich: Bereich;
  einstellung: ErinnerungEinstellung; // bei fehlender Zeile standardEinstellung(), standard = true
  verantwortliche: PersonOption[]; // aktive VER des Bereichs (immer zuständig)
  sifaOptionen: PersonOption[]; // aktive SIF der Organisation, alphabetisch
  adminOptionen: PersonOption[]; // aktive ADM der Organisation, alphabetisch
  warnungen: string[]; // z. B. 'Kein aktiver Verantwortlicher – Erinnerungen gehen an die Sifa.'
}

export interface EigeneBenachrichtigung {
  art: MailArt;
  label: string; // MAIL_ART_LABEL
  beschreibung: string; // MAIL_ART_BESCHREIBUNG
  abbestellbar: boolean;
  abgemeldet: boolean; // immer false bei Pflicht
  pflichtBegruendung: string | null; // PFLICHTMAIL_BEGRUENDUNG bei frist_digest
}

export interface BereichsRegel {
  bereichName: string;
  staffelTage: number[];
  eskalationTage: Record<EskalationsEbene, number>;
  sifaInKopie: boolean;
  standard: boolean;
}

export interface EigeneBenachrichtigungen {
  organisationName: string;
  email: string;
  rolle: Rolle;
  benachrichtigung: EigeneBenachrichtigung; // genau eine (MAIL_ART_FUER_ROLLE)
  bereichsRegeln: BereichsRegel[]; // ADM/SIF alle Bereiche, VER eigene, PRF/MA []
  mailModus: MailModus;
}

export interface ProtokollFilter {
  von?: IsoDate; // Default heute − 30
  bis?: IsoDate; // Default heute
  status?: VersandStatus | 'probleme';
  art?: MailArt;
  bereichId?: Id;
  seite?: number; // ab 1
}

export const PROTOKOLL_PRO_SEITE = 50;

export interface ProtokollPosten {
  geraetId: Id;
  geraetBezeichnung: string;
  inventarnummer: string | null;
  bereichName: string;
  pruefartBezeichnung: string | null;
  stufe: string;
  stufeLabel: string; // stufeLabel()
  faelligAm: IsoDate | null; // bezugDatum bei art 'frist'
  rolle: PostenRolle;
}

export interface ProtokollEintrag {
  versandId: Id;
  laufDatum: IsoDate;
  art: MailArt;
  status: VersandStatus;
  statusAm: IsoDateTime;
  versuche: number;
  fehlerCode: MailFehlerCode | null;
  /** ma_hinweis: null außer bei Status in VERSAND_PROBLEME; null auch nach Pseudonymisierung oder unbekannter Person. */
  empfaenger: { name: string; rolle: Rolle } | null;
  postenAnzahl: number;
  posten: ProtokollPosten[]; // ma_hinweis: immer []
}

export interface ProtokollSeite {
  eintraege: ProtokollEintrag[]; // neueste zuerst (laufDatum, erstelltAm)
  gesamt: number;
  seite: number;
  proSeite: number;
  filter: Required<Pick<ProtokollFilter, 'von' | 'bis'>> & Omit<ProtokollFilter, 'von' | 'bis'>; // wirksame Werte
  letzterLauf: { laufDatum: IsoDate; status: LaufStatus; beendetAm: IsoDateTime | null } | null;
  mailModus: MailModus;
}

export interface VorschauMail {
  id: Id;
  erstelltAm: IsoDateTime;
  laufDatum: IsoDate;
  organisationId: Id; // NEU: Filter der Vorschau (nicht der Name – Namen sind nicht eindeutig)
  organisationName: string;
  art: MailArt;
  an: string; // E-Mail-Adresse (nur im Prozessspeicher, nie in der DB)
  betreff: string;
  text: string;
  html: string;
  listUnsubscribe: string | null;
}

export interface MailVorschauSeite {
  mails: VorschauMail[]; // neueste zuerst; FE zeigt nur Mails der aktuellen Organisation (BE filtert)
  heute: IsoDate;
  datumWaehlbar: boolean; // nur Demo-Modus
}

export interface AbmeldeSeite {
  token: string;
  organisationName: string;
  art: AbbestellbareMailArt;
  artLabel: string;
  abgemeldet: boolean;
}
```

### 9.2 `src/domain/schemas.ts` (Ergänzungen)

```ts
import {
  ABBESTELLBARE_MAIL_ARTEN, ESKALATION_MAX_TAGE, MAIL_ARTEN, STAFFEL_MAX_TAGE, STAFFEL_MAX_WERTE, VERSAND_STATUS,
} from './types';

const tage = (min: number, max: number) =>
  z.coerce.number({ error: 'Bitte eine ganze Zahl angeben.' }).int().min(min, `Mindestens ${min}.`).max(max, `Höchstens ${max}.`);
const idListe = z.array(z.string().min(1)).default([]);

/** Action liest staffel/sifaEmpfaenger/adminEmpfaenger mit formData.getAll() und entfernt leere Werte vorher. */
export const erinnerungEinstellungSchema = z
  .object({
    bereichId: z.string().min(1),
    staffel: z
      .array(tage(1, STAFFEL_MAX_TAGE))
      .min(1, 'Mindestens ein Vorlauf.')
      .max(STAFFEL_MAX_WERTE, `Höchstens ${STAFFEL_MAX_WERTE} Werte.`)
      .refine((a) => new Set(a).size === a.length, 'Jeder Wert nur einmal.')
      .transform((a) => [...a].sort((x, y) => y - x)),
    eskalationVerantwortlicher: tage(0, ESKALATION_MAX_TAGE),
    eskalationSifa: tage(0, ESKALATION_MAX_TAGE),
    eskalationAdmin: tage(0, ESKALATION_MAX_TAGE),
    sifaInKopie: z.preprocess((v) => v === 'on', z.boolean()),
    sifaAuswahl: z.enum(['alle', 'auswahl']),
    sifaEmpfaenger: idListe,
    adminAuswahl: z.enum(['alle', 'auswahl']),
    adminEmpfaenger: idListe,
  })
  .refine((v) => v.eskalationVerantwortlicher <= v.eskalationSifa, {
    message: 'Sifa frühestens am Tag der Verantwortlichen.',
    path: ['eskalationSifa'],
  })
  .refine((v) => v.eskalationSifa <= v.eskalationAdmin, {
    message: 'Admin frühestens am Tag der Sifa.',
    path: ['eskalationAdmin'],
  })
  .refine((v) => v.sifaAuswahl === 'alle' || v.sifaEmpfaenger.length > 0, {
    message: 'Mindestens eine Sifa auswählen oder „alle“ wählen.',
    path: ['sifaEmpfaenger'],
  })
  .refine((v) => v.adminAuswahl === 'alle' || v.adminEmpfaenger.length > 0, {
    message: 'Mindestens einen Admin auswählen oder „alle“ wählen.',
    path: ['adminEmpfaenger'],
  });
export type ErinnerungEinstellungEingabe = z.infer<typeof erinnerungEinstellungSchema>;

export const bereichIdSchema = z.object({ bereichId: z.string().min(1) });

export const benachrichtigungSchema = z.object({
  art: z.enum(ABBESTELLBARE_MAIL_ARTEN),
  abgemeldet: z.enum(['ja', 'nein']).transform((v) => v === 'ja'),
});

export const abmeldenTokenSchema = z.object({
  t: z.string().min(20).max(500),
  aktion: z.enum(['abmelden', 'anmelden']),
});

export const erinnerungslaufSchema = z.object({
  heute: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? null : v), z.iso.date().nullable()).default(null),
});

/** Für searchParams von /erinnerungen/protokoll; ungültige Werte → safeParse-Fehler → Defaults. */
export const protokollFilterSchema = z.object({
  von: z.iso.date().optional(),
  bis: z.iso.date().optional(),
  status: z.enum([...VERSAND_STATUS, 'probleme']).optional(),
  art: z.enum(MAIL_ARTEN).optional(),
  bereich: z.string().min(1).optional(), // → ProtokollFilter.bereichId
  seite: z.coerce.number().int().min(1).max(1000).optional(),
});
```

### 9.3 `src/domain/rechte.ts` (Ergänzungen)

```ts
// RECHTE – GEÄNDERT: vier Einträge ergänzt
//   'erinnerung.einstellen': ['admin'],
//   'erinnerung.protokoll': ['admin', 'sifa'],
//   'mail.vorschau': ['admin'],
//   'benachrichtigung.eigene': ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'],

/** F-40: nur die eigene, abbestellbare Mailart der Rolle. */
export function darfAbbestellen(rolle: Rolle, art: MailArt): boolean; // MAIL_ART_FUER_ROLLE[rolle] === art && art ∈ ABBESTELLBARE_MAIL_ARTEN
```

### 9.4 `src/domain/erinnerungen.ts` (neu) und `src/domain/datum.ts` (Ergänzungen)

```ts
// src/domain/datum.ts – Ergänzungen (rein, Kalendertage)
export function wochentag(datum: IsoDate): 1 | 2 | 3 | 4 | 5 | 6 | 7; // ISO: Mo = 1 … So = 7
export function istWerktag(datum: IsoDate): boolean; // Mo–Fr
export function isoWocheMontag(datum: IsoDate): IsoDate;
export function isoKalenderwoche(datum: IsoDate): number; // 1–53
export function addTage(datum: IsoDate, tage: number): IsoDate; // falls nicht vorhanden

// src/domain/erinnerungen.ts
import type {
  AbbestellbareMailArt, Betriebsstatus, Bereich, Dringlichkeit, ErinnerungEinstellung, ErinnerungStufe, FristStatus,
  GeraeteKategorie, Id, IsoDate, MailArt, Nutzung, OeffentlicheFrist, PostenArt, PostenRolle, Rolle, StatusErgebnis,
  VorNutzungGrund,
} from './types';

export function standardEinstellung(organisationId: Id, bereichId: Id): ErinnerungEinstellung; // standard = true
export function istStandard(e: Pick<ErinnerungEinstellung, 'staffelTage' | 'eskalationTage' | 'sifaInKopie' | 'sifaEmpfaengerIds' | 'adminEmpfaengerIds'>): boolean;

export function stufeCode(s: ErinnerungStufe): string; // 'v90' | 'e_verantwortlicher' | 'e_sifa' | 'e_admin'
export function stufeAusCode(code: string): ErinnerungStufe | null;
/** Dringlicher = größer. vorlauf: −tage; e_verantwortlicher 1001, e_sifa 1002, e_admin 1003; 'woche'/'nicht_verwenden' 0. */
export function stufeRang(code: string): number;
/** 'v90' → 'Vorlauf 90 Tage'; 'e_verantwortlicher' → 'Fällig – an Verantwortliche'; 'e_sifa' → 'Eskaliert an Sifa';
 *  'e_admin' → 'Eskaliert an Admin/Geschäftsführung'; 'woche' → 'Wochenübersicht'; 'nicht_verwenden' → 'Hinweis „Nicht verwenden“'. */
export function stufeLabel(code: string): string;

/** F-31/F-32: dringlichste erreichte Stufe oder null. r ≥ 1 → Vorlauf; r ≤ 0 → Eskalation mit u = −r. */
export function faelligeStufe(
  restTage: number,
  e: Pick<ErinnerungEinstellung, 'staffelTage' | 'eskalationTage'>,
): ErinnerungStufe | null;

/** F-38. status 'vor_nutzung_pruefen' → 'nicht_verwenden'; r < 0 → 'ueberfaellig'; 0 → 'heute_faellig';
 *  1–30 → 'bald_faellig'; > 30 → 'vorlauf'; restTage null → 'ohne_termin'. */
export function dringlichkeitAus(status: Pick<StatusErgebnis, 'status' | 'restTage'>): Dringlichkeit;

/** F-35: null, wenn nutzung ≠ 'nicht_verwenden'. */
export function zustandsKennung(e: {
  nutzung: Nutzung;
  betriebsstatus: Betriebsstatus;
  letztesBetriebsstatusEreignisId: Id | null;
  gesamtStatus: FristStatus;
  gesamtStatusGrund: VorNutzungGrund | null;
  fruehestesUeberschrittenesFaelligAm: IsoDate | null;
  aeltesterGefaehrlicherMangelId: Id | null;
  aeltesterOffenerAnlassId: Id | null;
  letzterNichtBestandenNachweisId: Id | null;
}): string | null;

/** F-33 */
export function postenSchluessel(
  p:
    | { art: 'frist'; geraetPruefartId: Id; stufe: string; faelligAm: IsoDate; empfaengerId: Id }
    | { art: 'pruefer_woche'; geraetPruefartId: Id; montag: IsoDate; empfaengerId: Id }
    | { art: 'ma_hinweis'; geraetId: Id; zustandsKennung: string; empfaengerId: Id },
): string;

// ---------- Plan (rein) ----------

export interface PlanMitglied {
  benutzerId: Id;
  name: string; // nur für Protokoll/Tests – NIE im Mailinhalt
  email: string;
  rolle: Rolle;
  bereichIds: Id[]; // nur verantwortlicher
}

export interface PlanPruefart {
  geraetPruefartId: Id;
  geraetId: Id;
  bereichId: Id;
  geraetBezeichnung: string;
  inventarnummer: string | null;
  pruefartBezeichnung: string;
  betriebsstatus: Betriebsstatus;
  status: StatusErgebnis; // F-9 im Kontext
  frist: OeffentlicheFrist | null; // nur freigegebene Frist
  zugewiesenerPrueferId: Id | null;
  katalogEntwurf: boolean; // katalogSchluessel gesetzt und kein freigegebener Eintrag dieses Schlüssels
}

export interface PlanMaGeraet {
  geraetId: Id;
  bereichId: Id;
  bezeichnung: string;
  inventarnummer: string | null;
  kategorie: GeraeteKategorie;
  zugeordnetAn: Id | null; // aktives MA-Mitglied
  uebernommenVon: Id | null; // Benutzer-ID der offenen Übernahme (aktives MA-Mitglied)
  nutzung: Nutzung;
  grundText: string; // 'Überfällig', 'Gefährlicher Mangel offen', 'Außer Betrieb', …
  zustandsKennung: string | null;
}

export interface BisherigerPosten {
  art: PostenArt;
  stufe: string;
  geraetId: Id;
  geraetPruefartId: Id | null;
  bezugDatum: IsoDate | null;
  empfaengerBenutzerId: Id;
  schluessel: string;
}

export interface PlanEingabe {
  heute: IsoDate;
  organisationId: Id;
  bereiche: Pick<Bereich, 'id' | 'name'>[];
  einstellungen: ErinnerungEinstellung[]; // fehlende Bereiche → standardEinstellung
  mitglieder: PlanMitglied[]; // nur aktive
  pruefarten: PlanPruefart[];
  maGeraete: PlanMaGeraet[]; // nur Geräte mit Halter
  abmeldungen: { benutzerId: Id; art: AbbestellbareMailArt }[]; // nur abgemeldet = true
  bisherige: BisherigerPosten[]; // nur Posten mit Versandstatus in VERSAND_ERFOLGREICH
}

export interface PostenPlan {
  schluessel: string;
  art: PostenArt;
  stufe: string;
  rolle: PostenRolle;
  dringlichkeit: Dringlichkeit;
  geraetId: Id;
  geraetPruefartId: Id | null;
  bereichId: Id;
  bereichName: string;
  geraetBezeichnung: string;
  inventarnummer: string | null;
  pruefartBezeichnung: string | null;
  bezugDatum: IsoDate | null;
  faelligAm: IsoDate | null;
  restTage: number | null;
  status: FristStatus | null; // null bei ma_hinweis
  frist: OeffentlicheFrist | null;
  hinweise: string[]; // stufeLabel bei Eskalation, 'Bereich ohne Verantwortlichen', Nutzungsgrund, 'Bitte zurückgeben'
  katalogEntwurf: boolean;
  pfad: string; // relativ: `/geraete/${geraetId}` | '/pruefer' | '/meine-geraete'
}

export interface DigestPlan {
  art: MailArt;
  empfaenger: PlanMitglied;
  posten: PostenPlan[]; // DRINGLICHKEITEN, dann faelligAm (null zuletzt), bereichName, geraetBezeichnung, pruefartBezeichnung
  abbestellbar: boolean;
}

/** F-30 bis F-35. Deterministisch; höchstens ein Digest je Empfänger; Digests nach benutzerId sortiert; ohne Posten kein Digest. */
export function planeErinnerungen(eingabe: PlanEingabe): DigestPlan[];

/** NEU (BE-24b, F-33): die ersten max Posten (Digest-Reihenfolge) einzeln, der Rest nur in Summe; beide gelten als erinnert. */
export function kappePosten<T>(posten: readonly T[], max?: number /* Default MAIL_MAX_POSTEN */): { einzeln: T[]; inSumme: T[] };
```

### 9.5 `src/server/mail/**` (neu)

```ts
// src/server/mail/types.ts
import type { IsoDate, MailArt, MailFehlerCode } from '@/domain/types';

export interface GerenderteMail {
  an: string;
  betreff: string;
  text: string;
  html: string;
  kopfzeilen: Record<string, string>; // z. B. List-Unsubscribe, List-Unsubscribe-Post, X-Readyloop-Art
  idempotenzSchluessel: string; // = MailVersand.id
}

export type MailSendeErgebnis =
  | { ok: true; anbieterId: string }
  | { ok: false; fehlerCode: MailFehlerCode; wiederholbar: boolean };

export interface MailMeta {
  organisationId: Id; // NEU: Vorschau-Filter nach ID
  organisationName: string;
  art: MailArt;
  laufDatum: IsoDate;
}

export interface MailAdapter {
  readonly modus: 'resend' | 'vorschau';
  senden(mail: GerenderteMail, meta: MailMeta): Promise<MailSendeErgebnis>;
}

// src/server/mail/index.ts
export function mailModus(): MailModus; // F-37
export function holeMailAdapter(): MailAdapter | null; // null bei 'aus'
export function siteUrl(): string; // NEXT_PUBLIC_SITE_URL ohne abschließenden '/', Default 'http://localhost:3000'
/** NEU (F-36): Basis-URL für Links in Mails. null im Produktionsmodus (Supabase und NODE_ENV = production) ohne
 *  NEXT_PUBLIC_SITE_URL → Route und Lauf antworten nicht_konfiguriert. Demo und NODE_ENV ≠ production: wie siteUrl(). */
export function mailSiteUrl(): string | null;

// src/server/mail/resend.ts
export function resendAdapter(opt: {
  apiKey: string;
  absender: string;
  antwortAn?: string | null;
  fetchFn?: typeof fetch; // Tests
  timeoutMs?: number; // Default 10_000
}): MailAdapter;

// src/server/mail/vorschau.ts
export const VORSCHAU_MAX = 200;
export function vorschauAdapter(): MailAdapter;
export function listeVorschauMails(organisationId?: Id): VorschauMail[]; // GEÄNDERT: Filter nach ID; neueste zuerst
export function leereVorschau(): void; // nur Tests

// src/server/mail/abmelden.ts
export function abmeldeToken(d: { organisationId: Id; benutzerId: Id; art: AbbestellbareMailArt }): string;
export function pruefeAbmeldeToken(token: string): { organisationId: Id; benutzerId: Id; art: AbbestellbareMailArt } | null;
export function abmeldeSeitenUrl(token: string): string; // `${siteUrl()}/abmelden?t=${token}`
export function oneClickUrl(token: string): string; // `${siteUrl()}/api/mail/abmelden?t=${token}`

// src/server/mail/webhook.ts
export function pruefeSvixSignatur(opt: {
  secret: string; // 'whsec_…'
  id: string; // Kopfzeile svix-id
  zeitstempel: string; // svix-timestamp (Sekunden)
  signatur: string; // svix-signature
  body: string; // roher Body
  jetzt: Date;
}): boolean;
export function webhookStatus(typ: string): 'zugestellt' | 'bounce' | 'beschwerde' | null;

// src/server/mail/vorlagen.ts
export interface MailKontext {
  organisationName: string;
  siteUrl: string;
  laufDatum: IsoDate;
  abmeldung: { seitenUrl: string; oneClickUrl: string } | null; // null bei Pflichtmail
}
export function renderMail(digest: DigestPlan, kontext: MailKontext): Pick<GerenderteMail, 'betreff' | 'text' | 'html' | 'kopfzeilen'>;
export function fristText(frist: OeffentlicheFrist | null): string; // F-38
export function escapeHtml(wert: string): string;
```

### 9.6 `src/server/repo/types.ts` (Ergänzungen)

```ts
// ---------- I3 (§9.6) ----------

/** Rohdaten des Protokolls. Supabase: RPC mail_protokoll (maskiert bereits); Demo: ungefiltert, der Dienst maskiert. */
export interface ProtokollRohdaten {
  versand: (MailVersand & { empfaengerName: string | null; empfaengerRolle: Rolle | null })[];
  posten: ErinnerungPosten[]; // nur zu den gelieferten Versänden, ohne ma_hinweis
  gesamt: number;
  letzterLauf: { laufDatum: IsoDate; status: LaufStatus; beendetAm: IsoDateTime | null } | null;
}

export interface Repository {
  // … bisherige Methoden unverändert, ergänzt um:

  /** Nur gespeicherte Einstellungen. RLS: ADM/SIF alle, VER eigene Bereiche. */
  listeErinnerungEinstellungen(organisationId: Id): Promise<ErinnerungEinstellung[]>;
  /** Upsert je Bereich. Supabase: Trigger stempelt geaendert_* und schreibt das Ereignis (Parameter ereignis ignoriert). */
  speichereErinnerungEinstellung(daten: { einstellung: ErinnerungEinstellung; ereignis: Ereignis }): Promise<void>;
  /** Nur abgemeldete Arten der Person. RLS: nur eigene Zeilen. */
  listeEigeneAbmeldungen(organisationId: Id, benutzerId: Id): Promise<AbbestellbareMailArt[]>;
  setzeEigeneAbmeldung(daten: { organisationId: Id; benutzerId: Id; art: AbbestellbareMailArt; abgemeldet: boolean; jetzt: IsoDateTime }): Promise<void>;
  /** Supabase: RPC mail_protokoll; 42501 für Nicht-ADM/SIF → RepositoryFehler. */
  listeMailProtokoll(organisationId: Id, filter: Required<Pick<ProtokollFilter, 'von' | 'bis'>> & Omit<ProtokollFilter, 'von' | 'bis'>): Promise<ProtokollRohdaten>;
}

/** Alles, was der Lauf für eine Organisation braucht (ein Lesevorgang je Organisation). */
export interface LaufDaten {
  organisation: Organisation;
  bereiche: Bereich[];
  einstellungen: ErinnerungEinstellung[]; // nur gespeicherte
  mitgliedschaften: Mitgliedschaft[]; // alle; der Dienst filtert aktive
  benutzer: Benutzer[];
  katalog: KatalogEintrag[];
  geraete: Geraet[];
  pruefarten: GeraetPruefart[];
  nachweise: Nachweis[];
  anlaesse: Anlass[];
  maengel: Mangel[];
  offeneUebernahmen: Uebernahme[];
  betriebsstatusEreignisse: Pick<Ereignis, 'id' | 'geraetId' | 'zeitpunkt'>[]; // nur typ betriebsstatus_geaendert
  abmeldungen: { benutzerId: Id; art: AbbestellbareMailArt }[]; // nur abgemeldet = true
  bisherigePosten: BisherigerPosten[]; // VERSAND_ERFOLGREICH; frist: bezugDatum ≥ heute − 730; pruefer_woche: ab Montag der Woche; ma_hinweis: alle mit Empfänger
}

/** Ohne Benutzersitzung (F-43). Demo: In-Memory über alle Organisationen. Supabase: Service-Role-Client (system.ts). */
export interface ErinnerungsSystemRepository {
  /** GEÄNDERT (F-36): Organisationen mit mindestens einer aktiven Mitgliedschaft; zuerst die ohne Versand am Datum heute,
   *  dann die übrigen, jeweils nach ID. */
  listeOrganisationIds(heute: IsoDate): Promise<Id[]>;
  holeLaufDaten(organisationId: Id, heute: IsoDate): Promise<LaufDaten>;
  starteLauf(daten: { laufDatum: IsoDate; ausloeser: LaufAusloeser; erzwingen: boolean; jetzt: IsoDateTime }): Promise<
    { ergebnis: 'gestartet'; lauf: ErinnerungLauf } | { ergebnis: 'bereits_gelaufen' } | { ergebnis: 'laeuft' }
  >;
  beendeLauf(daten: { laufId: Id; status: 'fertig' | 'teilweise' | 'fehler'; jetzt: IsoDateTime }): Promise<void>; // GEÄNDERT: + teilweise
  /** Atomar Versand + Posten. false bei Konflikt (Organisation, Empfänger, Datum) – dann nichts geschrieben. */
  reserviereVersand(daten: { versand: MailVersand; posten: ErinnerungPosten[] }): Promise<boolean>;
  setzeVersandStatus(daten: {
    versandId: Id;
    status: VersandStatus;
    versuche: number;
    anbieterId: string | null;
    fehlerCode: MailFehlerCode | null;
    jetzt: IsoDateTime;
  }): Promise<void>;
  /** Webhook. false bei unbekannter Anbieter-ID oder unzulässigem Übergang. */
  setzeStatusPerAnbieterId(daten: { anbieterId: string; status: 'zugestellt' | 'bounce' | 'beschwerde'; jetzt: IsoDateTime }): Promise<boolean>;
  /** Token-Abmeldung ohne Sitzung. null, wenn die Person kein aktives Mitglied mit passender Rolle ist. */
  holeAbmeldeKontext(d: { organisationId: Id; benutzerId: Id; art: AbbestellbareMailArt }): Promise<{ organisationName: string; abgemeldet: boolean } | null>;
  setzeAbmeldungSystem(d: { organisationId: Id; benutzerId: Id; art: AbbestellbareMailArt; abgemeldet: boolean; jetzt: IsoDateTime }): Promise<boolean>;
  /** Demo: Empfänger von ma_hinweis älter als 90 Tage entfernen. Supabase: No-op (pg_cron). */
  pseudonymisiereMaHinweise(jetzt: Date): Promise<void>;
}

// src/server/erinnerungen/system.ts
export async function holeSystemRepository(): Promise<ErinnerungsSystemRepository>; // demo | supabase; sonst Fehler
```

### 9.7 `src/server/data.ts` (Ergänzungen)

```ts
/** F-37. */
export function mailModus(): MailModus;

/** erinnerung.einstellen (sonst notFound()). Je Bereich der Organisation, alphabetisch. */
export async function listeErinnerungEinstellungen(): Promise<ErinnerungEinstellungAnsicht[]>;

/** erinnerung.einstellen (sonst notFound()); null, wenn der Bereich nicht zur Organisation gehört. */
export async function holeErinnerungEinstellung(bereichId: Id): Promise<ErinnerungEinstellungAnsicht | null>;

/** benachrichtigung.eigene. */
export async function holeEigeneBenachrichtigungen(): Promise<EigeneBenachrichtigungen>;

/** erinnerung.protokoll (sonst notFound()). Defaults: von = heute − 30, bis = heute, seite = 1. Maskierung F-41. */
export async function listeMailProtokoll(filter: ProtokollFilter): Promise<ProtokollSeite>;

/** mail.vorschau und mailModus() === 'vorschau' (sonst notFound()). Nur Mails der aktuellen Organisation. */
export async function holeMailVorschau(): Promise<MailVorschauSeite>;

/** Ohne Sitzung, nie Redirect. null bei ungültigem Token oder wenn die Person kein aktives Mitglied mit passender Rolle ist. */
export async function holeAbmeldeSeite(token: string): Promise<AbmeldeSeite | null>;
```

### 9.8 `src/server/actions.ts` (Ergänzungen)

Alle `(prev: ActionState, formData: FormData) => Promise<ActionState>`; Recht + Organisation serverseitig; `feldfehler` mit Formularfeldnamen.

```ts
/** erinnerung.einstellen. Felder: bereichId, staffel (mehrfach, leere ignoriert), eskalationVerantwortlicher, eskalationSifa,
 *  eskalationAdmin, sifaInKopie (checkbox), sifaAuswahl ('alle' | 'auswahl'), sifaEmpfaenger (mehrfach),
 *  adminAuswahl, adminEmpfaenger (mehrfach). Auswahl nur aktive Mitglieder der Rolle (sonst feldfehler).
 *  'alle' speichert null. Erfolg: revalidatePath('/admin/erinnerungen', `/admin/erinnerungen/${bereichId}`),
 *  { status: 'ok', meldung: 'Erinnerungen gespeichert', id: bereichId }. */
export async function erinnerungEinstellungSpeichern(prev: ActionState, formData: FormData): Promise<ActionState>;

/** erinnerung.einstellen. Feld bereichId. Speichert standardEinstellung (Ereignis). { status: 'ok', meldung: 'Auf Standard zurückgesetzt', id }. */
export async function erinnerungEinstellungZuruecksetzen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** benachrichtigung.eigene + darfAbbestellen(rolle, art), sonst { status: 'fehler', meldung: 'Diese Mail kann nicht abbestellt werden.' }.
 *  Felder art, abgemeldet ('ja' | 'nein'). Erfolg: revalidatePath('/einstellungen/benachrichtigungen'),
 *  { status: 'ok', meldung: 'Abbestellt' | 'Wieder bestellt' }. */
export async function benachrichtigungSetzen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** Ohne Sitzung. Felder t, aktion ('abmelden' | 'anmelden'). Ungültig → { status: 'fehler', meldung: 'Dieser Link ist nicht gültig.' }.
 *  Erfolg: { status: 'ok', meldung: 'Sie erhalten diese Mails nicht mehr.' | 'Sie erhalten diese Mails wieder.' }. */
export async function mailAbmeldenPerToken(prev: ActionState, formData: FormData): Promise<ActionState>;

/** mail.vorschau + mailModus() === 'vorschau'. Feld heute (nur Demo-Modus berücksichtigt, sonst heute()).
 *  Lauf mit ausloeser 'manuell', erzwingen = true. Erfolg: revalidatePath('/admin/mails', '/erinnerungen/protokoll'),
 *  { status: 'ok', meldung: 'Lauf ausgeführt: {n} Mails in der Vorschau.' | 'Keine neuen Mails (bereits erinnert).' }. */
export async function erinnerungslaufStarten(prev: ActionState, formData: FormData): Promise<ActionState>;
```

### 9.9 Dienste und Lauf (intern, BE)

```ts
// src/server/erinnerungen/lauf.ts
export interface LaufOptionen {
  heute: IsoDate; // Europe/Berlin, injizierbar
  jetzt: Date;
  ausloeser: LaufAusloeser;
  erzwingen?: boolean; // ignoriert „bereits gelaufen“ und kein_werktag; Idempotenz bleibt
  organisationIds?: Id[]; // manueller Lauf: genau die Organisation der Sitzung; Tests
  trockenlauf?: boolean; // NEU (F-33): kein Lauf-Datensatz, keine Reservierung, kein Status; nur Rendern in den Vorschau-Adapter
  budgetMs?: number; // NEU (F-36): Default LAUF_BUDGET_MS
  uhr?: () => number; // NEU: Default Date.now; Tests
  warte?: (ms: number) => Promise<void>; // Default setTimeout; Tests sofort
}
export const LAUF_BUDGET_MS = 45_000; // NEU (F-36); Route maxDuration 60 s
export const WARTEZEITEN_MS = [1_000, 4_000] as const;
// GEÄNDERT: + 'teilweise' (Budget erschöpft, HTTP 200)
export type LaufErgebnisStatus = 'fertig' | 'teilweise' | 'bereits_gelaufen' | 'laeuft_bereits' | 'kein_werktag' | 'nicht_konfiguriert' | 'fehler';
export interface LaufErgebnis {
  status: LaufErgebnisStatus;
  laufId: Id | null; // null im Trockenlauf
  organisationen: number; // vollständig bearbeitet
  mails: number; // erfolgreich (inkl. vorschau)
  fehler: number; // Versände mit Status fehler + Organisationen mit Lesefehler
}
export async function fuehreErinnerungslaufAus(
  repo: ErinnerungsSystemRepository,
  adapter: MailAdapter | null,
  opt: LaufOptionen,
): Promise<LaufErgebnis>;

// src/server/erinnerungen/laufdaten.ts
export function planEingabeAus(daten: LaufDaten, heute: IsoDate): PlanEingabe;

// src/server/erinnerungen/system.ts – NEU
/** F-33: true im Supabase-Modus mit Vorschau-Adapter (Trockenlauf); im Demo-Modus false. */
export function istTrockenlauf(adapter: MailAdapter | null): boolean;

// src/server/erinnerungen/routen.ts – NEU (Logik der Routen ohne Next-Abhängigkeit)
export const CRON_SECRET_MIN_LAENGE = 32;
export function bearerGueltig(kopfzeile: string | null, secret: string): boolean; // SHA-256 beider Seiten, timingSafeEqual
export function ausloeserAus(request: Request): Promise<LaufAusloeser>;
export function heuteFuerLauf(url: URL, jetzt: Date): string;
export function cronErinnerungen(request: Request): Promise<Response>;
export function oneClickAbmelden(request: Request): Promise<Response>;
export function resendWebhook(request: Request): Promise<Response>; // Body > 256 KB → 413

// src/server/dienste-erinnerungen.ts (Muster wie übrige Dienste: (sitzung, repo, …))
export async function listeErinnerungEinstellungen(sitzung: Sitzung, repo: Repository): Promise<ErinnerungEinstellungAnsicht[]>;
export async function holeErinnerungEinstellung(sitzung: Sitzung, repo: Repository, bereichId: Id): Promise<ErinnerungEinstellungAnsicht | null>;
export async function speichereErinnerungEinstellung(sitzung: Sitzung, repo: Repository, eingabe: ErinnerungEinstellungEingabe | 'standard', bereichId: Id, jetzt: Date): Promise<ActionState>;
export async function holeEigeneBenachrichtigungen(sitzung: Sitzung, repo: Repository, modus: MailModus): Promise<EigeneBenachrichtigungen>;
export async function setzeBenachrichtigung(sitzung: Sitzung, repo: Repository, art: AbbestellbareMailArt, abgemeldet: boolean, jetzt: Date): Promise<ActionState>;
export async function listeMailProtokoll(sitzung: Sitzung, repo: Repository, heute: IsoDate, filter: ProtokollFilter, modus: MailModus): Promise<ProtokollSeite>;
export async function holeAbmeldeSeite(system: ErinnerungsSystemRepository, token: string): Promise<AbmeldeSeite | null>;
export async function abmeldenPerToken(system: ErinnerungsSystemRepository, token: string, abgemeldet: boolean, jetzt: Date): Promise<ActionState>;
```

### 9.10 Routen I3

| Route | Besitzer | Zugriff |
|---|---|---|
| `GET`/`POST /api/cron/erinnerungen` | BE (BE-26) | `Authorization: Bearer {CRON_SECRET}` (zeitkonstant); 503 ohne Secret oder Secret < 32 Zeichen; 401 falsch; danach 503 bei Modus `aus` oder fehlender `NEXT_PUBLIC_SITE_URL` im Produktionsmodus; 200 `LaufErgebnis` (`fertig`, `teilweise`, `bereits_gelaufen`, `laeuft_bereits`, `kein_werktag`), 500 bei `fehler`. Zeitpläne `0 5 * * 1-5` und `20 5 * * 1-5` UTC (Vercel und `pg_cron`). Vorschau-Adapter im Supabase-Modus → Trockenlauf. Auslöser: Kopfzeile `user-agent` enthält `vercel-cron` → `vercel_cron`, Body `{"ausloeser":"pg_cron"}` → `pg_cron`, sonst `manuell`. `?heute=` nur Demo oder `NODE_ENV ≠ production` |
| `POST /api/mail/abmelden?t=` | BE (BE-26) | öffentlich, One-Click (RFC 8058); 200 / 400; GET → 405 |
| `POST /api/mail/webhook` | BE (BE-26) | öffentlich, Svix-Signatur mit `RESEND_WEBHOOK_SECRET` (fehlt → 503); 401 bei falscher Signatur; 200 sonst |
| `/admin/erinnerungen` | FE (FE-18a) | `erinnerung.einstellen` |
| `/admin/erinnerungen/[bereichId]` | FE (FE-18b) | `erinnerung.einstellen` |
| `/einstellungen/benachrichtigungen` | FE (FE-19) | `benachrichtigung.eigene` |
| `/abmelden?t=` | FE (FE-19) | öffentlich; Kopfzeilen wie `/g/*` (Middleware, BE-26); ungültiger Token → `abmelden/not-found.tsx` (404) |
| `/erinnerungen/protokoll` | FE (FE-20) | `erinnerung.protokoll` |
| `/admin/mails` | FE (FE-21) | `mail.vorschau` + Modus `vorschau` |
| `/g/[token]` | FE (FE-17) | unverändert öffentlich; nur Knopf-Logik (US-43) |

### 9.11 Umgebungsvariablen I3

| Variable | Pflicht für | Hinweis |
|---|---|---|
| `CRON_SECRET` | Cron-Route | ≥ 32 Zeichen (kürzer → 503 `nicht_konfiguriert`); Vercel sendet es selbst als Bearer; gleicher Wert im Vault-Secret `readyloop_cron_secret` |
| `RESEND_API_KEY`, `MAIL_ABSENDER` | Modus `resend` | Absender mit verifizierter Domain (G-6) |
| `MAIL_ANTWORT_AN` | optional | `reply_to` |
| `MAIL_ABMELDE_SECRET` | Modus `resend` | ≥ 32 Zeichen; Wechsel macht alte Abmeldelinks ungültig |
| `RESEND_WEBHOOK_SECRET` | Webhook | `whsec_…` |
| `SUPABASE_SERVICE_ROLE_KEY` | Lauf/Abmelden/Webhook im Modus supabase | bereits vorhanden (Einladungen); Nutzung nach F-43 |
| `NEXT_PUBLIC_SITE_URL` | Links in Mails | bereits vorhanden; **Pflicht in Produktion** (Supabase und `NODE_ENV = production`): fehlt sie, verweigert der Lauf mit 503 `nicht_konfiguriert`; Demo/Entwicklung Default `http://localhost:3000` |

## 10. Inkrement I3K – Kompakte Mitarbeiter-Ansicht – Pakete

Fachregeln F-44 bis F-48, User Stories US-44 bis US-46, offene Fragen Q-61 bis Q-66: `docs/requirements.md` §3d. Vertrag: §11 unten. Entscheidungen Max 25.11.2026, Reihenfolge Max 01.12.2026 (I3K zuerst).

**Nicht in I3K:** Änderungen an Rechten, RLS, Migrationen, RPCs, `data.ts`, `actions.ts`, Mails, Büro-Ansichten (Geräteliste, Geräteakte, Prüfer-Ansicht), Etiketten, Seite „Mangel melden“. Keine neue Abhängigkeit.

### Code-Stand (geprüft 01.12.2026)

| Thema | Befund | Folge |
|---|---|---|
| Daten für die drei Aussagen | `GeraetStatusKern` (`src/domain/types.ts`) hat `nutzung`, `gesamtStatus`, `gesamtStatusGrund`, `naechsteFaelligkeit`, `pruefarten[].status` (`faelligAm`, `grund`). Offene Mängel nur in `GeraetKurzansicht.offeneMaengel`; die Rohdaten (`StatusRohdaten.offeneMaengel` mit Schwere) kommen aber schon für **jeden** Aufruf aus `geraet_oeffentlich` bzw. dem Demo-Repository und werden in `statusKernAus` (`src/server/dienste-basis.ts`) nur für den Gesamtstatus genutzt | Zwei Felder in den Kern heben (`offeneMaengel`, `gefaehrlicherMangelOffen`); keine RPC-/RLS-Änderung |
| Übernahme bei unbekanntem Prüfdatum | **Nicht gesperrt.** `uebernahmeHinweis()` (`src/domain/nutzung.ts`) blockiert nur `nicht_wechselnd`, `ausser_betrieb`, `nicht_verwenden`; `app.geraet_nicht_verwenden()` (`20261128000000_inkrement3m.sql`) prüft kein `letzte_pruefung is null`; Demo-Dienst `uebernehmen` (`src/server/dienste-mitarbeiter.ts`) folgt `uebernahmeHinweis` | Kein Lockerungspaket; Regressionstests in BE-29 |
| MA-Karte | `src/components/MeinGeraetKarte.tsx`: `NutzungsHinweis` (Band), „Nächste Prüfung“, Mängelzeile, Disclosure „Prüfungen (n)“ mit `PruefartKurzliste` (Frist, Quelle, Stufe) | FE-23 ersetzt durch `KompaktAussagen` |
| QR-Seite | `src/components/OeffentlicheGeraeteansicht.tsx`: Band, Kennung mit Hersteller/Typ, Abschnitt „Prüfungen“ mit `PruefartKurzliste` (immer offen) | FE-24: drei Aussagen + eingeklappter Nachweis |
| Hinweis vor Übernahme | `src/components/MaAktionen.tsx` (Zeile ~146): „Prüfstatus unklar.“ | FE-22: Text nach F-48 |

### Dateibesitz

| Besitzer | Dateien |
|---|---|
| backend-dev | `src/domain/types.ts`, `src/domain/kompakt.ts` (neu), `src/server/dienste-basis.ts`, `tests/kompakt.test.ts` (neu), `tests/dienste-i3k.test.ts` (neu), bestehende Tests, die `GeraetStatusKern`/`OeffentlicheGeraeteansicht` als Literal bauen |
| frontend-dev | FE-22: `src/components/KompaktAussagen.tsx` (neu), `src/components/MaAktionen.tsx` · FE-23: `src/components/MeinGeraetKarte.tsx`, `src/app/meine-geraete/page.tsx`, `src/app/meine-geraete/suchen/page.tsx` · FE-24: `src/components/OeffentlicheGeraeteansicht.tsx`, `src/components/PruefnachweisAufklapper.tsx` (neu), `src/app/g/[token]/page.tsx` |
| designer | `docs/design/**` |
| niemand ohne Absprache | `package.json`, `supabase/**`, `src/server/data.ts`, `src/server/actions.ts`, `src/app/globals.css` (vorhandene Klassen `band-*` nutzen), `src/components/NutzungsHinweis.tsx` (noch von `/mangel-melden` genutzt), `src/components/PruefartKurzliste.tsx` (danach ungenutzt; Entfernen als Aufräumpaket nach QA-5, nicht in I3K) |

FE-23 und FE-24 haben keine gemeinsamen Dateien und laufen **parallel**; beide importieren nur `KompaktAussagen` (FE-22). BE-29 und D-I3K laufen parallel.

### Designer zuerst (D-I3K, klein)

Der designer ergänzt `docs/design/designsystem.md` (§8.12/§8.13/§6.19: Kompaktmuster) und `docs/design/umsetzung.md` (Paket D-I3K): Darstellung der drei Aussagen als Liste mit Symbol + Text (Karte am Handy, Zeilenkarte ab `lg`, QR-Seite groß); „Nicht verwenden“ weiterhin als volles Band vor allem anderen (E-4); Platz der Prüfplakette; Disclosure „Nachweis der letzten Prüfung“ (zu, ohne JS). Ohne Lieferung gilt als Default die Reihenfolge aus F-46/F-47 mit vorhandenen Bausteinen (`band-*`, `karte`, `<details>` wie in `MeinGeraetKarte`).

### Reihenfolge

```
BE-29 ─────────────┐
D-I3K ── FE-22 ──┬─┴── FE-23 ──┐
                 └──── FE-24 ──┴── QA-5
```

FE-22 braucht die Typen aus BE-29 (§11.1) und `kompaktAussagen` (§11.2); FE-23 und FE-24 starten nach FE-22 und laufen parallel.

| Paket | Besitzer | Inhalt | Hängt ab von | Parallel |
|---|---|---|---|---|
| BE-29 | backend-dev | Vertrag + Domäne I3K: Kern-Felder, `kompakt.ts` vollständig, Regressionstests Übernahme | – | ja, zu D-I3K |
| D-I3K | designer | Kompaktmuster MA-Karte und QR-Seite | – | ja, zu BE-29 |
| FE-22 | frontend-dev | `KompaktAussagen` + Übernahme-Hinweis in `MaAktionen` | BE-29, D-I3K | – |
| FE-23 | frontend-dev | „Meine Geräte“ und Suche kompakt | FE-22 | ja, zu FE-24 |
| FE-24 | frontend-dev | QR-Seite kompakt mit eingeklapptem Nachweis | FE-22 | ja, zu FE-23 |
| QA-5 | test-runner | typecheck, lint, test, build; Demo-Durchlauf US-44–US-46, 360/1280 px | alle | – |

---

### BE-29 Vertrag, Domäne und Regressionstests I3K

Dateien: `src/domain/types.ts` (§11.1), `src/domain/kompakt.ts` (neu, §11.2, vollständig), `src/server/dienste-basis.ts` (`statusKernAus` füllt `offeneMaengel` = Anzahl `roh.offeneMaengel`, `gefaehrlicherMangelOffen`; `kurzansichtAus` setzt `offeneMaengel` nicht mehr selbst), `tests/kompakt.test.ts`, `tests/dienste-i3k.test.ts`; bestehende Tests mit Literal-Objekten ergänzen.

Abnahme (je Fall ein Test):
- `kompaktAussagen`: ok → `geprueft_bis` mit `naechsteFaelligkeit`; `bald_faellig` → ebenfalls `geprueft_bis`, Nutzung `verwendbar`; eine Prüfart überfällig (zwei überfällige mit verschiedenen `faelligAm`) → `ueberfaellig` mit dem früheren Datum; außer Betrieb + Frist abgelaufen → Nutzung `nicht_verwenden`, Grund „Außer Betrieb“, Prüfung `ueberfaellig`; außer Betrieb + Frist gültig → Prüfung `geprueft_bis`; Anlass offen → `vor_nutzung_pruefen`/`anlass`; Anlass + nicht bestanden an zwei Prüfarten → `nicht_bestanden`; `unbekannt` + `gbu` → `unbekannt`; nur `gbu` → `nicht_festgelegt`; ohne Prüfart → `nicht_festgelegt`; überfällig + unbekannt → `ueberfaellig`.
- Mängel: 0 → `keine`; 2 erhebliche → `offen`/2; 1 gefährlich + 1 gering → `gefaehrlich`/2; gefährlicher Mangel bei gültiger Frist → Nutzung `nicht_verwenden` mit Grund „Gefährlicher Mangel gemeldet“, Prüfung `geprueft_bis` (Unabhängigkeit F-45).
- Texte: `kompaktTexte` liefert die Sätze aus F-45/F-48 wörtlich, Datum als `TT.MM.JJJJ`; kein Text enthält „Monate“, „Stufe“, „Quelle“, „GBU“.
- `unklarHinweis`: `unbekannt` → „Prüfdatum unbekannt. Vor der Nutzung beim Verantwortlichen nachfragen.“; `nicht_festgelegt` → „Prüftermin noch nicht festgelegt. …“; sonst null.
- Demo (`tests/dienste-i3k.test.ts`): `holeTokenSeite` (anonym) für L-001 liefert `ansicht.offeneMaengel` und `gefaehrlicherMangelOffen`; nach `mangelMelden` (gefährlich) durch den Demo-MA an L-002 → `gefaehrlicherMangelOffen = true`, `nutzung = nicht_verwenden`; anonymes Ergebnis enthält weiterhin keine UUID.
- Regression F-48: Demo-MA übernimmt P-005 (`wechselnd`, `unbekannt`) → ok; L-001 → Fehler mit `UEBERNAHME_HINWEIS_LABEL.nicht_verwenden`; `uebernahmeHinweis({kategorie:'wechselnd', betriebsstatus:'in_betrieb'}, 'unklar') === null`.
- Regression SQL (statisch, liest `supabase/migrations/*.sql` als Text): die zuletzt definierte `app.geraet_nicht_verwenden` enthält kein `letzte_pruefung is null`; `public.uebernahme_starten` ruft `app.geraet_nicht_verwenden` auf.
- `npm run typecheck` im ganzen Projekt grün (FE unverändert lauffähig, weil `GeraetKurzansicht.offeneMaengel` über den Kern erhalten bleibt).

### D-I3K Kompaktmuster (designer)

Siehe „Designer zuerst“. Zusätzlich die Symbole je Aussage und Wert (z. B. Verbotszeichen-Form für „Nicht verwenden“, Häkchen, Fragezeichen, Uhr) und die Texte aus F-45 gegenlesen.

### FE-22 Komponente „Drei Aussagen“ und Übernahme-Hinweis

Dateien: `src/components/KompaktAussagen.tsx` (neu, Server-Komponente), `src/components/MaAktionen.tsx`.

- `KompaktAussagen` Props `{ aussagen: KompaktAussagen; groesse: 'karte' | 'seite'; ohneNutzungsband?: boolean }`; Texte nur aus `kompaktTexte()` (§11.2), keine eigenen Formulierungen. Reihenfolge Verwendbar · Geprüft · Mängel; „Nicht verwenden“ als Band (`band-*`), sonst Liste mit Symbol + Text; `aria-label` je Aussage; nie nur Farbe.
- `MaAktionen`: Hinweis vor „Gerät übernehmen“ bei `kurz.nutzung === 'unklar'` = `unklarHinweis(kompaktAussagen(kurz))` statt „Prüfstatus unklar.“. Sonst unverändert (Knöpfe, Logik, Rechte).

Abnahme: typecheck/lint grün; Komponente rendert alle fünf Prüfaussagen und drei Mängelaussagen (Storybook nicht vorhanden → Demo-Seiten in FE-23/FE-24); US-46 Hinweistext.

### FE-23 „Meine Geräte“ und Gerätesuche kompakt

Dateien: `src/components/MeinGeraetKarte.tsx`, `src/app/meine-geraete/page.tsx`, `src/app/meine-geraete/suchen/page.tsx` (nur falls Props sich ändern).

- Karte nach F-46: Plakette, Bezeichnung, Inventarnummer (Treffer + Bereich), Halter-Zeile unverändert, `KompaktAussagen` (`groesse="karte"`), Aktionen. **Entfernt:** `NutzungsHinweis`, Zeile „Nächste Prüfung“, eigene Mängelzeile, Disclosure „Prüfungen (n)“ samt `PruefartKurzliste`.
- Seite: Sammelmeldung „{n} Geräte nicht verwenden“ und Sortierung bleiben.

Abnahme: US-44 im Demo-Modus als Jonas (Demo-Rolle „Mitarbeiter“), 360 px und 1280 px; HTML der Seite enthält keine der in US-44 verbotenen Wörter; ohne JavaScript bedienbar.

### FE-24 QR-Seite kompakt

Dateien: `src/components/OeffentlicheGeraeteansicht.tsx`, `src/components/PruefnachweisAufklapper.tsx` (neu), `src/app/g/[token]/page.tsx` (nur falls nötig).

- Aufbau nach F-47: Band/„Verwendbar“-Aussage groß, Kennung (Bezeichnung, Inventarnummer, Betrieb, Plakette 96 „Aktueller Stand“), Aussagen „Geprüft“ und „Mängel“ (`KompaktAussagen`, `groesse="seite"`, `ohneNutzungsband` wenn das Band schon oben steht), `aktionen`, `PruefnachweisAufklapper`, Fuß „Stand“.
- `PruefnachweisAufklapper` Props `{ pruefarten: OeffentlichePruefart[]; kategorie: GeraeteKategorie; hersteller: string | null; typ: string | null }`: `<details>` zu; Titel „Nachweis der letzten Prüfung“ bei `wechselnd`, sonst „Prüfnachweis“; je Prüfart Bezeichnung, „Letzte Prüfung {Datum} · {PRUEF_ERGEBNIS_LABEL}“ und „Prüfer: {Name}“ aus `letzterNachweis`; ohne Nachweis „Keine Prüfung in Readyloop erfasst“; darunter Hersteller/Typ. **Nicht** anzeigen: `frist`, `letztePruefungHerkunft`, `status`.
- `TokenAktionen` bleibt unverändert (US-43).

Abnahme: US-45 im Demo-Modus anonym und als MA; HTML enthält weder „Stufe“ noch „Prüfkatalog“, „Gefährdungsbeurteilung“, „Monate“; aufgeklappt Prüfername vorhanden; Antwort-Kopfzeilen unverändert (`no-store`, `same-origin`, `noindex`).

### QA-5

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` ohne Env. Demo-Durchlauf: Jonas `/meine-geraete` (US-44), Suche „Kabeltrommel“ und Übernahme (US-46), Mangel „gefährlich“ an L-002 melden und Anzeige prüfen; QR-Seiten L-001 und L-002 anonym (US-45, US-43); VER öffnet `/geraete/{id}` → Frist mit Quelle und Stufe unverändert. 360 px und 1280 px.

## 11. TypeScript-Vertrag Inkrement I3K

Verbindlich für BE und FE. „GEÄNDERT“ ersetzt die bisherige Definition vollständig; nicht Aufgeführtes gilt unverändert. `data.ts`, `actions.ts`, `rechte.ts`, `repo/types.ts` bleiben unverändert.

### 11.1 `src/domain/types.ts`

```ts
// GEÄNDERT (I3K, F-45): zwei abgeleitete Felder; offeneMaengel aus GeraetKurzansicht hierher verschoben
export interface GeraetStatusKern {
  bezeichnung: string;
  inventarnummer: string | null;
  hersteller: string | null;
  typ: string | null;
  kategorie: GeraeteKategorie;
  betriebsstatus: Betriebsstatus;
  gesamtStatus: FristStatus; // über alle Prüfarten und alle offenen Mängel (F-21)
  gesamtStatusGrund: VorNutzungGrund | null;
  naechsteFaelligkeit: IsoDate | null;
  nutzung: Nutzung;
  pruefarten: OeffentlichePruefart[]; // nach Status-Schwere (FRIST_STATUS), dann Bezeichnung
  offeneMaengel: number; // NEU hier: offen + in_bearbeitung, ohne Details (auch öffentliche Ansicht, Q-61)
  gefaehrlicherMangelOffen: boolean; // NEU
}

// GEÄNDERT: offeneMaengel kommt aus GeraetStatusKern; übrige Felder unverändert
export interface GeraetKurzansicht extends GeraetStatusKern {
  geraetId: Id;
  bereichName: string;
  zugeordnetMir: boolean;
  uebernahme: UebernahmeZustand | null;
  uebernahmeHinweis: UebernahmeHinweis | null;
}

// ---------- Kompakte MA-Ansicht (I3K, F-44–F-48) ----------

export type MaengelAussage =
  | { art: 'keine' }
  | { art: 'offen'; anzahl: number } // ≥ 1, kein gefährlicher
  | { art: 'gefaehrlich'; anzahl: number }; // ≥ 1 gefährlicher; anzahl = alle offenen

export type PruefAussage =
  | { art: 'geprueft_bis'; datum: IsoDate } // alle Prüfarten ok/bald_faellig
  | { art: 'ueberfaellig'; seit: IsoDate } // frühestes überschrittenes faelligAm (auch außer Betrieb)
  | { art: 'vor_nutzung_pruefen'; grund: 'anlass' | 'nicht_bestanden' }
  | { art: 'unbekannt' } // Prüfdatum unbekannt
  | { art: 'nicht_festgelegt' }; // keine freigegebene Frist oder keine Prüfart

export const KOMPAKT_NUTZUNG_GRUENDE = ['ausser_betrieb', 'gefaehrlicher_mangel', 'pruefung_ueberfaellig', 'nicht_bestanden', 'anlass'] as const;
export type KompaktNutzungGrund = (typeof KOMPAKT_NUTZUNG_GRUENDE)[number];

export interface KompaktAussagen {
  nutzung: Nutzung; // F-21, unverändert berechnet
  nutzungGrund: KompaktNutzungGrund | null; // nur bei nicht_verwenden (F-45 Nr. 2)
  pruefung: PruefAussage;
  maengel: MaengelAussage;
}

export interface KompaktTexte {
  nutzung: string; // 'Verwendbar' | 'Vor Nutzung Verantwortlichen fragen' | 'Nicht verwenden – {Grund}'
  nutzungZusatz: string | null; // bei verwendbar: SICHTKONTROLLE_HINWEIS (Q-64)
  pruefung: string; // z. B. 'Geprüft bis 12.03.2027', 'Prüfung überfällig seit 01.11.2026'
  maengel: string; // 'Keine offenen Mängel' | '1 Mangel gemeldet' | 'Gefährlicher Mangel gemeldet · 2 Mängel offen'
}

export const KOMPAKT_NUTZUNG_LABEL: Record<Nutzung, string> = {
  nicht_verwenden: 'Nicht verwenden',
  unklar: 'Vor Nutzung Verantwortlichen fragen',
  verwendbar: 'Verwendbar',
};

export const KOMPAKT_NUTZUNG_GRUND_LABEL: Record<KompaktNutzungGrund, string> = {
  ausser_betrieb: 'Außer Betrieb',
  gefaehrlicher_mangel: 'Gefährlicher Mangel gemeldet',
  pruefung_ueberfaellig: 'Prüfung überfällig',
  nicht_bestanden: 'Letzte Prüfung nicht bestanden',
  anlass: 'Muss vor der Nutzung geprüft werden',
};

export const SICHTKONTROLLE_HINWEIS = 'Vor Benutzung auf sichtbare Schäden prüfen.';
```

`NUTZUNG_LABEL` bleibt unverändert (Mails F-35, Seitentitel).

### 11.2 `src/domain/kompakt.ts` (neu, rein)

```ts
import type { GeraetStatusKern, KompaktAussagen, KompaktTexte } from './types';

/** F-45: drei Aussagen aus dem Status-Kern; nutzt kern.nutzung unverändert (F-21). */
export function kompaktAussagen(kern: GeraetStatusKern): KompaktAussagen;

/** F-45/Q-64: deutsche Sätze, Datum über formatDatum (TT.MM.JJJJ). Keine Fristwerte, keine Quelle/Stufe. */
export function kompaktTexte(a: KompaktAussagen): KompaktTexte;

/** F-48: Hinweis vor „Gerät übernehmen“ bei Nutzung 'unklar'; sonst null.
 *  unbekannt → 'Prüfdatum unbekannt. Vor der Nutzung beim Verantwortlichen nachfragen.'
 *  nicht_festgelegt → 'Prüftermin noch nicht festgelegt. Vor der Nutzung beim Verantwortlichen nachfragen.' */
export function unklarHinweis(a: KompaktAussagen): string | null;
```

Grund-Reihenfolge bei `nicht_verwenden` (F-45 Nr. 2): `ausser_betrieb` → `gefaehrlicher_mangel` → `pruefung_ueberfaellig` (Prüfaussage `ueberfaellig`) → `nicht_bestanden` → `anlass`.

### 11.3 Server und Routen

Keine neuen Funktionen. `holeTokenSeite`, `listeMeineGeraete`, `sucheGeraete` liefern über den geänderten Kern automatisch `offeneMaengel` und `gefaehrlicherMangelOffen` (BE-29). Routen `/meine-geraete`, `/meine-geraete/suchen`, `/g/[token]` unverändert, nur Darstellung (FE-23, FE-24).

## 12. Inkrement I4a – Excel/CSV-Import – Pakete

Fachregeln F-49 bis F-57, User Stories US-16, US-47 bis US-50, Rechte-Matrix (Zeile `geraet.importieren`), RLS I4a, Datenmodell (`geraet_import`, `geraet.import_id`, Herkunft `import`), offene Fragen Q-67 bis Q-76, Gate G-5a: `docs/requirements.md`. Vertrag: §13 unten.

**Nicht in I4a:** Export, Nachfrist, Ausmustern, Stammdaten bearbeiten (I4-Rest); Import von Nachweisen, Mängeln, Anlässen, Fristen, Zuweisungen, Zuordnungen; Zellen in der Vorschau bearbeiten; Import rückgängig machen (Q-76); KI (I4b).

### Code-Stand (geprüft 01.12.2026)

| Thema | Befund | Folge |
|---|---|---|
| Pflichtfelder | `geraetAnlegenSchema`/`pruefartEingabeSchema` (`src/domain/schemas.ts`): Bezeichnung 2–120, Kategorie, Bereich, Gerätegruppe (`sonstiges` erlaubt), 1–10 Prüfarten, Herstellerfrist 1–120 nur mit Quelle (FE), Datum ⇔ Herkunft | Import übernimmt dieselben Grenzen (F-52) |
| Anlegen in Supabase | RPC `geraet_anlegen(p_geraet, p_pruefarten)` (`20261126000000_inkrement2.sql`), `security invoker`; Token per Trigger (I3M); Ereignis `geraet_angelegt` per Trigger (`init.sql`) | Neue RPC `geraete_importieren` nach demselben Muster, Trigger um `importId` erweitern |
| Eindeutigkeit | Unique-Index `geraet (organisation_id, inventarnummer)` (exakt); Seriennummer nicht eindeutig | Dubletten normalisiert (strenger als der Index) |
| Sichtbarkeit | VER sieht per RLS nur eigene Bereiche → Dubletten in fremden Bereichen sonst unsichtbar | RPC `import_dubletten` (security definer, nur „existiert“) |
| Uploads | `next.config.ts`: `serverActions.bodySizeLimit` 11 MB (für Nachweis-PDFs) | Upload als Server Action reicht für 5 MB, keine Config-Änderung |
| Abhängigkeiten | keine xlsx-Bibliothek installiert | `read-excel-file` (Q-67), CSV ohne Bibliothek |
| Ereignis-Anzeige | `beschreibung()` in `src/components/VerlaufListe.tsx` hat einen `switch` ohne `default` über alle `EreignisTyp` | Neuer Typ bricht den FE-Typecheck → BE-30 ergänzt dort ausnahmsweise den minimalen `case` (siehe Dateibesitz) |
| Herkunft | `DATUMSHERKUNFT` nur in `types.ts` als `Record` genutzt; DB-Check in `init.sql` | Wert `import` + Label + Check-Erweiterung |

### Dateibesitz

| Besitzer | Dateien |
|---|---|
| backend-dev | `src/domain/**` (neu `src/domain/import.ts`), `src/server/**` (neu `src/server/import/{datei,zip,signatur,beispiel}.ts`, `src/server/dienste-import.ts`), `supabase/**`, `tests/**` (neu `tests/fixtures/import/**`), `.env.example`; **ausnahmsweise** `package.json` + Lockfile nur in BE-30 (`read-excel-file`, devDependency `write-excel-file`; Freigabe Max, Q-67/Q-68) und in BE-30 der minimale `case 'geraete_importiert'` in `src/components/VerlaufListe.tsx` |
| frontend-dev | FE-25: `src/app/import/page.tsx`, `src/components/ImportAssistent.tsx`, `src/components/ImportUploadForm.tsx`, `src/app/geraete/page.tsx` (nur Link „Importieren“) · FE-26: `src/components/ImportZuordnung.tsx`, `src/components/ImportVorgaben.tsx`, `ImportAssistent.tsx` · FE-27: `src/components/ImportVorschauTabelle.tsx`, `src/components/ImportBestaetigung.tsx`, `ImportAssistent.tsx` · FE-28: `src/app/import/verlauf/page.tsx`, `src/app/import/[id]/page.tsx`, `src/components/ImportProtokollListe.tsx`, `src/components/VerlaufListe.tsx` |
| designer | `docs/design/**` |
| niemand ohne Absprache | `next.config.*`, `tsconfig.json`, `eslint.config.*`, `src/app/globals.css` |

- **Parallel möglich:** BE-31, BE-32 und BE-34 nach BE-30 (keine gemeinsamen Dateien; BE-31 nur `src/domain/import.ts` + `tests/import.test.ts`, BE-32 nur `src/server/import/{datei,zip,signatur}.ts` + `tests/import-datei.test.ts` + Fixtures, BE-34 nur `supabase/**`, `tests/migration.test.ts`, `tests/sql/**`). FE-28 parallel zu FE-26/FE-27.
- **Nacheinander:** FE-25 → FE-26 → FE-27 (gemeinsame Datei `ImportAssistent.tsx`); BE-33 nach BE-31 und BE-32 (`repo/**`, `data.ts`, `actions.ts`); BE-35 nach BE-33 und BE-34.

### Designer zuerst (D-I4a)

| Paket | Designer vorher? | Was der designer liefert (`docs/design/designsystem.md` §8.x „Import“, Paket D-I4a in `umsetzung.md`) |
|---|---|---|
| FE-25 Upload | ja | Assistent mit drei Schritten (Datei · Zuordnen · Prüfen und anlegen) als Schrittleiste; Upload-Feld (Datei wählen, ohne Drag-and-drop-Pflicht), Blatt-/Kopfzeilenwahl, Fehlermeldungen, Demo-Knopf „Beispieldatei verwenden“ |
| FE-26 Zuordnung, Vorgaben | ja | Zuordnungstabelle Spalte → Zielfeld (Auswahl je Zielfeld, Beispielwerte der ersten 3 Zeilen), Markierung „automatisch erkannt“, Liste „nicht übernommen“, Vorgaben-Block (Bereich, Kategorie, Gerätegruppe, Prüfart-Bezeichnung), Bestätigungs-Checkbox Herstellerfrist mit Quelle |
| FE-27 Vorschau, Bestätigung | ja | Tabelle ab `lg`, Karten am Handy; Status-Badge bereit/Warnung/Fehler (Text + Symbol), Meldungen je Zeile, Zähler und Filter, Auswahl je Zeile + „alle bereiten wählen“, Überschreib-Auswahl Bereich/Kategorie/Gruppe, Kennzeichen „Entwurf“ und „Import“ an Prüfarten, Bestätigungsleiste „{n} Geräte anlegen“ |
| FE-28 Protokoll | nein | Muster Tabelle §8.10 und Verlauf §6.14 genügen |

### Reihenfolge

```
BE-30 ──┬── BE-31 ──┐
        ├── BE-32 ──┴── BE-33 ──┬── BE-35 ──┐
        └── BE-34 ──────────────┘           │
D-I4a ──┬── FE-25 ── FE-26 ── FE-27 ────────┼── QA-6
BE-30 ──┘       └── FE-28 ──────────────────┘
          (FE kompiliert gegen Stubs ab BE-30, Daten ab BE-33)
```

| Paket | Besitzer | Inhalt | Hängt ab von | Parallel |
|---|---|---|---|---|
| BE-30 | backend-dev | Vertrag I4a: Typen, Schemas, Rechte, Repository-Interface, Stubs, Abhängigkeit installieren, `VerlaufListe`-Minimalfall | – (Freigabe Q-67) | – |
| BE-31 | backend-dev | Domäne Import: Normalisierung, Spaltenvorschlag, CSV-Parser, Datum, Zuordnung von Bereich/Kategorie/Gruppe, `pruefeImport`, `importAnlagen` + Tests | BE-30 | ja, zu BE-32, BE-34 |
| BE-32 | backend-dev | Datei lesen: Typerkennung, ZIP-Größe, xlsx, CSV-Zeichensatz, Kopfzeile/Blatt, Signatur + Fixtures + Tests | BE-30 | ja, zu BE-31, BE-34 |
| BE-33 | backend-dev | Dienste, Demo-Repository, Beispieldatei, `data.ts`, `actions.ts` + Tests | BE-31, BE-32 | – |
| BE-34 | backend-dev | Migration I4a: Herkunft, Ereignistyp, `geraet_import`, `geraet.import_id`, Trigger, RPCs, RLS, pgTAP, statischer Test | BE-30 | ja, zu BE-31, BE-32, BE-33 |
| BE-35 | backend-dev | Supabase-Repository I4a + Mapping + Tests | BE-33, BE-34 | – |
| D-I4a | designer | Muster Import-Assistent | – | ja |
| FE-25 | frontend-dev | `/import` Schritt 1 (Upload, Blatt, Kopfzeile, Beispieldatei), Assistent-Gerüst, Link in der Geräteliste | BE-30, D-I4a | – |
| FE-26 | frontend-dev | Schritt 2: Zuordnung und Vorgaben | FE-25 | – |
| FE-27 | frontend-dev | Schritt 3: Vorschau, Auswahl, Überschreiben, Bestätigung | FE-26 | – |
| FE-28 | frontend-dev | `/import/verlauf`, `/import/[id]`, Verlaufstext „Import vom …“ | FE-25 | ja, zu FE-26/FE-27 |
| QA-6 | test-runner | typecheck, lint, test, build; Demo-Durchlauf US-47–US-50 | alle | – |

---

### BE-30 Vertrag I4a

Dateien: `package.json` + Lockfile (`read-excel-file` exakt gepinnt; devDependency `write-excel-file`), `src/domain/types.ts` (§13.1), `src/domain/schemas.ts` (§13.2), `src/domain/rechte.ts` (§13.3), `src/domain/import.ts` (§13.4: Konstanten, Synonymlisten und Typen fertig; Funktionen `throw new Error('nicht implementiert (BE-31)')`), `src/server/import/{datei,zip,signatur}.ts` (§13.5, Stubs `… (BE-32)`), `src/server/repo/types.ts` (§13.6), `src/server/repo/demo/repository.ts` und `src/server/repo/supabase/repository.ts` (neue Methoden `throw … (BE-33/BE-35)`), `src/server/data.ts`, `src/server/actions.ts` (§13.7/§13.8, Rümpfe `throw … (BE-33)`), `src/components/VerlaufListe.tsx` (nur `case 'geraete_importiert': return { titel, details };`), `tests/rechte.test.ts`.

Abnahme: `npm run typecheck` im ganzen Projekt grün; bestehende Tests grün; `tests/rechte.test.ts` mit `geraet.importieren` (ADM, VER true; SIF, PRF, MA false) und `darfImportSehen`; `npm audit --omit=dev` ohne hohe oder kritische Befunde.

### BE-31 Domäne Import

Dateien: `src/domain/import.ts`, `tests/import.test.ts`. Rein, kein `Date.now()`, keine Abhängigkeit zu Next, Supabase, `src/server` oder Bibliotheken.

Abnahme (je Fall ein Test, `heute = '2026-12-01'`):
- `normalisiereText('Inv.-Nr.')` = `'invnr'`; `('Prüfdatum')` = `'pruefdatum'`; `normalisiereNummer(' L 001 ')` = `'l001'`.
- `spaltenVorschlag(['Inv.-Nr.','Bezeichnung','Hersteller','Fabriknummer','geprüft am','Prüfintervall','Name'])` → Inventarnummer 0, Bezeichnung 1, Hersteller 2, Seriennummer 3, Letzte Prüfung 4; kein Eintrag für Spalten 5 und 6; doppelte Köpfe → linke Spalte; kein Zielfeld zweimal.
- `parseCsv`: `;` mit `"a;b"` in Anführungszeichen, `""` als Escape, Zeilenumbruch in Anführungszeichen, `\r\n` und `\n`, Tab-getrennt, leere letzte Zeile; Trennzeichen-Erkennung bei Kopf `a;b,c;d` → `;`.
- `datumAusZelle`: `'12.03.2026'`, `'2.3.2026'`, `'2026-03-12'`, `'46093'` (Seriennummer) → Datum; `'12.03.26'` → Datum + Warnung; `'03/2025'`, `'März 2025'`, `'ca. 2023'` → null + Warnung; `'31.02.2026'` → null + Fehler; `'02.12.2026'` (Zukunft) → null + Fehler; `'1949-12-31'` → null + Fehler; `''` → null ohne Meldung.
- `kategorieAus('PSA')` → personenbezogen; `('ortsfest')` → ortsgebunden; `('Pool')` → wechselnd; `('xyz')` → null. `gruppeAus('Leitern und Tritte')`/`('leiter')` → Gruppe `leiter`; `('Schweißgerät')` → null. `bereichAus(' lager ')` → Lager.
- `pruefeImport` (Fixture: Bereiche Lager, Produktion; VER nur Lager; Bestand Inventarnummer `L-003`, Seriennummer `SN-1`):
  - gültige Zeile mit Gruppe `leiter`, Datum → `bereit`, Prüfart aus dem Katalog mit Herkunft `import`, `vorausgewaehlt`.
  - Inventarnummer `l 003` → `fehler` mit Dublette `bestand`; zweimal `X-1` in der Datei → erste `bereit`, zweite `fehler` mit `zeileNr` der ersten.
  - Seriennummer `sn-1` → `warnung`, nicht vorausgewählt, wählbar.
  - Bereich „Produktion“ als VER → `fehler` „gehört nicht zu Ihren Bereichen“; „Halle 9“ → `fehler` „gibt es nicht“; Vorgabe Bereich greift bei leerer Zelle; Überschreibung schlägt Spalte und Vorgabe.
  - Gruppe `lastaufnahmemittel` (zwei Prüfarten) mit Datum → Datum nur an der ersten Prüfart, zweite `unbekannt`, Hinweis „Datum gilt für: …“.
  - `sonstiges` ohne Spalte Prüfart und ohne Vorgabe → Prüfart „Wiederkehrende Prüfung“ (Default); Vorgabe `null` und Spalte leer → Fehler nur, wenn auch der Default abgeschaltet ist (Vorgabe leerer String).
  - Herstellerfrist-Spalte zugeordnet ohne `herstellerfristBestaetigt` → jede Zeile mit Wert `fehler`; mit Bestätigung, ohne Quelle → `fehler`; mit Quelle „Betriebsanleitung“ → Quelle „Betriebsanleitung (Import inventar.xlsx)“, Wert 0 oder 121 → `fehler`.
  - Bezeichnung fehlt → `fehler`; Zelle > 500 Zeichen wird vorher in BE-32 gekürzt (hier: 120 Zeichen Bezeichnung + 1 → `fehler`).
  - Zähler stimmen; `ignorierteSpalten` nennt nicht zugeordnete Köpfe.
- `importAnlagen`: nur gewählte, nicht fehlerhafte Zeilen; Zeile mit `fehler` in der Auswahl → `{ ok: false }`; leere Auswahl → `{ ok: false }`; Ergebnis enthält **kein** Feld `frist` und keine Herkunft außer `import`/`unbekannt`.
- `dublettenWerte(entwurf)` liefert normalisierte, eindeutige Inventar- und Seriennummern (≤ 500 je Liste).

### BE-32 Datei lesen und Signatur

Dateien: `src/server/import/datei.ts`, `src/server/import/zip.ts`, `src/server/import/signatur.ts`, `tests/import-datei.test.ts`, `tests/fixtures/import/` (generiert mit `write-excel-file` im Test-Setup bzw. als kleine eingecheckte Dateien).

- `dateiTypErkennen`: Endung `.xlsx` + ZIP-Signatur → `xlsx`; `.csv` (oder `.txt`) ohne Nullbyte in den ersten 8 KB → `csv`; sonst null („Bitte als .xlsx oder .csv speichern.“).
- `zipEntpacktGroesse`: liest End-of-Central-Directory und Zentralverzeichnis (ohne Entpacken), summiert die unkomprimierten Größen; ungültig → null.
- `leseImportDatei`: Größe > `IMPORT_MAX_BYTES` → Fehler; xlsx mit Summe > `IMPORT_MAX_ENTPACKT_BYTES` → Fehler vor dem Parsen; xlsx über `read-excel-file` (Blatt nach Name oder erstes; `blaetter` gefüllt), Zellwerte: `Date` → `YYYY-MM-DD` (UTC-Datumsteil), Zahl → `String(n)`, Boolean → `ja`/`nein`, `null` → `''`; csv über `dekodiereCsv` (BOM → UTF-8; gültiges UTF-8 → UTF-8; sonst `windows-1252` über `TextDecoder`) und `parseCsv` (BE-31; bis BE-31 fertig ist, testet BE-32 nur die Dekodierung). Kopfzeile: Default erste nicht leere Zeile, sonst `kopfzeile`; leere Köpfe → „Spalte {A, B, …}“; leere Zeilen überspringen, `nr` = Zeilennummer in der Datei; > `IMPORT_MAX_ZEILEN` Datenzeilen → Fehler mit Anzahl; > `IMPORT_MAX_SPALTEN` → Fehler; Zellen > `IMPORT_MAX_ZELLE` gekürzt (Kennzeichen in der Tabelle `gekuerzt` je Zelle über `zeilen[].gekuerzt`); `dateiSha256` über die Rohbytes; `dateiname` ohne Pfad, Steuerzeichen entfernt, ≤ 200 Zeichen.
- `signatur.ts`: Schlüssel `IMPORT_SIGNATUR_SECRET` (≥ 32 Zeichen); fehlt er, im Demo-Modus oder bei `NODE_ENV ≠ production` fester Entwicklungsschlüssel `readyloop-dev-nur-import`, sonst null (→ Import „nicht eingerichtet“). Signatur = base64url(HMAC-SHA256(kanonisches JSON ohne `signatur`)), kanonisch = Schlüssel in fester Reihenfolge; Prüfung mit `timingSafeEqual`.

Abnahme: Fixtures `inventar.xlsx` (Köpfe aus US-47, Datumszelle, Zahl, leere Zeile, zweites Blatt), `inventar-ansi.csv` (Windows-1252, `;`, Umlaute), `inventar-utf8-bom.csv` (`,`), `kopf-in-zeile-3.xlsx`, `zu-viele-zeilen.csv` (501), eine konstruierte ZIP mit angeblich 60 MB entpackt → je erwartetes Ergebnis; `.xls`-Bytes → Fehler; Signatur Hin- und Rückweg, eine geänderte Zelle → ungültig; ohne Secret mit `NODE_ENV=production` und Supabase-Modus → null.

### BE-33 Dienste, Demo, Datenzugriff und Actions

Dateien: `src/server/dienste-import.ts` (neu, §13.9), `src/server/import/beispiel.ts` (neu), `src/server/repo/demo/repository.ts` (Import-Methoden), `src/server/repo/demo/daten.ts` (nur, falls Demo-Stand ergänzt werden muss; Statusverteilung unverändert), `src/server/data.ts`, `src/server/actions.ts`, `tests/dienste-i4a.test.ts`, `tests/actions-i4a.test.ts`.

- `liesImportDatei`: Recht `geraet.importieren`; Signatur-Schlüssel vorhanden; Datei aus `FormData` (`File`) → `leseImportDatei` → `spaltenVorschlag` → signierte Tabelle.
- `pruefeImportEntwurf`: Signatur prüfen; Kontext laden (`listeBereiche`, erlaubte Bereiche nach Rolle, `listeGeraetegruppen`, `repo.importDubletten(org, …dublettenWerte)`) → `pruefeImport`.
- `uebernimmImport`: wie `pruefeImportEntwurf`, dann `importAnlagen(vorschau, zeilen)`; Fehler → `ImportVorschauState` mit neuer Vorschau; sonst `repo.geraeteImportieren(...)` mit neuer Import-ID, `erstelltVon` = Sitzung; Demo: Geräte, Prüfarten, Token, `geraet_angelegt` (+ `importId`) und `geraete_importiert` wie Supabase-Trigger.
- Demo-Repository `importDubletten`: über alle Geräte der Organisation, normalisiert; `geraetId` nur im Geltungsbereich der Sitzung (`imGeltungsbereich`).
- `beispiel.ts`: `BEISPIEL_CSV` mit den Fällen aus F-57 (fiktive Namen nur in der Spalte „Verantwortlicher“, z. B. „Erika Musterfrau“), `BEISPIEL_DATEINAME`.

Abnahme (Demo-Repository, `heute` injiziert):
- VER Lager: Beispieldatei → Vorschau mit erwarteten Zählern (im Test festschreiben); Übernahme aller bereiten Zeilen → Geräte im Lager, je Prüfart Herkunft `import` bzw. `unbekannt`, `frist === null`, je Gerät aktiver Token; `listeImporte` als VER zeigt den Import, als anderer VER nicht; `holeImportProtokoll` als ADM ok, als SIF → `notFound`.
- Zwischen Prüfen und Übernehmen wird `L-099` angelegt (Dienst `geraetAnlegen`) → Übernahme mit `L-099` in der Auswahl liefert `status: 'fehler'` mit neuer Vorschau, nichts angelegt (Anzahl Geräte unverändert).
- Geänderte Tabelle (eine Zelle) → `fehler` „Die Importdaten wurden verändert …“.
- SIF/PRF/MA → jede Import-Action abgelehnt; `importBeispielLaden` im Supabase-Modus abgelehnt.
- Ereignisse: genau ein `geraete_importiert` mit `angelegt` = Anzahl; je Gerät `geraet_angelegt` mit `importId`.
- Actions: `feldfehler` für `datei` (zu groß, falscher Typ), `zeilen` (leer); Erfolg `redirect('/import/{id}')`.

### BE-34 Migration I4a

Dateien: `supabase/migrations/20261202000000_import.sql`, `supabase/tests/rls_import.test.sql`, `tests/sql/rls-szenario-i4a.sql`, `tests/migration.test.ts` (erweitert). Frühere Migrationen unverändert.

Inhalt:
- `geraet_pruefart.letzte_pruefung_herkunft`-Check um `import` erweitern (Constraint ersetzen); Konsistenz-Check `letzte_pruefung is null ⇔ herkunft = 'unbekannt'` bleibt.
- `ereignis.typ`-Check um `geraete_importiert` erweitern.
- Tabelle `geraet_import` nach `requirements.md` §5 (Checks: `quelle in ('datei')`, `datei_typ in ('xlsx','csv')`, `zeilen_gesamt between 1 and 500`, `angelegt between 1 and zeilen_gesamt`, `length(dateiname) between 1 and 200`, `datei_sha256 ~ '^[0-9a-f]{64}$'`); `unique (id, organisation_id)`.
- `geraet.import_id uuid null`, FK `(import_id, organisation_id)` → `geraet_import (id, organisation_id)`.
- RLS `geraet_import`: SELECT `app.hat_rolle(org, '{admin}') or (app.hat_rolle(org, '{verantwortlicher}') and erstellt_von = auth.uid())`; INSERT ADM/VER mit `erstellt_von = auth.uid()`; keine UPDATE-/DELETE-Policy; Trigger verbietet UPDATE/DELETE auch für `service_role`. BEFORE INSERT stempelt `erstellt_von_name` (`app.akteur_name`) und `erstellt_am`.
- Trigger AFTER INSERT `geraet_import` → Ereignis `geraete_importiert` (`daten`: `importId`, `quelle`, `dateiname`, `zeilenGesamt`, `angelegt`, `bereichIds` aus `p_geraete` über `readyloop.kontext`). `geraet_angelegt`-Trigger ergänzt `importId`, wenn `new.import_id` gesetzt ist.
- RPC `geraete_importieren(p_import jsonb, p_geraete jsonb) returns uuid` (`security invoker`, `search_path` gesetzt): Länge 1–500; Import-Zeile einfügen; je Gerät `geraet` + `geraet_pruefart` wie `geraet_anlegen`, aber mit `import_id` und Herkunft aus der Eingabe (nur `import` oder `unbekannt`; **nie** `frist_*` – Spalten werden nicht gelesen); jede Verletzung (RLS, Unique, Check) bricht die ganze Transaktion ab, Fehlertext nennt die Zeilennummer aus `p_geraete[i].zeile_nr`.
- RPC `import_dubletten(p_org uuid, p_inventarnummern text[], p_seriennummern text[]) returns jsonb` (`security definer`): `app.hat_rolle(p_org, '{admin,verantwortlicher}')` sonst `42501`; Arrays je ≤ 500 sonst `22023`; Vergleich `lower(regexp_replace(trim(x), '\s+', '', 'g'))` (identisch zu `normalisiereNummer`); Ergebnis `{ "inventarnummern": [{ "wert", "geraet_id" }], "seriennummern": [...] }` mit `geraet_id` nur bei `app.sieht_geraet(id)`, sonst `null`. Keine weiteren Felder.
- `revoke execute … from public, anon` für beide; `grant execute … to authenticated`.

Abnahme: `tests/migration.test.ts`: RLS an auf `geraet_import`; keine `for delete`/`for update`-Policy darauf; `import` und `geraete_importiert` in Checks; `geraete_importieren` ist `security invoker` und enthält kein `frist_`; `import_dubletten` `security definer` mit `revoke … anon`; `grant execute` an `anon` weiterhin genau einmal (nur `geraet_oeffentlich`). SQL-Szenario/pgTAP: VER Lager importiert 2 Geräte in Lager → ok, 2 `geraet_angelegt` + 1 `geraete_importiert`; VER Lager mit einer Zeile in Produktion → Fehler, 0 Geräte, 0 Importzeilen; SIF ruft `geraete_importieren` → Fehler; `import_dubletten` als VER Lager findet `P-001` ohne `geraet_id`, `L-001` mit `geraet_id`; als PRF → 42501; VER B liest Import von VER A → 0 Zeilen; ADM liest alle; UPDATE/DELETE `geraet_import` → Fehler.

### BE-35 Supabase-Repository I4a

Dateien: `src/server/repo/supabase/repository.ts`, `src/server/repo/supabase/mapping.ts`, `tests/supabase-mapping.test.ts` (erweitert).

- `importDubletten` → RPC `import_dubletten`; `geraeteImportieren` → RPC `geraete_importieren` (snake_case-Mapping wie `geraet_anlegen`, `zeile_nr` je Gerät); `listeImporte` → Tabelle `geraet_import` (RLS filtert, zusätzlich `.eq('organisation_id', …)`), neueste zuerst; `holeImport`; `listeGeraeteVonImport` → `geraet` mit `.eq('import_id', …)`.
- Mapping: `geraet.import_id` ↔ `Geraet.importId`; Herkunft `import`; `GeraetImport` hin und zurück.

Abnahme: Mapping-Tests; Fake-Supabase-Test (`tests/hilfen/fake-supabase.ts`): RPC-Fehler mit Zeilennummer wird als `ImportVorschauState` mit Meldung zurückgegeben. Echter Lauf mit G-5a.

### D-I4a Muster Import-Assistent (designer)

Lieferung nach Tabelle „Designer zuerst“; Texte für Fehler und Leerzustände („Die Datei hat {n} Zeilen …“, „Bitte als .xlsx oder .csv speichern.“, „Import ist nicht eingerichtet.“).

### FE-25 Import Schritt 1 und Einstieg

Dateien: `src/app/import/page.tsx`, `src/components/ImportAssistent.tsx` (neu, Client-Komponente; Zustand: Schritt, `tabelle`, `zuordnung`, `vorgaben`, `ueberschreibungen`, `vorschau`), `src/components/ImportUploadForm.tsx` (neu), `src/app/geraete/page.tsx` (Sekundärlink „Importieren“ neben „Gerät anlegen“ bei `can(rolle, 'geraet.importieren')`).

- Seite: `erfordereSitzung('geraet.importieren')`, `holeImportKontext()`; bei `!kontext.eingerichtet` nur Meldung „Import ist nicht eingerichtet.“. Link „Frühere Importe“ → `/import/verlauf`.
- Upload über `importDateiLesen` (`useActionState`, `encType` multipart): Feld `datei` (`accept=".xlsx,.csv"`), nach dem ersten Lesen Auswahl `blatt` (aus `tabelle.blaetter`) und `kopfzeile` (1–20) → erneut lesen (Datei bleibt im Formular). Demo: Knopf „Beispieldatei verwenden“ (`importBeispielLaden`) bei `kontext.beispielVerfuegbar`.
- Nach Erfolg zeigt der Assistent Dateiname, Zeilenanzahl und „Weiter zur Zuordnung“ (Schritt 2 folgt in FE-26; bis dahin Platzhalter).

Abnahme: US-47 (Upload-Teil) im Demo-Modus; Fehler am Feld `datei`; 360/1280 px; SIF/PRF/MA → 404; Link nur für ADM/VER.

### FE-26 Import Schritt 2: Zuordnung und Vorgaben

Dateien: `src/components/ImportZuordnung.tsx` (neu), `src/components/ImportVorgaben.tsx` (neu), `src/components/ImportAssistent.tsx`.

- Zuordnung: je Zielfeld (`IMPORT_ZIELFELD_LABEL`, Pflicht markiert) eine Auswahl der Spalten (Kopf + erste 3 Beispielwerte), Vorbelegung aus `zuordnung`, Kennzeichen „automatisch erkannt“; dieselbe Spalte nicht zweimal wählbar; Liste „Nicht übernommen: …“.
- Herstellerfrist (Monate): nur wählbar mit Checkbox `herstellerfristBestaetigt` und Text „Diese Spalte enthält Angaben des Herstellers …“; ohne Quell-Spalte Pflichtfeld `herstellerfristQuelle` (≥ 3 Zeichen). Hinweis: „Fristen werden nicht aus der Datei übernommen. Readyloop schlägt sie nach dem Anlegen vor; Sifa oder Verantwortliche geben sie frei.“
- Vorgaben: Bereich (nur `kontext.bereiche`), Kategorie, Gerätegruppe (`kontext.gruppen` + „Sonstiges“), Bezeichnung der Prüfart (Default `IMPORT_PRUEFART_STANDARD`).
- „Weiter zur Vorschau“ ruft `importPruefen` mit `entwurfJson` (versteckt, `JSON.stringify(entwurf)`).

Abnahme: US-47 (Zuordnung), US-50 (Herstellerfrist) im Demo-Modus; ohne Bezeichnung kein „Weiter“; Tastatur bedienbar.

### FE-27 Import Schritt 3: Vorschau und Bestätigung

Dateien: `src/components/ImportVorschauTabelle.tsx` (neu), `src/components/ImportBestaetigung.tsx` (neu), `src/components/ImportAssistent.tsx`.

- Tabelle/Karten nach D-I4a mit allen Feldern aus F-54; Checkbox `zeilen` je wählbarer Zeile (vorausgewählt nach `vorausgewaehlt`), Fehlerzeilen ohne Checkbox; Filter Status; „Alle bereiten auswählen“.
- Überschreiben je Zeile (Bereich, Kategorie, Gerätegruppe) ändert `ueberschreibungen` und ruft `importPruefen` erneut.
- Prüfarten: Bezeichnung, Kennzeichen „Entwurf“ bei `katalogEntwurf`, „Letzte Prüfung {Datum} · Import aus Datei“ bzw. „Prüfdatum unbekannt“, Herstellerfrist mit Quelle, falls gesetzt.
- Dubletten: „Inventarnummer gibt es schon“ mit Link `/geraete/{geraetId}` nur bei `geraetId`; „in einem anderen Bereich vorhanden“ ohne Link.
- Bestätigung: Satz zu Fristen (F-54), Knopf „{n} Geräte anlegen“ → `importUebernehmen` (`entwurfJson`, `zeilen` mehrfach); Fehlerantwort zeigt die neue Vorschau mit Meldung oben.

Abnahme: US-48, US-49 im Demo-Modus inkl. Neuprüfung (zweiter Tab legt eine Inventarnummer an); 360/1280 px; ohne JavaScript nicht nötig (Assistent ist Client-Komponente), aber alle Formulare sind echte `<form>`s mit Server Actions.

### FE-28 Import-Protokoll und Verlauf

Dateien: `src/app/import/verlauf/page.tsx`, `src/app/import/[id]/page.tsx`, `src/components/ImportProtokollListe.tsx` (neu), `src/components/VerlaufListe.tsx`.

- `/import/verlauf`: `listeImporte()`; Tabelle Datum, Datei, Quelle, Zeilen, angelegt, von (Name); Link je Import.
- `/import/[id]`: `holeImportProtokoll(id)`, `null` → `notFound()`; Kopf mit Dateiname, Zeitpunkt, Person, Zahlen; Liste der Geräte mit Link; Hinweis „Als Nächstes: Fristen freigeben“ mit Link `/geraete?status=gbu`; Hinweis „Etiketten drucken“ → `/etiketten`.
- `VerlaufListe`: `geraet_angelegt` mit `daten.importId` → Detail „aus Import“ (Link `/import/{id}` nur, wenn die Person das Protokoll sehen darf – sonst Text); `geraete_importiert` → „{angelegt} Geräte aus {dateiname}“.

Abnahme: US-49 (Protokoll-Teil); VER sieht fremde Importe nicht (404); SIF → 404.

### QA-6

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (a) ohne Env, (b) mit Dummy-Supabase-Env ohne `IMPORT_SIGNATUR_SECRET` und `NODE_ENV=production` → `/import` meldet „nicht eingerichtet“. Demo-Durchlauf: VER Lager mit Beispieldatei (US-47–US-50), ADM mit eigener xlsx (zwei Blätter, Kopfzeile 3), CSV aus deutschem Excel; Geräteakte eines importierten Geräts zeigt Herkunft „Import aus Datei“ und „Frist über GBU festlegen“ bzw. Katalogvorschlag; Etiketten für den Bereich drucken. Supabase-Durchlauf und `supabase test db` nur mit lokaler Supabase, sonst als offen melden (G-5a).

## 13. TypeScript-Vertrag Inkrement I4a

Verbindlich für BE und FE. „GEÄNDERT“ ersetzt die bisherige Definition vollständig; nicht Aufgeführtes gilt unverändert.

### 13.1 `src/domain/types.ts`

```ts
// GEÄNDERT (I4a, F-55): + 'import'
export const DATUMSHERKUNFT = ['nachweis', 'pruefbericht', 'plakette', 'import', 'unbekannt'] as const;
export const DATUMSHERKUNFT_LABEL: Record<Datumsherkunft, string> = {
  nachweis: 'Nachweis in Readyloop',
  pruefbericht: 'Prüfbericht (Altbestand)',
  plakette: 'Prüfplakette am Gerät',
  import: 'Import aus Datei',
  unbekannt: 'unbekannt',
};
// ERSTERFASSUNG_HERKUNFT unverändert ('import' entsteht nur durch den Import)

// GEÄNDERT: EREIGNIS_TYPEN + 'geraete_importiert'; EREIGNIS_LABEL.geraete_importiert = 'Geräte importiert'
// GEÄNDERT: AKTIONEN + 'geraet.importieren'

// GEÄNDERT: Geraet + importId
export interface Geraet {
  /* … alle bisherigen Felder … */
  importId: Id | null; // NEU (I4a): gesetzt nur bei Anlage durch Import
}

// ---------- Import (I4a, F-49–F-57) ----------

export const IMPORT_MAX_ZEILEN = 500;
export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;
export const IMPORT_MAX_ENTPACKT_BYTES = 50 * 1024 * 1024;
export const IMPORT_MAX_SPALTEN = 50;
export const IMPORT_MAX_ZELLE = 500;
export const IMPORT_MAX_KOPFZEILE = 20;
export const IMPORT_PRUEFART_STANDARD = 'Wiederkehrende Prüfung';

export const IMPORT_DATEITYPEN = ['xlsx', 'csv'] as const; // I4b: + 'pdf', 'bild'
export type ImportDateiTyp = (typeof IMPORT_DATEITYPEN)[number];

export const IMPORT_QUELLEN = ['datei'] as const; // I4b: + 'ki_tabelle', 'ki_dokument'
export type ImportQuelle = (typeof IMPORT_QUELLEN)[number];

export const IMPORT_ZIELFELDER = [
  'bezeichnung', 'inventarnummer', 'seriennummer', 'hersteller', 'typ', 'baujahr',
  'bereich', 'kategorie', 'geraetegruppe', 'pruefart', 'letztePruefung',
  'herstellerfristMonate', 'herstellerfristQuelle',
] as const;
export type ImportZielfeld = (typeof IMPORT_ZIELFELDER)[number];

export const IMPORT_ZIELFELD_LABEL: Record<ImportZielfeld, string> = {
  bezeichnung: 'Bezeichnung',
  inventarnummer: 'Inventarnummer',
  seriennummer: 'Seriennummer',
  hersteller: 'Hersteller',
  typ: 'Typ',
  baujahr: 'Baujahr',
  bereich: 'Bereich',
  kategorie: 'Kategorie',
  geraetegruppe: 'Gerätegruppe',
  pruefart: 'Prüfart (nur bei „Sonstiges“)',
  letztePruefung: 'Letzte Prüfung',
  herstellerfristMonate: 'Herstellerfrist (Monate)',
  herstellerfristQuelle: 'Quelle der Herstellerfrist',
};

/** Spaltenindex (0-basiert) je Zielfeld; fehlend = nicht zugeordnet. */
export type ImportZuordnung = Partial<Record<ImportZielfeld, number>>;

export interface ImportZeile {
  nr: number; // Zeilennummer in der Datei, 1-basiert
  zellen: string[]; // Länge = spalten.length, Text normalisiert (F-50)
  gekuerzt: number[]; // Spaltenindizes, deren Zelle auf IMPORT_MAX_ZELLE gekürzt wurde
}

export interface ImportTabelle {
  quelle: ImportQuelle;
  dateiname: string; // ohne Pfad, ≤ 200 Zeichen
  dateiTyp: ImportDateiTyp;
  dateiGroesse: number; // Bytes
  dateiSha256: string; // hex, 64 Zeichen
  blatt: string | null; // nur xlsx
  blaetter: string[]; // xlsx: alle Blattnamen; sonst []
  kopfzeile: number; // 1-basiert
  spalten: string[];
  zeilen: ImportZeile[]; // ≤ IMPORT_MAX_ZEILEN
  ki: null; // I4b GEÄNDERT: KiTabellenMeta | null
  signatur: string; // base64url HMAC-SHA256 über alle übrigen Felder (F-50)
}

export interface ImportVorgaben {
  bereichId: Id | null;
  kategorie: GeraeteKategorie | null;
  geraetegruppe: string | null; // Schlüssel oder 'sonstiges'
  pruefartBezeichnung: string | null; // null = IMPORT_PRUEFART_STANDARD; '' = keine Vorgabe
  herstellerfristBestaetigt: boolean; // F-55
  herstellerfristQuelle: string | null; // Pflicht (≥ 3), wenn herstellerfristMonate zugeordnet und herstellerfristQuelle nicht
}

export interface ImportUeberschreibung {
  nr: number;
  bereichId?: Id;
  kategorie?: GeraeteKategorie;
  geraetegruppe?: string;
}

export interface ImportEntwurf {
  tabelle: ImportTabelle;
  zuordnung: ImportZuordnung;
  vorgaben: ImportVorgaben;
  ueberschreibungen: ImportUeberschreibung[];
}

export const IMPORT_MELDUNG_ARTEN = ['fehler', 'warnung', 'hinweis'] as const;
export type ImportMeldungArt = (typeof IMPORT_MELDUNG_ARTEN)[number];
export interface ImportMeldung {
  art: ImportMeldungArt;
  feld: ImportZielfeld | null;
  text: string; // ein Satz, nennt den Wert, nicht die Zeilennummer (die steht an der Zeile)
}

export interface ImportDublette {
  feld: 'inventarnummer' | 'seriennummer';
  ort: 'bestand' | 'datei';
  geraetId: Id | null; // nur 'bestand' und im Geltungsbereich
  zeileNr: number | null; // nur 'datei': erste Zeile mit demselben Wert
}

export interface ImportPruefartVorschau {
  katalogSchluessel: string | null;
  bezeichnung: string;
  katalogEntwurf: boolean; // passender Katalogeintrag nur als Entwurf
  letztePruefung: IsoDate | null;
  letztePruefungHerkunft: Datumsherkunft; // I4a: 'import' | 'unbekannt'
  herstellerfristMonate: number | null;
  herstellerfristQuelle: string | null;
}

export const IMPORT_ZEILEN_STATUS = ['bereit', 'warnung', 'fehler'] as const;
export type ImportZeilenStatus = (typeof IMPORT_ZEILEN_STATUS)[number];

export interface ImportZeilenErgebnis {
  nr: number;
  status: ImportZeilenStatus;
  waehlbar: boolean; // status !== 'fehler'
  vorausgewaehlt: boolean; // status === 'bereit' (I4b: KI-Zeilen nie)
  bezeichnung: string | null;
  inventarnummer: string | null;
  seriennummer: string | null;
  hersteller: string | null;
  typ: string | null;
  baujahr: number | null;
  bereichId: Id | null;
  bereichName: string | null;
  kategorie: GeraeteKategorie | null;
  geraetegruppe: string | null;
  geraetegruppeLabel: string | null;
  pruefarten: ImportPruefartVorschau[];
  meldungen: ImportMeldung[];
  dubletten: ImportDublette[];
  ki: null; // I4b GEÄNDERT: KiZeilenMeta | null
}

export interface ImportVorschau {
  zeilen: ImportZeilenErgebnis[];
  zaehler: { gesamt: number; bereit: number; warnung: number; fehler: number };
  ignorierteSpalten: string[];
  hinweise: string[]; // z. B. 'Datum gilt bei mehreren Prüfarten nur für die erste.'
}

export interface GeraetImport {
  id: Id;
  organisationId: Id;
  quelle: ImportQuelle;
  dateiname: string;
  dateiTyp: ImportDateiTyp;
  dateiGroesse: number;
  dateiSha256: string;
  zeilenGesamt: number;
  angelegt: number;
  erstelltVon: Id;
  erstelltVonName: string;
  erstelltAm: IsoDateTime;
  kiModell: string | null; // I4a immer null
}

export interface ImportProtokoll {
  import: GeraetImport;
  geraete: { id: Id; bezeichnung: string; inventarnummer: string | null; bereichName: string }[];
}

export interface ImportKontext {
  eingerichtet: boolean; // Signatur-Schlüssel vorhanden (Q-75)
  bereiche: Bereich[]; // nur Bereiche, in denen die Sitzung anlegen darf
  gruppen: GeraetegruppeOption[];
  beispielVerfuegbar: boolean; // nur Demo-Modus
}

export interface ImportDateiState extends ActionState {
  tabelle?: ImportTabelle;
  zuordnung?: ImportZuordnung; // Vorschlag (F-51)
}

export interface ImportVorschauState extends ActionState {
  vorschau?: ImportVorschau;
}
```

### 13.2 `src/domain/schemas.ts` (Ergänzungen)

```ts
/** Felder neben der Datei (File wird in der Action auf Typ und Größe geprüft). */
export const importDateiSchema = z.object({
  blatt: optText(100),
  kopfzeile: z.preprocess(leerZuNull, z.coerce.number().int().min(1).max(IMPORT_MAX_KOPFZEILE).nullable()),
});

/** Struktur des Entwurfs; Signatur und Inhalt prüft der Dienst (F-50). Grenzen: zeilen ≤ IMPORT_MAX_ZEILEN,
 *  spalten ≤ IMPORT_MAX_SPALTEN, Zellen ≤ IMPORT_MAX_ZELLE, Zuordnung 0 ≤ i < spalten.length und ohne doppelte Spalten,
 *  ueberschreibungen ≤ IMPORT_MAX_ZEILEN. */
export const importEntwurfSchema: z.ZodType<ImportEntwurf>;

export const importPruefenSchema = z.object({ entwurfJson: jsonText.pipe(importEntwurfSchema) });
export const importUebernehmenSchema = importPruefenSchema.extend({
  zeilen: z.array(z.coerce.number().int().min(1)).min(1, 'Bitte mindestens eine Zeile auswählen.').max(IMPORT_MAX_ZEILEN),
});
```

(`jsonText` = String → `JSON.parse` mit Fehler „Importdaten unlesbar“, Muster wie `pruefartenJson`.)

### 13.3 `src/domain/rechte.ts` (Ergänzungen)

```ts
// RECHTE['geraet.importieren'] = ['admin', 'verantwortlicher'];

/** F-56: Import-Protokoll sehen – admin alle der Organisation; verantwortlicher nur eigene Importe; sonst false. */
export function darfImportSehen(sitzung: Pick<Sitzung, 'rolle' | 'benutzer'>, imp: Pick<GeraetImport, 'erstelltVon'>): boolean;
```

Erlaubte Bereiche eines Imports = Bereiche, für die `geraet.anlegen` im Geltungsbereich gilt (ADM alle, VER `sitzung.bereichIds`).

### 13.4 `src/domain/import.ts` (neu, rein)

```ts
/** Normalisierte Synonyme je Zielfeld (F-51); herstellerfristMonate und herstellerfristQuelle: [] (nie automatisch). */
export const IMPORT_SPALTEN_SYNONYME: Record<ImportZielfeld, readonly string[]>;
export const KATEGORIE_SYNONYME: Record<GeraeteKategorie, readonly string[]>;

export function normalisiereText(s: string): string; // klein, ä→ae, ö→oe, ü→ue, ß→ss, nur [a-z0-9]
export function normalisiereNummer(s: string): string; // trim, klein, Leerraum und Bindestriche entfernt – „l 003“ = „L-003“ (Entscheidung Max 01.12.2026; = SQL in import_dubletten: lower(regexp_replace(trim(x), '[\s-]+', '', 'g')))
export function spaltenVorschlag(spalten: readonly string[]): ImportZuordnung;
export function parseCsv(text: string): { trennzeichen: ';' | ',' | '\t'; zeilen: string[][] };
export function excelSerienzahl(n: number): IsoDate | null; // 1900-System, 1–100000
export function datumAusZelle(wert: string, heute: IsoDate): { datum: IsoDate | null; meldung: ImportMeldung | null };
export function kategorieAus(wert: string): GeraeteKategorie | null;
export function gruppeAus(wert: string, gruppen: readonly GeraetegruppeOption[]): GeraetegruppeOption | null;
export function bereichAus(wert: string, bereiche: readonly Bereich[]): Bereich | null;

export interface ImportBestand {
  inventarnummern: { wert: string; geraetId: Id | null }[]; // wert normalisiert
  seriennummern: { wert: string; geraetId: Id | null }[];
}

export interface ImportPruefKontext {
  heute: IsoDate;
  alleBereiche: Bereich[]; // der Organisation
  erlaubteBereichIds: Id[];
  gruppen: GeraetegruppeOption[];
  bestand: ImportBestand;
}

/** Werte für die Bestandsabfrage (normalisiert, eindeutig, je ≤ IMPORT_MAX_ZEILEN). */
export function dublettenWerte(entwurf: ImportEntwurf): { inventarnummern: string[]; seriennummern: string[] };

/** F-52, F-53: deterministisch; gleiche Eingabe → gleiche Ausgabe. Setzt nie eine Frist. */
export function pruefeImport(entwurf: ImportEntwurf, kontext: ImportPruefKontext): ImportVorschau;

export interface ImportGeraetAnlage {
  zeileNr: number;
  geraet: {
    bezeichnung: string;
    inventarnummer: string | null;
    seriennummer: string | null;
    hersteller: string | null;
    typ: string | null;
    baujahr: number | null;
    bereichId: Id;
    kategorie: GeraeteKategorie;
    geraetegruppe: string;
  };
  pruefarten: {
    katalogSchluessel: string | null;
    bezeichnung: string;
    herstellerfristMonate: number | null;
    herstellerfristQuelle: string | null;
    letztePruefung: IsoDate | null;
    letztePruefungHerkunft: Datumsherkunft; // nur 'import' | 'unbekannt' (I4b: + 'ki_vorschlag')
  }[];
}

/** F-54: nur gewählte, wählbare Zeilen; eine Fehlerzeile in der Auswahl oder leere Auswahl → ok: false. */
export function importAnlagen(
  vorschau: ImportVorschau,
  zeilen: readonly number[],
): { ok: true; anlagen: ImportGeraetAnlage[] } | { ok: false; fehler: string };
```

### 13.5 `src/server/import/**` (neu, intern BE)

```ts
// src/server/import/datei.ts
export interface HochgeladeneDatei { name: string; groesse: number; inhalt: Uint8Array }
export type DateiLeseErgebnis = { ok: true; tabelle: Omit<ImportTabelle, 'signatur'> } | { ok: false; fehler: string };
export function dateiTypErkennen(datei: HochgeladeneDatei): 'xlsx' | 'csv' | null;
export function dekodiereCsv(inhalt: Uint8Array): string;
export async function leseImportDatei(
  datei: HochgeladeneDatei,
  opt: { blatt: string | null; kopfzeile: number | null },
): Promise<DateiLeseErgebnis>;

// src/server/import/zip.ts
/** Summe der unkomprimierten Größen laut Zentralverzeichnis, ohne zu entpacken; null = kein gültiges ZIP. */
export function zipEntpacktGroesse(inhalt: Uint8Array): number | null;

// src/server/import/signatur.ts
export function importSchluessel(): Buffer | null; // F-50, Q-75
export function signiereTabelle(t: Omit<ImportTabelle, 'signatur'>): ImportTabelle; // wirft ohne Schlüssel
export function tabelleGueltig(t: ImportTabelle): boolean;

// src/server/import/beispiel.ts
export const BEISPIEL_DATEINAME = 'beispiel-inventar.csv';
export const BEISPIEL_CSV: string; // F-57
```

### 13.6 `src/server/repo/types.ts` (Ergänzungen)

```ts
// Repository (Sitzung, RLS)
importDubletten(organisationId: Id, inventarnummern: string[], seriennummern: string[]): Promise<ImportBestand>;
/** Atomar: Import-Zeile + alle Geräte mit Prüfarten (+ Token, Ereignisse). Wirft mit Zeilennummer bei Verletzung. */
geraeteImportieren(imp: Omit<GeraetImport, 'erstelltVonName' | 'erstelltAm'>, anlagen: ImportGeraetAnlage[]): Promise<Id>;
listeImporte(organisationId: Id, nurVon: Id | null): Promise<GeraetImport[]>; // neueste zuerst
holeImport(id: Id): Promise<GeraetImport | null>;
listeGeraeteVonImport(importId: Id): Promise<Geraet[]>;
```

### 13.7 `src/server/data.ts` (Ergänzungen)

```ts
/** geraet.importieren (sonst notFound()). */
export async function holeImportKontext(): Promise<ImportKontext>;

/** geraet.importieren (sonst notFound()). ADM alle der Organisation, VER nur eigene; neueste zuerst. */
export async function listeImporte(): Promise<GeraetImport[]>;

/** null, wenn nicht vorhanden oder !darfImportSehen. Geräte nur, soweit im Geltungsbereich. */
export async function holeImportProtokoll(id: Id): Promise<ImportProtokoll | null>;
```

### 13.8 `src/server/actions.ts` (Ergänzungen)

Recht `geraet.importieren` und Organisation serverseitig; `feldfehler` mit Formularfeldnamen.

```ts
/** Felder: datei (File, ≤ IMPORT_MAX_BYTES, .xlsx/.csv), blatt?, kopfzeile?. Erfolg: { status: 'ok', tabelle, zuordnung }.
 *  Ohne Signatur-Schlüssel: { status: 'fehler', meldung: 'Import ist nicht eingerichtet.' }. */
export async function importDateiLesen(prev: ImportDateiState, formData: FormData): Promise<ImportDateiState>;

/** Nur Demo-Modus (sonst fehler). Liest BEISPIEL_CSV wie eine hochgeladene Datei. */
export async function importBeispielLaden(prev: ImportDateiState, formData: FormData): Promise<ImportDateiState>;

/** Feld entwurfJson. Signatur ungültig → { status: 'fehler', meldung: 'Die Importdaten wurden verändert. Bitte Datei neu hochladen.' }.
 *  Erfolg: { status: 'ok', vorschau }. */
export async function importPruefen(prev: ImportVorschauState, formData: FormData): Promise<ImportVorschauState>;

/** Felder entwurfJson, zeilen (mehrfach). Prüft neu; Fehler → { status: 'fehler', meldung, vorschau } ohne Speichern.
 *  Erfolg: revalidatePath('/geraete', '/import/verlauf'), redirect(`/import/${id}`). */
export async function importUebernehmen(prev: ImportVorschauState, formData: FormData): Promise<ImportVorschauState>;
```

### 13.9 Dienste (intern, BE)

```ts
// src/server/dienste-import.ts (Muster wie übrige Dienste)
export async function holeImportKontext(sitzung: Sitzung, repo: Repository, demo: boolean): Promise<ImportKontext>;
export async function liesImportDatei(sitzung: Sitzung, datei: HochgeladeneDatei, opt: { blatt: string | null; kopfzeile: number | null }): Promise<ImportDateiState>;
export async function pruefeImportEntwurf(sitzung: Sitzung, repo: Repository, entwurf: ImportEntwurf, heute: IsoDate): Promise<ImportVorschauState>;
export async function uebernimmImport(sitzung: Sitzung, repo: Repository, entwurf: ImportEntwurf, zeilen: number[], heute: IsoDate): Promise<ImportVorschauState & { importId?: Id }>;
export async function listeImporte(sitzung: Sitzung, repo: Repository): Promise<GeraetImport[]>;
export async function holeImportProtokoll(sitzung: Sitzung, repo: Repository, id: Id): Promise<ImportProtokoll | null>;
```

### 13.10 Routen I4a

| Route | Besitzer | Zugriff |
|---|---|---|
| `/import` | FE (FE-25–FE-27) | `geraet.importieren` |
| `/import/verlauf` | FE (FE-28) | `geraet.importieren` (VER nur eigene) |
| `/import/[id]` | FE (FE-28) | `darfImportSehen`, sonst 404 |
| `/geraete` | FE (FE-25) | unverändert; Link „Importieren“ bei `geraet.importieren` |

### 13.11 Umgebungsvariablen I4a

| Variable | Pflicht für | Hinweis |
|---|---|---|
| `IMPORT_SIGNATUR_SECRET` | Import im Produktionsmodus | ≥ 32 Zeichen; fehlt → Import „nicht eingerichtet“; Demo/Entwicklung fester Entwicklungsschlüssel; Wechsel macht nur laufende (nicht gespeicherte) Import-Entwürfe ungültig |

## 14. Inkrement I4b – KI-Import (optional) – Pakete

Fachregeln F-58 bis F-65, User Stories US-20, US-51 bis US-54, Rechte-Matrix (`ki.einstellen`), RLS I4b, Datenmodell (`ki_einstellung`, `ki_aufruf`, Herkunft `ki_vorschlag`), offene Fragen Q-77 bis Q-84, **Gate G-7**: `docs/requirements.md`. Vertrag: §15 unten. Setzt I4a voraus (gleiche Vorschau und Bestätigung).

**Nicht in I4b:** KI für Nachweise oder Fristen, Herstellerfrist per KI (Q-82), Scans ohne Textebene, mehrere Fotos je Gerät, Sammelupload Prüfdienstleister (I6), automatischer Wiederholversuch.

### Code-Stand (geprüft 01.12.2026)

`@anthropic-ai/sdk` ist installiert (`package.json`), wird aber nirgends in `src/` verwendet; keine `ANTHROPIC_*`-Variable in `.env.example`. Muster für Adapter, Modus und Fake: `src/server/mail/{types,index,resend,vorschau}.ts` (I3). `next.config.ts` erlaubt 11 MB je Server Action (reicht für PDF ≤ 10 MB). Kein PDF-Text-Paket installiert.

### Dateibesitz

| Besitzer | Dateien |
|---|---|
| backend-dev | `src/domain/**` (neu `src/domain/ki-import.ts`), `src/server/**` (neu `src/server/ki/{types,index,claude,fake,prompt}.ts`, `src/server/import/pdf.ts`, `src/server/dienste-ki.ts`), `supabase/**`, `tests/**`, `.env.example`; **ausnahmsweise** `package.json` + Lockfile nur in BE-36 (`unpdf`, Freigabe Max Q-77) und in BE-36 der minimale `case 'ki_import_eingestellt'` in `src/components/VerlaufListe.tsx` |
| frontend-dev | FE-29: `src/app/admin/ki/page.tsx`, `src/components/KiEinstellungForm.tsx`, `src/components/VerwaltungNav.tsx`, `src/app/admin/mitglieder/page.tsx`, `src/app/admin/bereiche/page.tsx` (nur Prop für den Tab) · FE-30: `src/components/ImportAssistent.tsx`, `src/components/KiDokumentForm.tsx` (neu), `src/components/ImportUploadForm.tsx`, `src/app/import/page.tsx` · FE-31: `src/components/KiSpaltenVorschlag.tsx` (neu), `src/components/ImportZuordnung.tsx`, `src/components/ImportVorschauTabelle.tsx` |
| designer | `docs/design/**` |
| niemand ohne Absprache | `next.config.*`, `tsconfig.json`, `eslint.config.*`, `src/app/globals.css` |

- **Parallel möglich:** BE-37, BE-38 und BE-40 nach BE-36 (keine gemeinsamen Dateien). FE-29 parallel zu FE-30/FE-31 (keine gemeinsamen Dateien).
- **Nacheinander:** FE-30 → FE-31 (FE-31 baut auf dem KI-Zustand im Assistenten auf; keine gemeinsamen Dateien, aber inhaltliche Abhängigkeit); BE-39 nach BE-37 und BE-38; BE-41 nach BE-39 und BE-40.

### Designer zuerst (D-I4b)

| Paket | Designer vorher? | Was der designer liefert |
|---|---|---|
| FE-29 KI-Einstellung | ja (klein) | Seite `/admin/ki`: Status (aus/an, Modell, „heute {n} von 20“), Zustimmungstext als lesbarer Block, Pflicht-Checkbox, Ein/Aus als Formular-Button; endgültige Formulierung von `KI_ZUSTIMMUNG_TEXT` |
| FE-30 Dokument-Upload | ja | Zweite Quelle im Schritt 1 („PDF oder Typenschild-Foto mit KI lesen“), Hinweis vor dem Foto, Pflicht-Checkbox, Fortschritt „KI liest …“ (bis 60 s), Fehler- und Limit-Meldungen |
| FE-31 KI in Zuordnung und Vorschau | ja | Knopf „Spalten mit KI zuordnen“, Konfidenz-Anzeige (Text, nicht nur Balken), Kennzeichen „KI-Vorschlag“ je Zeile/Feld, Zitat beim Datum, Hinweis „{n} Spalten und {m} Angaben vor dem KI-Aufruf entfernt“ |

### Reihenfolge

```
BE-36 ──┬── BE-37 ──┐
        ├── BE-38 ──┴── BE-39 ──┬── BE-41 ──┐
        └── BE-40 ──────────────┘           │
D-I4b ──┬── FE-29 ──────────────────────────┼── QA-7
BE-36 ──┴── FE-30 ── FE-31 ─────────────────┘
        (I4a fertig; FE kompiliert gegen Stubs ab BE-36, Daten ab BE-39)
```

| Paket | Besitzer | Inhalt | Hängt ab von | Parallel |
|---|---|---|---|---|
| BE-36 | backend-dev | Vertrag I4b: Typen, Schemas, Rechte, `KiAdapter`-Interface, Repository-Interface, Stubs, `unpdf`, `.env.example`, `VerlaufListe`-Minimalfall | I4a (QA-6), Freigabe Q-77 | – |
| BE-37 | backend-dev | Domäne: Namensentfernung (Tabelle, Text), Prüfung der KI-Ausgabe (Schema, Zitat, Gruppe, Namen), Umwandlung in Import-Tabelle + Tests | BE-36 | ja, zu BE-38, BE-40 |
| BE-38 | backend-dev | Adapter: Claude, Fake, Modus, Prompt, PDF-Text + Tests (SDK gemockt) | BE-36 | ja, zu BE-37, BE-40 |
| BE-39 | backend-dev | Dienste KI, Demo-Repository (Einstellung, Zähler, bekannte Namen), `data.ts`, `actions.ts` + Tests | BE-37, BE-38 | – |
| BE-40 | backend-dev | Migration I4b: Herkunft, Quellen, Ereignistyp, `ki_einstellung`, `ki_aufruf`, RPCs, RLS, pgTAP | BE-36 | ja, zu BE-37–BE-39 |
| BE-41 | backend-dev | Supabase-Repository I4b + Mapping + Tests | BE-39, BE-40 | – |
| D-I4b | designer | Muster KI-Einstellung, Dokument-Upload, KI-Kennzeichen | – | ja |
| FE-29 | frontend-dev | `/admin/ki` + Tab in der Verwaltung | BE-36, D-I4b | ja, zu FE-30/FE-31 |
| FE-30 | frontend-dev | PDF/Foto mit KI im Schritt 1, Verkleinerung im Browser | BE-36, D-I4b, FE-27 | ja, zu FE-29 |
| FE-31 | frontend-dev | KI-Spaltenvorschlag, KI-Kennzeichen in Zuordnung und Vorschau | FE-30 | ja, zu FE-29 |
| QA-7 | test-runner | typecheck, lint, test, build; Demo-Durchlauf US-51–US-54; statische Prüfungen | alle | – |

---

### BE-36 Vertrag I4b

Dateien: `package.json` + Lockfile (`unpdf` exakt gepinnt), `src/domain/types.ts` (§15.1), `src/domain/schemas.ts` (§15.2), `src/domain/rechte.ts` (§15.3), `src/domain/ki-import.ts` (§15.4: Muster-Konstanten fertig, Funktionen `throw … (BE-37)`), `src/server/ki/types.ts` (§15.5, vollständig), `src/server/ki/{index,claude,fake}.ts` und `src/server/import/pdf.ts` (Stubs `… (BE-38)`), `src/server/repo/types.ts` (§15.6), Demo-/Supabase-Repository (Stubs `… (BE-39/BE-41)`), `src/server/data.ts`, `src/server/actions.ts` (§15.7/§15.8, Stubs), `.env.example` (`ANTHROPIC_API_KEY`, `KI_MODELL` mit Kommentar „nur nach Gate G-7 in Umgebungen mit echten Daten“), `src/components/VerlaufListe.tsx` (nur `case 'ki_import_eingestellt': return { titel, details };`), `tests/rechte.test.ts`.

Abnahme: typecheck im ganzen Projekt grün; bestehende Tests (inkl. I4a) grün; Rechte-Test mit `ki.einstellen` (nur ADM); `npm audit --omit=dev` ohne hohe Befunde.

### BE-37 Domäne KI-Import

Dateien: `src/domain/ki-import.ts`, `tests/ki-import.test.ts`. Rein; keine Abhängigkeit zu `src/server` oder zum SDK.

Abnahme (je Fall ein Test):
- `entferneNamenTabelle`: Spalten „Verantwortlicher“, „Prüfer“, „E-Mail“, „Ausgegeben an“ entfernt; bekannter Name „Marco Lindner“ in „Bemerkung: Marco Lindner fragen“ → „[Name]“; „Lindner, Marco“ → „[Name]“; „lindner“ allein bleibt (nur volle Namen, Q-78 Restrisiko dokumentiert); E-Mail und Telefonnummer (`+49 351 123456`, `0351/123456`) ersetzt; höchstens `KI_BEISPIELZEILEN` Zeilen im Ergebnis; Zähler stimmen.
- `entferneNamenText`: „Prüfer: Hans Beispiel“ → „Prüfer: [entfernt]“; „geprüft von Hans Beispiel am 12.03.2026“ → Text hinter „geprüft von“ bis Zeilenende ersetzt – **Datum geht dabei verloren** (gewollt: im Zweifel Name schützen; die Vorschau zeigt dann „Prüfdatum unbekannt“); „Unterschrift: ________“ ersetzt; Text ohne Muster unverändert.
- `pruefeKiAusgabe`: ungültiges JSON-Schema → `ok: false`; zusätzliche Felder (`frist`, `intervall`, `vorschrift`) verworfen und in `verworfen` gemeldet; Gruppe mit unbekanntem Schlüssel → null; Konfidenz außerhalb 0–1 → null; Datum mit Zitat, das im Quelltext vorkommt und dasselbe Datum ergibt → übernommen; Zitat nicht im Text → Datum null; Zitat mit anderem Datum → null; Art `bild` → Datum immer null; Feldwert enthält bekannten Namen oder E-Mail → Feld null + Meldung „Angabe entfernt (Personenbezug)“; > `KI_MAX_VORSCHLAEGE` Geräte → gekappt mit Hinweis; Spalten-Ausgabe mit `herstellerfristMonate` → verworfen.
- `kiGeraeteZuTabelle`: feste Spalten = `IMPORT_ZIELFELDER` ohne Herstellerfrist und Bereich/Kategorie/Prüfart; `quelle = 'ki_dokument'`; `ki.zeilen[nr]` mit Gruppe/Konfidenz/Zitat; Zuordnung 1:1 über `kiZuordnungFuerTabelle()`.
- `pruefeImport` (aus I4a, erweitert in BE-37): Tabelle mit `quelle = 'ki_dokument'` → Herkunft `ki_vorschlag`, `vorausgewaehlt = false` für alle Zeilen, Gruppe ≥ `KI_GRUPPE_SCHWELLE` gesetzt mit `ki.gruppeVorschlag`, darunter `sonstiges` + Hinweis; `ki_tabelle` → Herkunft `import`.

### BE-38 Adapter, Modus und PDF-Text

Dateien: `src/server/ki/index.ts`, `src/server/ki/claude.ts`, `src/server/ki/fake.ts`, `src/server/ki/prompt.ts`, `src/server/import/pdf.ts`, `tests/ki-adapter.test.ts`, `tests/ki-statisch.test.ts`, `tests/fixtures/import/{liste-mit-text.pdf,scan-ohne-text.pdf}` (kleine eingecheckte Testdateien ohne echte Namen).

- `kiModus()` nach F-58; `holeKiAdapter()` → `fake` im Demo-Modus, `claude` bei Schlüssel im Supabase-Modus, sonst null. `kiModell()` = `KI_MODELL` oder `KI_MODELL_STANDARD`.
- `claude.ts`: `new Anthropic({ apiKey, timeout: 60_000, maxRetries: 0 })`; `messages.create` mit `model`, `max_tokens: KI_MAX_AUSGABE_TOKEN`, `system` aus `prompt.ts`, genau einem Werkzeug je Eingabeart (`spalten_zuordnen` bzw. `geraete_vorschlagen`) mit JSON-Schema und erzwungener Werkzeugwahl; Bild als `image`-Block (base64, `media_type`), Text als `text`-Block; PDF-Dateien werden **nie** gesendet. Antwort: Werkzeug-Eingabe → `KiAusgabe` (ungeprüft, Prüfung in BE-37/BE-39), `usage` → Token. Fehlerabbildung: Timeout/Abbruch → `zeitueberschreitung`; 429 → `rate_limit`; 5xx/Netz → `anbieter_fehler`; 401/403 → `konfiguration`; kein Werkzeugaufruf → `ungueltige_antwort`. Keine Ein- oder Ausgaben in Logs.
- `fake.ts`: deterministisch, ohne Netz; `spalten` → Vorschlag aus `spaltenVorschlag` + unscharfem Abgleich einer kleinen festen Liste („Ding“ → Bezeichnung, „Nr. intern“ → Inventarnummer, „Wann zuletzt angeschaut“ → Letzte Prüfung), Konfidenz 0,9 bzw. 0,6; `text` → je Zeile mit erkennbarer Inventarnummer ein Gerät, Datum nur mit erstem wörtlichem Datum der Zeile als Zitat; `bild` → genau ein festes Gerät („Akku-Bohrschrauber“, Hersteller „Beispiel GmbH“, Gruppe `elektro_ortsveraenderlich` 0,92), nie Datum. Der Fake **zeichnet die letzte Eingabe auf** (`letzteEingabe()`, nur für Tests).
- `prompt.ts`: Systemanweisung nach F-59 (deutsch), Werkzeug-Schemata; Gruppenliste aus `listeGeraetegruppen` (Schlüssel + Label).
- `pdf.ts`: `pdfText(inhalt)` mit `unpdf`: > `KI_PDF_MAX_BYTES` oder > `KI_PDF_MAX_SEITEN` → Fehler; mittlere Zeichen je Seite < 50 → `{ ok: false, fehler: 'ohne_text' }`; sonst Text mit Seitentrennern.

Abnahme: SDK gemockt – Erfolg mit Werkzeugaufruf, 429, 500, 401, Timeout, Antwort ohne Werkzeug → je erwartetes Ergebnis; gesendete Anfrage enthält kein `document`-Block, `model` aus Env, `max_tokens` gesetzt; Fake gleiche Eingabe → gleiche Ausgabe; `pdfText` mit beiden Fixtures. Statisch (`tests/ki-statisch.test.ts`): `@anthropic-ai/sdk` wird nur in `src/server/ki/claude.ts` importiert; `ANTHROPIC_API_KEY` kommt nur in `src/server/ki/index.ts`/`claude.ts` vor; nichts unter `src/app/**` oder `src/components/**` importiert `src/server/ki/*`.

### BE-39 Dienste KI, Demo, Datenzugriff und Actions

Dateien: `src/server/dienste-ki.ts` (neu, §15.9), `src/server/dienste-import.ts` (Signatur-Pfad für KI-Tabellen, Herkunft), `src/server/repo/demo/repository.ts` (KI-Methoden), `src/server/data.ts`, `src/server/actions.ts`, `tests/dienste-i4b.test.ts`, `tests/actions-i4b.test.ts`.

- `holeKiStatus`: `kiModus()`; Einstellung; `aufrufeHeute`; `verfuegbar = modus !== null && aktiv`.
- `setzeKiEinstellung`: `ki.einstellen`; `kiModus() === null` → Fehler „KI-Import ist nicht eingerichtet.“; einschalten nur mit `zustimmung`; speichert Version und Modell; Ereignis `ki_import_eingestellt`.
- `kiSpaltenVorschlagen(entwurf)`: `geraet.importieren` + `verfuegbar`; Signatur prüfen; `bekannteNamen` laden; `entferneNamenTabelle`; `kiAufrufReservieren` (null → Limit-Meldung, **kein** Aufruf); Adapter `spalten`; `pruefeKiAusgabe`; `kiAufrufAbschliessen`; Ergebnis: neue Zuordnung + `zuordnungKonfidenz`, Tabelle neu signiert mit `quelle = 'ki_tabelle'` und `ki.bereinigung`.
- `kiDokumentLesen(datei, bestaetigt)`: Typ PDF oder Bild (Magic Bytes `%PDF`, JPEG/PNG/WebP); Bild ohne `keineNamenBestaetigt` → Feldfehler; PDF → `pdfText` (ohne Text → Meldung ohne Aufruf und ohne Zähler) → `entferneNamenText` → Länge ≤ `KI_TEXT_MAX_ZEICHEN`; Reservieren, Aufruf, Prüfen, Abschließen; `kiGeraeteZuTabelle` → signierte Tabelle (`dateiTyp` `pdf`/`bild`). Die Datei wird nach der Anfrage nicht weiter referenziert (kein Cache, kein `globalThis`).
- Demo-Repository: Einstellung je Organisation (Default aus), Zähler je Organisation und Tag, `bekannteNamen` = Namen aller Demo-Mitgliedschaften + Prüfernamen der Demo-Nachweise.

Abnahme (Demo, Fake-Adapter):
- Ohne Einstellung → `kiSpaltenVorschlagen` abgelehnt, `holeImportKontext().ki.verfuegbar === false`; ADM schaltet ohne Zustimmung → Feldfehler; mit → aktiv, Ereignis; VER → `kiImportEinstellen` abgelehnt.
- Beispieldatei (I4a) mit KI-Spaltenvorschlag → `fake.letzteEingabe()` enthält weder „Erika Musterfrau“ noch einen Demo-Namen (Katrin Vogel, Dr. Jens Hartmann, Marco Lindner, Sabine Krüger, Tobias Berger, Jonas Richter, Aylin Demir) noch die Spalte „Verantwortlicher“, ≤ 5 Zeilen; Übernahme danach → Protokoll `quelle = 'ki_tabelle'`, Modell gesetzt, Herkunft `import`.
- PDF-Fixture → Vorschau mit KI-Zeilen, alle abgewählt; Datum nur mit Zitat; Übernahme gewählter Zeilen → Herkunft `ki_vorschlag`, `frist === null`, `herstellerfristMonate === null`.
- Foto ohne Bestätigung → Feldfehler, Zähler unverändert; mit → ein Vorschlag ohne Datum.
- 20 Aufrufe → 21. abgelehnt ohne Adapter-Aufruf; andere Organisation nicht betroffen; Folgetag wieder frei.
- Supabase-Modus ohne `ANTHROPIC_API_KEY` → `kiModus() === null`, `holeKiStatus() === null`, `/admin/ki`-Daten `notFound`.

### BE-40 Migration I4b

Dateien: `supabase/migrations/20261203000000_ki_import.sql`, `supabase/tests/rls_ki_import.test.sql`, `tests/sql/rls-szenario-i4b.sql`, `tests/migration.test.ts` (erweitert).

Inhalt:
- Herkunft-Check um `ki_vorschlag`; `ereignis.typ` um `ki_import_eingestellt`; `geraet_import.quelle` um `ki_tabelle`, `ki_dokument`; `geraet_import.datei_typ` um `pdf`, `bild`; Spalte `geraet_import.ki_modell text` (Pflicht bei KI-Quelle per Check); `geraete_importieren` akzeptiert Herkunft `ki_vorschlag` nur bei Quelle `ki_dokument`.
- Tabelle `ki_einstellung` (PK `organisation_id`), RLS nach `requirements.md` §6 „RLS I4b“; BEFORE-Trigger stempelt `geaendert_*`; AFTER-Trigger schreibt `ki_import_eingestellt` (`aktiv`, `zustimmungVersion`, `modell`); `aktiv = true` verlangt `zustimmung_version is not null` (Check).
- Tabelle `ki_aufruf` ohne Benutzerspalte; RLS an, keine Policies; Checks für `quelle`, `status`.
- RPCs (`security definer`, `search_path` gesetzt, `revoke … from public, anon`, `grant … to authenticated`): `ki_aufruf_reservieren(p_org, p_quelle, p_modell) returns uuid` – nur ADM/VER mit aktiver Einstellung; `pg_advisory_xact_lock(hashtext(p_org::text || app.heute()::text))`; Anzahl Zeilen mit `datum = app.heute()` und Status ≠ `abgelehnt` ≥ 20 → `null`; sonst Zeile `reserviert`. `ki_aufruf_abschliessen(p_id, p_status, p_token_ein, p_token_aus)` – nur Zeilen der eigenen Organisation im Status `reserviert`. `ki_bekannte_namen(p_org) returns text[]` – nur ADM/VER; `mitgliedschaft.anzeigename` (alle) ∪ `nachweis.pruefer_name` (alle) der Organisation.

Abnahme: statisch – RLS an auf beiden Tabellen, keine Policy auf `ki_aufruf`, keine `for delete`-Policy, neue Enum-Werte in Checks, `grant execute` an `anon` weiterhin genau einmal. SQL/pgTAP: VER schaltet Einstellung → Fehler; ADM ohne Version → Fehler; ADM mit → Ereignis; 21. Reservierung → `null`; PRF reserviert → 42501; `ki_bekannte_namen` als MA → 42501; `select * from ki_aufruf` als ADM → 0 Zeilen.

### BE-41 Supabase-Repository I4b

Dateien: `src/server/repo/supabase/repository.ts`, `src/server/repo/supabase/mapping.ts`, `tests/supabase-mapping.test.ts` (erweitert).

- Einstellung über Tabelle `ki_einstellung` (Upsert), Zähler über RPCs, `aufrufeHeute` über RPC-Rückgabe bzw. eigene schlanke RPC-Variante (`ki_aufrufe_heute(p_org) returns int`, ADM/VER – in BE-40 mit anlegen), `bekannteNamen` über `ki_bekannte_namen`; `GeraetImport.kiModell`.

Abnahme: Mapping-Tests; Fake-Supabase: `ki_aufruf_reservieren` → `null` wird als Limit-Meldung abgebildet. Echter Lauf erst nach G-7 (mit Testschlüssel und Testdaten ohne echte Namen).

### D-I4b Muster KI (designer)

Lieferung nach Tabelle „Designer zuerst“; dazu Texte: Zustimmungstext (Entwurf in §15.1, juristisch mit G-7 abstimmen), Foto-Hinweis, Fehler- und Limit-Meldungen, Kennzeichen „KI-Vorschlag“.

### FE-29 KI-Import einstellen

Dateien: `src/app/admin/ki/page.tsx`, `src/components/KiEinstellungForm.tsx` (neu), `src/components/VerwaltungNav.tsx` (Prop `zeigeKi?: boolean`, Tab „KI-Import“, `aktiv` um `'ki'` erweitert), `src/app/admin/mitglieder/page.tsx`, `src/app/admin/bereiche/page.tsx` (übergeben `zeigeKi={kiStatus !== null}`).

- Seite: `erfordereSitzung('ki.einstellen')`, `holeKiStatus()`; `null` → `notFound()`. Status, Modell, „heute {n} von {max}“, Zustimmungstext, Formular `kiImportEinstellen` (Felder `aktiv` = `ja`/`nein`, `zustimmung` Checkbox nur beim Einschalten), Bestätigung.

Abnahme: US-51 im Demo-Modus; mit Supabase-Dummy-Env ohne Schlüssel → 404 und kein Tab; ohne JavaScript bedienbar.

### FE-30 PDF und Typenschild-Foto mit KI

Dateien: `src/components/KiDokumentForm.tsx` (neu, Client), `src/components/ImportUploadForm.tsx` (zweite Quelle nur bei `kontext.ki?.verfuegbar`), `src/components/ImportAssistent.tsx` (Übergang KI-Ergebnis → Schritt 3 ohne Zuordnung, weil 1:1), `src/app/import/page.tsx` (`export const maxDuration = 60`).

- Auswahl „PDF“ oder „Foto des Typenschilds“; Foto: `accept="image/jpeg,image/png,image/webp"` (`capture="environment"` optional, keine Pflicht – P-09), Verkleinerung im Browser per `<canvas>` auf `KI_BILD_MAX_KANTE` und JPEG 0,85 vor dem Upload, > 20 MB vorher ablehnen; Hinweis „Fotografieren Sie nur das Typenschild …“; Pflicht-Checkbox `keineNamenBestaetigt` mit `KI_FOTO_BESTAETIGUNG`. PDF: Hinweis „Nur PDFs mit Text, keine Scans“.
- Senden an `kiDokumentLesen`; während der Anfrage „KI liest das Dokument … (bis zu einer Minute)“; Fehler und Limit als Meldung, Excel-Weg bleibt sichtbar.

Abnahme: US-53 im Demo-Modus (Fake); ohne aktive KI keinerlei KI-Elemente im HTML; 360/1280 px.

### FE-31 KI-Spaltenvorschlag und Kennzeichen

Dateien: `src/components/KiSpaltenVorschlag.tsx` (neu), `src/components/ImportZuordnung.tsx` (Knopf + Konfidenz je Zielfeld), `src/components/ImportVorschauTabelle.tsx` (Kennzeichen „KI-Vorschlag“, Konfidenz der Gerätegruppe in Prozent, Zitat zum Datum, Hinweis zur Bereinigung).

Abnahme: US-52, US-53 (Vorschau-Teil) im Demo-Modus; KI-Zeilen abgewählt; Konfidenz als Text; ohne aktive KI kein Knopf.

### QA-7

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (a) ohne Env (Demo, Fake), (b) mit Dummy-Supabase-Env ohne `ANTHROPIC_API_KEY` → keine KI-Elemente, Excel-Import läuft. Demo-Durchlauf: ADM schaltet KI ein (US-51); VER: Beispieldatei mit KI-Spaltenvorschlag (US-52), PDF-Fixture und Foto (US-53), Tageslimit per Test; Geräteakte zeigt Herkunft „KI-Vorschlag aus Dokument (bestätigt)“; Protokoll mit Quelle und Modell. Statische Tests BE-38. Echter Claude-Aufruf nur nach G-7 mit Testschlüssel und synthetischen Dateien, sonst als offen melden.

## 15. TypeScript-Vertrag Inkrement I4b

Verbindlich für BE und FE. „GEÄNDERT“ ersetzt die bisherige Definition vollständig; nicht Aufgeführtes gilt unverändert (inkl. §13).

### 15.1 `src/domain/types.ts`

```ts
// GEÄNDERT (I4b, F-62): + 'ki_vorschlag'
export const DATUMSHERKUNFT = ['nachweis', 'pruefbericht', 'plakette', 'import', 'ki_vorschlag', 'unbekannt'] as const;
// DATUMSHERKUNFT_LABEL.ki_vorschlag = 'KI-Vorschlag aus Dokument (bestätigt)'

// GEÄNDERT: IMPORT_DATEITYPEN = ['xlsx', 'csv', 'pdf', 'bild'] as const;
// GEÄNDERT: IMPORT_QUELLEN = ['datei', 'ki_tabelle', 'ki_dokument'] as const;
// GEÄNDERT: EREIGNIS_TYPEN + 'ki_import_eingestellt'; EREIGNIS_LABEL.ki_import_eingestellt = 'KI-Import eingestellt'
// GEÄNDERT: AKTIONEN + 'ki.einstellen'

export type KiModus = 'claude' | 'fake' | null;

export const KI_QUELLEN = ['tabelle', 'pdf', 'bild'] as const; // Q-78: 'bild' streichen = Fotos aus
export type KiQuelle = (typeof KI_QUELLEN)[number];

export const KI_MODELL_STANDARD = 'claude-sonnet-5-5';
export const KI_MAX_AUFRUFE_TAG = 20;
export const KI_MAX_AUSGABE_TOKEN = 8_000;
export const KI_ZEITLIMIT_MS = 60_000;
export const KI_BEISPIELZEILEN = 5;
export const KI_MAX_VORSCHLAEGE = 200;
export const KI_PDF_MAX_BYTES = 10 * 1024 * 1024;
export const KI_PDF_MAX_SEITEN = 20;
export const KI_TEXT_MAX_ZEICHEN = 60_000;
export const KI_BILD_MAX_BYTES = 5 * 1024 * 1024; // nach Verkleinerung
export const KI_BILD_MAX_KANTE = 1568;
export const KI_GRUPPE_SCHWELLE = 0.8;

export const KI_ZUSTIMMUNG_VERSION = 1;
/** Entwurf; endgültige Fassung D-I4b + G-7. Platzhalter {betrieb}, {modell}. */
export const KI_ZUSTIMMUNG_TEXT: string;
export const KI_FOTO_BESTAETIGUNG = 'Auf dem Foto sind keine Personen und keine Namen zu sehen (nur das Typenschild).';

export interface KiEinstellung {
  organisationId: Id;
  aktiv: boolean; // Default false
  zustimmungVersion: number | null;
  modell: string | null; // Modell bei der Einschaltung
  geaendertVon: Id | null;
  geaendertVonName: string | null;
  geaendertAm: IsoDateTime | null;
}

export interface KiStatus {
  modus: Exclude<KiModus, null>;
  modell: string;
  einstellung: KiEinstellung;
  verfuegbar: boolean; // einstellung.aktiv
  aufrufeHeute: number;
  maxAufrufe: number; // KI_MAX_AUFRUFE_TAG
}

export interface KiZeilenMeta {
  gruppeVorschlag: { schluessel: string; label: string; konfidenz: number } | null;
  datumZitat: string | null;
  entfernt: ImportZielfeld[]; // wegen Personenbezug verworfene Felder
}

export interface KiTabellenMeta {
  modell: string;
  quelle: KiQuelle;
  bereinigung: { spaltenEntfernt: string[]; ersetzungen: number };
  zeilen: { nr: number; meta: KiZeilenMeta }[]; // nur ki_dokument; bei ki_tabelle []
}

// GEÄNDERT: ImportTabelle.ki: KiTabellenMeta | null
// GEÄNDERT: ImportZeilenErgebnis.ki: KiZeilenMeta | null
// GEÄNDERT: ImportKontext + ki: KiStatus | null (null = kiModus() === null)
// GEÄNDERT: ImportDateiState + zuordnungKonfidenz?: Partial<Record<ImportZielfeld, number>>
```

### 15.2 `src/domain/schemas.ts` (Ergänzungen)

```ts
export const kiEinstellungSchema = z
  .object({ aktiv: z.enum(['ja', 'nein']), zustimmung: checkbox })
  .refine((v) => v.aktiv === 'nein' || v.zustimmung, { message: 'Bitte bestätigen Sie den Text.', path: ['zustimmung'] });

export const kiDokumentSchema = z.object({ keineNamenBestaetigt: checkbox }); // Pflicht nur bei Bildern (Dienst prüft)
// kiSpaltenVorschlagen nutzt importPruefenSchema (entwurfJson)
// GEÄNDERT: importEntwurfSchema erlaubt quelle/ki/dateiTyp nach §15.1
```

### 15.3 `src/domain/rechte.ts` (Ergänzungen)

```ts
// RECHTE['ki.einstellen'] = ['admin'];
// KI nutzen: can(rolle, 'geraet.importieren') && kiStatus?.verfuegbar (kein eigenes Recht)
```

### 15.4 `src/domain/ki-import.ts` (neu, rein)

```ts
export const PERSONEN_SPALTEN_MUSTER: readonly RegExp[]; // F-61 (a), auf normalisierte Köpfe
export const PERSONEN_BEZEICHNER_MUSTER: readonly RegExp[]; // F-61 (c)
export const EMAIL_MUSTER: RegExp;
export const TELEFON_MUSTER: RegExp;

export interface Bereinigung { spaltenEntfernt: string[]; ersetzungen: number }

/** F-61 (a)–(d) für Spaltenvorschlag: Köpfe + höchstens KI_BEISPIELZEILEN Zeilen. */
export function entferneNamenTabelle(
  spalten: readonly string[],
  zeilen: readonly string[][],
  bekannteNamen: readonly string[],
): { spalten: string[]; spaltenIndex: number[]; zeilen: string[][]; bereinigung: Bereinigung };

/** F-61 (b)–(d) für PDF-Text. */
export function entferneNamenText(text: string, bekannteNamen: readonly string[]): { text: string; bereinigung: Bereinigung };

/** F-62: Zod-Prüfung, Gruppe nur aus Liste, Datum nur mit Zitat im Quelltext (bild: nie), Namen/E-Mail in Feldern verwerfen. */
export function pruefeKiAusgabe(
  roh: unknown,
  kontext: {
    art: KiEingabe['art'];
    gruppen: readonly { schluessel: string; label: string }[];
    quelltext: string | null; // bereinigter Text bzw. Tabelle als Text; null bei bild
    bekannteNamen: readonly string[];
    heute: IsoDate;
    spaltenAnzahl: number; // nur art 'spalten'
  },
): { ok: true; ausgabe: KiAusgabe; verworfen: string[] } | { ok: false; fehler: string };

/** F-60: Vorschläge → Tabelle mit festen Spalten (ohne signatur). */
export function kiGeraeteZuTabelle(
  geraete: KiGeraetVorschlag[],
  datei: { name: string; groesse: number; sha256: string; typ: 'pdf' | 'bild' },
  meta: { modell: string; quelle: KiQuelle; bereinigung: Bereinigung },
): Omit<ImportTabelle, 'signatur'>;

/** Zuordnung 1:1 für Tabellen aus kiGeraeteZuTabelle. */
export function kiZuordnungFuerTabelle(t: Pick<ImportTabelle, 'spalten'>): ImportZuordnung;
```

`KiEingabe`, `KiAusgabe`, `KiGeraetVorschlag` sind in `src/server/ki/types.ts` definiert und werden von der Domäne nur als Typ importiert (`import type`) – alternativ dort nach `src/domain/types.ts` verschieben, wenn der Linter Importe aus `src/server` in `src/domain` verbietet (BE-36 entscheidet, Vertrag gilt für beide Orte gleich).

### 15.5 `src/server/ki/types.ts` (neu, vollständig in BE-36)

```ts
export interface KiKatalogGruppe { schluessel: string; label: string }

export type KiEingabe =
  | { art: 'spalten'; spalten: string[]; beispiele: string[][]; zielfelder: ImportZielfeld[] } // ohne herstellerfrist*
  | { art: 'text'; text: string; gruppen: KiKatalogGruppe[] } // PDF-Text nach Namensentfernung
  | { art: 'bild'; daten: Uint8Array; mime: 'image/jpeg' | 'image/png' | 'image/webp'; gruppen: KiKatalogGruppe[] };

export interface KiGeraetVorschlag {
  bezeichnung: string | null;
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  inventarnummer: string | null;
  baujahr: number | null;
  geraetegruppe: { schluessel: string; konfidenz: number } | null;
  letztePruefung: { datum: IsoDate; zitat: string } | null;
}

export type KiAusgabe =
  | { art: 'spalten'; zuordnung: { zielfeld: ImportZielfeld; spalte: number; konfidenz: number }[]; kopfzeile: number | null }
  | { art: 'geraete'; geraete: KiGeraetVorschlag[] };

export type KiFehler = 'zeitueberschreitung' | 'rate_limit' | 'anbieter_fehler' | 'konfiguration' | 'ungueltige_antwort';

export interface KiAdapter {
  readonly name: 'claude' | 'fake';
  readonly modell: string;
  analysiere(
    eingabe: KiEingabe,
    opt: { signal?: AbortSignal },
  ): Promise<{ ok: true; roh: unknown; tokenEin: number; tokenAus: number } | { ok: false; fehler: KiFehler }>;
}

// src/server/ki/index.ts
export function kiModus(): KiModus;
export function kiModell(): string;
export function holeKiAdapter(): KiAdapter | null;

// src/server/import/pdf.ts
export async function pdfText(inhalt: Uint8Array): Promise<{ ok: true; text: string; seiten: number } | { ok: false; fehler: 'zu_gross' | 'zu_viele_seiten' | 'ohne_text' | 'unlesbar' }>;
```

### 15.6 `src/server/repo/types.ts` (Ergänzungen)

```ts
holeKiEinstellung(organisationId: Id): Promise<KiEinstellung>; // fehlt → aktiv false
speichereKiEinstellung(organisationId: Id, aktiv: boolean, zustimmungVersion: number | null, modell: string | null): Promise<KiEinstellung>;
kiAufrufReservieren(organisationId: Id, quelle: KiQuelle, modell: string, heute: IsoDate): Promise<Id | null>; // null = Limit
kiAufrufAbschliessen(id: Id, status: 'ok' | 'fehler', tokenEin: number | null, tokenAus: number | null): Promise<void>;
kiAufrufeHeute(organisationId: Id, heute: IsoDate): Promise<number>;
bekannteNamen(organisationId: Id): Promise<string[]>; // F-61 (b); verlässt den Server nie
```

### 15.7 `src/server/data.ts` (Ergänzungen)

```ts
/** null, wenn kiModus() === null. Sonst Status der Organisation (ADM und VER; andere Rollen null). */
export async function holeKiStatus(): Promise<KiStatus | null>;
// GEÄNDERT: holeImportKontext() füllt ImportKontext.ki
```

### 15.8 `src/server/actions.ts` (Ergänzungen)

```ts
/** ki.einstellen; kiModus() !== null. Felder aktiv ('ja' | 'nein'), zustimmung (checkbox, Pflicht bei 'ja').
 *  Erfolg: revalidatePath('/admin/ki', '/import'), { status: 'ok', meldung: 'KI-Import eingeschaltet' | 'KI-Import ausgeschaltet' }. */
export async function kiImportEinstellen(prev: ActionState, formData: FormData): Promise<ActionState>;

/** geraet.importieren + KI verfügbar. Feld entwurfJson. Erfolg: { status: 'ok', tabelle (quelle 'ki_tabelle', neu signiert),
 *  zuordnung, zuordnungKonfidenz }. Limit → { status: 'fehler', meldung: 'Das Tageslimit für KI-Vorschläge ist erreicht. …' }. */
export async function kiSpaltenVorschlagen(prev: ImportDateiState, formData: FormData): Promise<ImportDateiState>;

/** geraet.importieren + KI verfügbar. Felder datei (PDF ≤ KI_PDF_MAX_BYTES oder Bild ≤ KI_BILD_MAX_BYTES), keineNamenBestaetigt
 *  (Pflicht bei Bild). Erfolg: { status: 'ok', tabelle (quelle 'ki_dokument'), zuordnung (1:1) }. */
export async function kiDokumentLesen(prev: ImportDateiState, formData: FormData): Promise<ImportDateiState>;
```

`importPruefen` und `importUebernehmen` (§13.8) bleiben die einzigen Wege zur Vorschau und zum Speichern.

### 15.9 Dienste (intern, BE)

```ts
// src/server/dienste-ki.ts
export async function holeKiStatus(sitzung: Sitzung, repo: Repository, heute: IsoDate): Promise<KiStatus | null>;
export async function setzeKiEinstellung(sitzung: Sitzung, repo: Repository, aktiv: boolean, zustimmung: boolean): Promise<ActionState>;
export async function kiSpaltenVorschlagen(sitzung: Sitzung, repo: Repository, adapter: KiAdapter, entwurf: ImportEntwurf, heute: IsoDate): Promise<ImportDateiState>;
export async function kiDokumentLesen(sitzung: Sitzung, repo: Repository, adapter: KiAdapter, datei: HochgeladeneDatei, keineNamenBestaetigt: boolean, heute: IsoDate): Promise<ImportDateiState>;
```

### 15.10 Routen I4b

| Route | Besitzer | Zugriff |
|---|---|---|
| `/admin/ki` | FE (FE-29) | `ki.einstellen` und `kiModus() !== null`, sonst 404 |
| `/import` | FE (FE-30, FE-31) | wie §13.10; KI-Elemente nur bei `kontext.ki?.verfuegbar`; `maxDuration = 60` |

### 15.11 Umgebungsvariablen I4b

| Variable | Pflicht für | Hinweis |
|---|---|---|
| `ANTHROPIC_API_KEY` | KI-Modus `claude` (Supabase-Modus) | **erst nach Gate G-7** in Umgebungen mit echten Daten; nur serverseitig; im Demo-Modus ignoriert (Fake) |
| `KI_MODELL` | optional | Default `claude-sonnet-5-5` (Q-83) |

## 16. Inkrement I4 (Rest): I4c Export · I4d Sofortmeldung · I4e Gerätelebenszyklus – Pakete

Fachregeln F-66 bis F-85, User Stories US-15, US-55 bis US-68, Rechte-Matrix (Zeilen I4), RLS I4, Datenmodell (I4-Zeilen), Datenkatalog §6a, offene Fragen Q-85 bis Q-106, Gate G-5b: `docs/requirements.md`. Vertrag: §17 unten. Entscheidungen Max 01.12.2026: Export zuerst; Sofortmail bei gefährlichem Mangel; FE-15a freigegeben.

**Reihenfolge der Teile:** I4c (Export + FE-15a) → QA-8a → Commit; I4d (Sofortmeldung + R-I3-1) → QA-8b → Commit; I4e (Lebenszyklus) → QA-8c → Commit. BE-48 und BE-50 (I4d) dürfen schon während I4c laufen, weil sie keine Dateien mit I4c teilen.

**Nicht in dieser Runde:** Löschen von Nachweisen/Geräten/Dokumenten, Prüfarten nachträglich ändern, serverseitiges PDF, Export-Liste in der App, Sofortmails außer „gefährlich“, signierter Direkt-Upload (Q-104, eigenes Paket nach G-5b-Befund), Betriebsanleitung für MA/QR-Seite.

### 16.0 Code-Stand (geprüft 01.12.2026, main b7c6833)

| Thema | Befund | Folge |
|---|---|---|
| Excel schreiben | `write-excel-file` `^4.1.1` nur als devDependency (Fixtures I4a); `read-excel-file` 9.3.20 und `fflate` 0.8.3 sind Laufzeit-Abhängigkeiten (`fflate` in `src/server/import/zip.ts`, `zipSync`) | Q-85: `write-excel-file` exakt gepinnt in `dependencies` (BE-42); `fflate` auch im Browser für das ZIP (keine neue Abhängigkeit) |
| PDF | Kein PDF-Erzeuger; `src/server/pdf.ts` hat nur `platzhalterPdf` (Demo-Nachweise) und `sha256Hex`; Etiketten als Druckseite (`src/app/etiketten/druck.css`) | Bericht als Druckseite (Q-86) nach Etiketten-Muster |
| Nachweis-PDF ausliefern | `src/app/api/nachweise/[id]/route.ts` liefert das ganze PDF im Body (Rechte über `holeNachweisPdf`) | ZIP lädt darüber (F-70). **Befund Q-104:** Vercel begrenzt Antworten und Anfragen auf 4,5 MB, Nachweise dürfen 10 MB haben (`next.config.ts` `bodySizeLimit` 11 MB) – in G-5b prüfen |
| Rechte | `RECHTE` (`src/domain/rechte.ts`) ohne Export-Aktion; Matrix hatte „export (I4)“ | neue Aktionen `export.erstellen`, `geraet.reaktivieren`, `aufbewahrung.einstellen` |
| Ereignisse | `ereignis.typ`-Check zuletzt in `20261203000000_ki_import.sql`; `geraet_angelegt` speichert **kein** Anfangs-Prüfdatum; `frist_freigegeben` speichert `alt`/`neu` (Snapshot) | Rekonstruktion nach F-67 mit dokumentierter Grenze (Nr. 8) |
| Mailversand | `mail_versand.lauf_id not null`, `unique (organisation_id, empfaenger_benutzer_id, lauf_datum)`, `art`-Check nur Lauf-Arten, Posten-`stufe`-Regex ohne `gefaehrlich` (`20261130000000_inkrement3.sql`); `MailVersand.laufId: Id`; kein `after()` im Code | BE-50 öffnet die Tabellen für `mangel_sofort` (partieller Unique-Index, `on conflict` der Lauf-RPC anpassen); `after()` aus `next/server` (Next 15.5) über eine Hilfe `nachDerAntwort` |
| R-I3-1 | `ProtokollPosten` ohne `inSumme`; `POSTEN_IN_SUMME_LABEL` ungenutzt; Spalte `in_summe` gespeichert | in I4d (BE-49, BE-50, FE-35) |
| Ausmustern | `BETRIEBSSTATUS` kennt `ausgemustert`, `WAEHLBARER_BETRIEBSSTATUS` nicht; `BetriebsstatusForm` blendet sich bei `ausgemustert` aus; keine Spalte für Zeitpunkt/Grund | eigene Aktion + Spalten `ausgemustert_am`/`_grund` (BE-56) |
| Etikett-Plakette | `Etikett.tsx`: `EtikettPlakette = 'statusfarbe'`; `etiketten/page.tsx`: `PLAKETTE = 'statusfarbe'`; `Pruefplakette` ohne Prop `druck` | FE-15a |
| Geräteakte | `src/app/geraete/[id]/page.tsx` bindet `BetriebsstatusForm`, `GeraetVerschiebenForm`, `NachweisListe`, `VerlaufListe` ein; `VerlaufListe.beschreibung()` ist ein erschöpfender `switch` über `EreignisTyp` | neue Ereignistypen brechen den FE-Typecheck → BE-42/BE-52 ergänzen dort ausnahmsweise den minimalen `case` |

### 16.0.1 Dateibesitz

| Besitzer | Dateien |
|---|---|
| backend-dev | `src/domain/**` (neu `stichtag.ts`, `export.ts`, `mangel-sofort.ts`, `lebenszyklus.ts`), `src/server/**` (neu `src/server/export/xlsx.ts`, `src/server/dienste-export.ts`, `src/server/erinnerungen/mangel-sofort.ts`, `src/server/nach-antwort.ts`, `src/server/dienste-lebenszyklus.ts`, `src/server/dienste-dokumente.ts`), `src/app/api/**` (neu `api/export/xlsx`, `api/export/manifest`, `api/dokumente/[id]`), `supabase/**`, `tests/**`; **ausnahmsweise** `package.json` + Lockfile nur in BE-42 (Q-85) und die minimalen `case`-Zweige in `src/components/VerlaufListe.tsx` nur in BE-42 und BE-52 |
| frontend-dev | FE-15a: `src/components/Pruefplakette.tsx`, `src/components/Etikett.tsx`, `src/app/etiketten/page.tsx` · FE-32: `src/app/export/page.tsx`, `src/components/ExportFormular.tsx`, `src/components/AppHeader.tsx` · FE-33: `src/app/export/bericht/page.tsx`, `src/app/export/bericht/bericht.css`, `src/components/ExportBericht.tsx` · FE-34: `src/components/ExportZip.tsx`, `src/components/ExportFormular.tsx` · FE-35: `src/components/ProtokollTabelle.tsx`, `src/components/BenachrichtigungKarte.tsx`, `src/app/einstellungen/benachrichtigungen/page.tsx` · FE-36: `src/app/geraete/[id]/page.tsx`, `src/components/{AusmusternForm,ReaktivierenForm}.tsx` (neu), `src/components/BetriebsstatusBadge.tsx`, `src/components/GeraeteFilter.tsx`, `src/components/GeraeteTabelle.tsx`, `src/app/geraete/page.tsx`, `src/components/TokenAktionen.tsx`, `src/components/VerlaufListe.tsx` · FE-37: `src/app/geraete/[id]/bearbeiten/page.tsx` (neu), `src/components/StammdatenForm.tsx` (neu), `src/app/geraete/[id]/page.tsx`, `src/components/VerlaufListe.tsx` · FE-38: `src/components/{DokumenteAbschnitt,DokumentHochladenForm}.tsx` (neu), `src/app/geraete/[id]/page.tsx`, `src/components/VerlaufListe.tsx` · FE-39: `src/app/admin/aufbewahrung/page.tsx` (neu), `src/components/AufbewahrungForm.tsx` (neu), `src/components/VerwaltungNav.tsx` |
| designer | `docs/design/**` |
| niemand ohne Absprache | `next.config.*`, `tsconfig.json`, `eslint.config.*`, `src/app/globals.css`, `vercel.json`, `.env.example` (keine neuen Variablen in dieser Runde) |

- **Parallel möglich (keine gemeinsamen Dateien):** BE-43, BE-44, BE-46, BE-48, BE-50 nach BE-42; BE-45 und BE-49; BE-53 und BE-56 nach BE-52; FE-15a zu allem; FE-32, FE-33, FE-35, FE-39 untereinander; FE-39 zu FE-36–FE-38.
- **Nacheinander:** BE-45 nach BE-43 + BE-44 · BE-47 nach BE-45 + BE-46 · BE-49 nach BE-48 · BE-51 nach BE-47 (gemeinsame `mapping.ts`), BE-49, BE-50 · BE-52 nach BE-45 + BE-49 (gemeinsame `types.ts`, `data.ts`, `actions.ts`, Demo-Repository) · BE-54 → BE-55 → BE-57 (gemeinsame Dienste-, Demo-, `data.ts`-, `actions.ts`-Dateien) · BE-56 nach BE-46 (Ereignistyp-Check muss `export_erstellt` enthalten) · BE-58 nach BE-56 · BE-59 nach BE-51, BE-57, BE-58 · FE-34 nach FE-32 (`ExportFormular.tsx`) · FE-36 → FE-37 → FE-38 (`geraete/[id]/page.tsx`, `VerlaufListe.tsx`) · FE-33 nach FE-15a (Druckvariante der Plakette, Q-106).
- Migrationen (Zeitstempel und Reihenfolge fest): `20261204000000_export.sql` (BE-46), `20261205000000_mangel_sofort.sql` (BE-50), `20261206000000_lebenszyklus.sql` (BE-56), `20261207000000_dokumente.sql` (BE-58). Jede ersetzt den `ereignis.typ`-Check nur, wenn sie Typen hinzufügt, und enthält dann alle bisherigen. Statische Tests je Migration in einer eigenen Datei (`tests/migration-{export,mangel-sofort,lebenszyklus,dokumente}.test.ts`); `tests/migration.test.ts` bleibt unverändert und prüft weiterhin alle Dateien (z. B. `grant … to anon` genau einmal).

### 16.0.2 Designer zuerst (D-I4)

Der designer liefert in `docs/design/designsystem.md` (neue Abschnitte §8.x) und `docs/design/umsetzung.md` (Pakete D-I4c, D-I4d, D-I4e); die Mail-Vorlage in `docs/design/mail-vorlagen.md`. Ohne Lieferung gelten die Defaults in der Spalte rechts.

| Paket | Designer vorher? | Was der designer liefert | Default ohne Lieferung |
|---|---|---|---|
| FE-15a | nein | liegt vor (`umsetzung.md` FE-15a, designsystem §5.3/§9.7) | – |
| FE-32 Export-Seite | ja (D-I4c) | Formular (Stichtag, Bereiche als Checkboxen, „Ausgemusterte einschließen“, Umfang Nachweise), drei Aktionen mit Erklärsatz je Format, Grenzen als Hilfetext, Platz für ZIP-Fortschritt; Navigationseintrag „Export“ (Position) | Muster Formular §8.x der Erinnerungs-Einstellungen; „Export“ nach „Mängel“ |
| FE-33 Prüfbericht | ja (D-I4c) | A4-Drucklayout: Kopf, Zusammenfassung, Tabelle je Bereich mit Plakette (Druckvariante), Spaltenbreiten, Wiederholung des Tabellenkopfs, Abschnitt Mängel, Fuß; Bildschirmleiste „Drucken / Als PDF speichern“ | Etiketten-Druckmuster §8.17, Tabelle §8.10 |
| FE-34 ZIP | ja, klein (D-I4c) | Fortschritt „{n} von {m}“, Abbrechen, Fehlerliste, Hinweis ohne JavaScript | `<progress>` + Textzeile |
| BE-48 Mail-Vorlage | ja (D-I4d, im Mail-Gerüst D-I3a) | Sofortmeldung: Kopf mit Band „Nicht verwenden“, Gerätezeile, Meldung (Zeit, Rolle), Handlung, Knopf „Mangel öffnen“, Pflicht-Fußzeile; Textteil | Gerüst D-I3a mit einer Postenzeile in Gruppe „Nicht verwenden“ |
| FE-35 Protokoll/Benachrichtigungen | nein | Muster vorhanden (Karte Pflicht, Kennzeichen-Badge) | `Kennzeichen`-Komponente für „in Summe genannt“ |
| FE-36 Ausmustern | ja (D-I4e) | Disclosure in der Geräteakte (wie „Aufkleber erneuern“, E-5) mit Folgenliste, Begründung, Pflicht-Checkbox; Kennzeichen „Ausgemustert“ (Text + Symbol) für Kopf, Liste, QR-Band; Filter-Chip „Ausgemusterte anzeigen“ | Disclosure-Muster E-5, `BetriebsstatusBadge` mit neuem Wert |
| FE-37 Stammdaten | ja, klein (D-I4e) | Formularseite wie „Gerät anlegen“ ohne Prüfarten; Folgen-Hinweis bei Kategoriewechsel | `GeraetAnlegenForm`-Muster |
| FE-38 Dokumente | ja, klein (D-I4e) | Abschnitt „Betriebsanleitung“ in der Akte: Liste, Upload-Disclosure, Herstellerfrist-Hinweis | `NachweisListe`-Muster |
| FE-39 Aufbewahrung | nein | Radio „Unbegrenzt“ / „{n} Jahre“, Erklärtext F-82 | Muster `/admin/ki` |

### 16.0.3 Reihenfolge

```
I4c  BE-42 ──┬── BE-43 ──┬── BE-45 ──┬── BE-47 ──┐
             ├── BE-44 ──┘           │           │
             └── BE-46 ──────────────┘           │
     FE-15a ───────────── FE-33* ────────────────┼── QA-8a ── Commit
     D-I4c ──┬── FE-32 ── FE-34 ─────────────────┘
             └── FE-33*            (FE kompiliert gegen Stubs ab BE-42, Daten ab BE-45)

I4d  BE-42 ──┬── BE-48 ── BE-49 ──┬── BE-51 (nach BE-47) ──┐
             └── BE-50 ───────────┘                        ├── QA-8b ── Commit
     D-I4d ── BE-48 (HTML-Teil);  BE-42 ── FE-35 ───────────┘

I4e  BE-45 + BE-49 ── BE-52 ──┬── BE-53 ── BE-54 ── BE-55 ── BE-57 ──┬── BE-59 ──┐
                              └── BE-56 (nach BE-46) ── BE-58 ────────┘           ├── QA-8c ── Commit
     D-I4e ──┬── FE-36 ── FE-37 ── FE-38 ───────────────────────────────────────────┤
     BE-52 ──┴── FE-39 ─────────────────────────────────────────────────────────────┘
```

\* FE-33 nach FE-15a und D-I4c.

| Paket | Besitzer | Inhalt | Hängt ab von | Parallel |
|---|---|---|---|---|
| BE-42 | backend-dev | Vertrag I4c + I4d: Typen, Schemas, Rechte, Repository-Interfaces, Stubs, `write-excel-file` als Abhängigkeit, `VerlaufListe`-Minimalfall | Freigabe Q-85 | – |
| BE-43 | backend-dev | Domäne Stichtag `standZumStichtag` + Tests | BE-42 | ja (BE-44, BE-46, BE-48, BE-50) |
| BE-44 | backend-dev | Export-Inhalt (Zeilen, Texte, Pfade, LIESMICH) + Excel-Datei + Tests | BE-42 | ja (BE-43, BE-46, BE-48, BE-50) |
| BE-45 | backend-dev | Export-Dienst, Demo-Daten F-73, `data.ts`, Routen `xlsx`/`manifest` + Tests | BE-43, BE-44 | ja (BE-49) |
| BE-46 | backend-dev | Migration Export: Ereignistyp, RPC `export_protokollieren`, pgTAP | BE-42 | ja |
| BE-47 | backend-dev | Supabase-Repository Export + Mapping | BE-45, BE-46 | – |
| BE-48 | backend-dev | Domäne Sofortmeldung (Empfängerplan) + Mail-Vorlage + Tests | BE-42 (HTML: D-I4d) | ja (BE-43, BE-44, BE-46, BE-50) |
| BE-49 | backend-dev | Sofortversand, Auslöser in Actions, `nachDerAntwort`, Nachholung im Lauf, Demo-System-Repository, Protokoll `inSumme` + Tests | BE-48 | ja (BE-45) |
| BE-50 | backend-dev | Migration Sofortmeldung: `mail_versand`/`erinnerung_posten` öffnen, RPC `mangel_sofort_reservieren`, `mail_protokoll` mit `in_summe`, pgTAP | BE-42 | ja |
| BE-51 | backend-dev | Supabase-System-Repository Sofortmeldung + Mapping | BE-47, BE-49, BE-50 | – |
| BE-52 | backend-dev | Vertrag I4e: Typen, Schemas, Rechte, Interfaces, Stubs, `VerlaufListe`-Minimalfälle | BE-45, BE-49 | – |
| BE-53 | backend-dev | Domäne Lebenszyklus + Nutzung/Kompakt „Ausgemustert“ + Tests | BE-52 | ja (BE-56) |
| BE-54 | backend-dev | Dienste Ausmustern/Rücknahme, Sperren in allen Diensten, Listen-Filter, Demo + Tests | BE-53 | ja (BE-56, BE-58) |
| BE-55 | backend-dev | Dienste Stammdaten/Kategorie und Aufbewahrung, Demo + Tests | BE-54 | ja (BE-56, BE-58) |
| BE-56 | backend-dev | Migration Lebenszyklus: Spalten, Sperr-Trigger, RPCs, `aufbewahrung_einstellung`, Ereignistypen, pgTAP | BE-52, BE-46 | ja (BE-53–BE-55) |
| BE-57 | backend-dev | Dokumente: Dienst, Demo-Speicher, Action, Route `/api/dokumente/[id]` + Tests | BE-55 | ja (BE-58) |
| BE-58 | backend-dev | Migration Dokumente: `geraet_dokument`, Bucket `dokumente`, Policies, pgTAP | BE-56 | ja (BE-54, BE-55, BE-57) |
| BE-59 | backend-dev | Supabase-Repository I4e + Mapping | BE-51, BE-57, BE-58 | – |
| D-I4 | designer | D-I4c, D-I4d, D-I4e nach 16.0.2 (D-I4c zuerst) | – | ja |
| FE-15a | frontend-dev | Prüfplakette Druckvariante, Etikett auf `'druck'` | – (Freigabe liegt vor) | ja, zu allem |
| FE-32 | frontend-dev | `/export` Formular, Excel- und Bericht-Aktionen, Navigation | BE-42, D-I4c | ja (FE-33, FE-35, FE-39) |
| FE-33 | frontend-dev | `/export/bericht` Druckseite | BE-42, D-I4c, FE-15a | ja (FE-32, FE-35) |
| FE-34 | frontend-dev | ZIP im Browser | FE-32, BE-45 | ja (FE-35) |
| FE-35 | frontend-dev | Versandprotokoll (neue Art, „in Summe genannt“), Benachrichtigungen mit zweiter Pflicht-Karte | BE-42 | ja (FE-32–FE-34) |
| FE-36 | frontend-dev | Ausmustern/Rücknahme in der Akte, Kennzeichen „Ausgemustert“, Listenfilter, QR-Aktionen | BE-52, D-I4e | ja (FE-39) |
| FE-37 | frontend-dev | `/geraete/[id]/bearbeiten` Stammdaten und Kategorie | FE-36 | ja (FE-39) |
| FE-38 | frontend-dev | Abschnitt Betriebsanleitung in der Akte | FE-37 | ja (FE-39) |
| FE-39 | frontend-dev | `/admin/aufbewahrung` + Tab | BE-52 | ja (FE-36–FE-38) |
| QA-8a | test-runner | I4c + FE-15a: typecheck, lint, test, build; Demo US-55–US-59, US-67 | BE-42–BE-47, FE-15a, FE-32–FE-34 | – |
| QA-8b | test-runner | I4d: Demo US-60, US-61, US-68 | BE-48–BE-51, FE-35 | – |
| QA-8c | test-runner | I4e: Demo US-62–US-66 | BE-52–BE-59, FE-36–FE-39 | – |

---

### 16.1 Teil I4c – Export zum Stichtag (+ FE-15a)

#### BE-42 Vertrag I4c und I4d

Dateien: `package.json` + Lockfile (`write-excel-file` aus `devDependencies` nach `dependencies`, exakt gepinnt auf die installierte 4.x-Version), `src/domain/types.ts` (§17.1 Teil A und B), `src/domain/schemas.ts` (§17.2 A/B), `src/domain/rechte.ts` (§17.3: `export.erstellen`), `src/domain/stichtag.ts` und `src/domain/export.ts` (§17.4: Konstanten, Spaltendefinitionen und Texte fertig; Funktionen `throw new Error('nicht implementiert (BE-43/BE-44)')`), `src/domain/mangel-sofort.ts` (§17.5: Konstanten, Typen fertig; Funktionen `… (BE-48)`), `src/server/export/xlsx.ts` (Stub), `src/server/repo/types.ts` (§17.7 A/B), Demo-/Supabase-Repository und -System-Repository (neue Methoden `throw … (BE-45/BE-47/BE-49/BE-51)`), `src/server/data.ts` (§17.8, Stubs), `src/components/VerlaufListe.tsx` (nur `case 'export_erstellt': return { titel, details };`), `tests/rechte.test.ts`. `MailVersand.laufId` wird `Id | null`; bestehender Code bleibt lauffähig (Lauf-Versände setzen weiter eine ID).

Abnahme: `npm run typecheck` im ganzen Projekt grün; bestehende Tests grün; `tests/rechte.test.ts`: `export.erstellen` ADM, SIF, VER true, PRF, MA false; `darfAbbestellen(r, 'mangel_sofort') === false` für alle Rollen; `npm audit --omit=dev` ohne hohe/kritische Befunde; `npm ls write-excel-file` zeigt keine native Abhängigkeit (sonst Stopp und Rückfrage, Fallback Q-85).

#### BE-43 Domäne Stichtag

Dateien: `src/domain/stichtag.ts`, `tests/stichtag.test.ts`. Rein, kein `Date.now()`; nutzt die bestehenden Statusfunktionen (`berechneStatusImKontext`, `anlassErledigtDurch`, `gesamtStatus` bzw. deren Domänen-Pendants), keine zweite Statuslogik.

Abnahme (je Fall ein Test; heute = 2026-12-01; Zeitzone Europe/Berlin):
- Frist: Snapshots 12 Monate (`freigegebenAm` 2026-05-15T10:00) und 6 Monate (2026-10-12T09:00, aktuell) → S 2026-08-23 → 12; S 2026-10-12 → 6 (Ende des Tages); S 2026-05-14 → `null` („Frist über GBU festlegen“). Freigabe 2026-10-12T23:30 Berlin (= 21:30 UTC) zählt für S 2026-10-12.
- Letzte Prüfung: gespeichert `import` 2025-03-01 + Nachweis bestanden 2026-06-01 → S 2026-01-01 → 2025-03-01/`import`; S 2026-06-01 → 2026-06-01/`nachweis`. Gespeichert `nachweis` 2026-06-01, älterer Nachweis 2025-06-01 → S 2026-01-01 → 2025-06-01. Nachweis `nicht_bestanden` 2026-07-01 → ändert die letzte Prüfung nicht, `letzterNachweis` = dieser. Nachweis Prüfdatum 2026-10-22, erfasst 2026-10-27 → S 2026-10-24 zählt, `erfasstAm` sichtbar.
- Bereich/Betriebsstatus: verschoben Lager→Produktion am 2026-10-02 → S 2026-09-01: `bereichAmStichtag` = Lager; S heute: `null`. Außer Betrieb seit 2026-11-01 → S 2026-09-01 `in_betrieb`. Zwei Verschiebungen werden korrekt zurückgerechnet.
- Anlass vom 2026-09-10, erledigt durch Nachweis 2026-09-20 → S 2026-09-15 offen (`vor_nutzung_pruefen`/`anlass`), S 2026-09-20 nicht offen; aufgehoben am 2026-09-12 → S 2026-09-11 offen, S 2026-09-12 nicht.
- Mangel gefährlich erfasst 2026-10-01, behoben 2026-11-11 → S 2026-11-01 in `offeneMaengel`, Gesamtstatus mindestens `vor_nutzung_pruefen`; S 2026-11-11 nicht mehr. Kenntnis 2026-10-05 → S 2026-10-04 `offen`, S 2026-10-05 `in_bearbeitung`. Termin 2026-10-01 → S 2026-10-15 `terminUeberschritten`.
- Gerät angelegt 2026-11-20 → für S 2026-11-19 nicht im Ergebnis (`null`); ausgemustert 2026-11-25 → S 2026-11-26 `betriebsstatus = 'ausgemustert'`.
- Regression F-67 Nr. 7: für alle Demo-Geräte (Fixture aus Demo-Daten) liefert S = heute denselben Gesamtstatus, dieselbe nächste Fälligkeit und dieselben Prüfart-Status wie die Geräteliste.
- `stichtagGueltig`: heute ok, heute + 1 → Fehler, heute − 10 Jahre ok, − 10 Jahre − 1 Tag → Fehler, `'2026-02-30'` → Fehler.

#### BE-44 Export-Inhalt und Excel

Dateien: `src/domain/export.ts`, `src/server/export/xlsx.ts`, `tests/export.test.ts`, `tests/export-xlsx.test.ts`. Fixtures für `ExportStand` werden im Test von Hand gebaut (kein BE-43 nötig).

- `export.ts` (rein): `exportZeilen(stand)` → Zeilen der drei Datenblätter in Spaltenreihenfolge F-68 (`EXPORT_SPALTEN_*`), Werte als `ExportZelle` (`text` | `zahl` | `datum` | `leer`); `fristZellen(frist)`; `infoZeilen(stand)`; `exportHinweise(stand)` (Rekonstruktion, Entwurf, Aufbewahrung); `betriebKurz(name)`; `sichererPfadteil(text, max)`; `zipPfad(nachweis, geraet, pruefart)` mit Kollisionsauflösung; `nachweiseFuerZip(stand, umfang)`; `liesmichText(stand, dateien, fehlend)`; `pruefsummenText(dateien)`; `dateinameXlsx/Zip`.
- `xlsx.ts`: `erzeugeExportXlsx(stand): Promise<Uint8Array>` mit `write-excel-file/node` (Blätter, fixierte Kopfzeile, Spaltenbreiten, Datum als Datum mit Format `dd.mm.yyyy`, Texte als `String`-Typ). Kein Logging von Inhalten.

Abnahme:
- Frist vorhanden → Zellen „12“ · „Katalog (DGUV …)“ · „B“ · Fundstelle; Frist `null` → „Frist über GBU festlegen“, Quelle und Stufe leer (Test: keine Zeile mit Zahl in „Frist“ und leerer Stufe).
- Gerät ohne Prüfart → eine Zeile; `katalogEntwurf` → „ja“ + Entwurfshinweis in `infoZeilen`; `rekonstruiert` → Rekonstruktionstext (F-67 Nr. 8) wörtlich.
- `betriebKurz('Elbtal Fördertechnik GmbH')` = `'Elbtal-Foerdertechnik'` (≤ 30); `sichererPfadteil('Prüfung ÄÖÜ/ß:*?', 60)` = `'Pruefung_AeOeUe_ss'` (nur `[A-Za-z0-9._-]`); zwei Nachweise mit gleichem Pfad → unterschiedliche Pfade über ID-8; Pfad enthält nie `..` und beginnt nie mit `/`.
- `nachweiseFuerZip`: `letzte` liefert neuesten Nachweis je Prüfart ≤ S plus den der letzten bestandenen Prüfung, wenn verschieden (Fall: neuester `nicht_bestanden`); `zeitraum` liefert genau die im Intervall.
- Keine Zelle enthält einen Namen aus Melder-/Halterfeldern der Fixture (die Typen haben solche Felder nicht; Test mit `JSON.stringify` der Zeilen gegen „Jonas Richter“).
- Excel-Rundlauf: Datei mit `read-excel-file/node` lesen → Blattnamen Info, Prüfungen, Offene Mängel, Nachweise; Kopfzeilen = `EXPORT_SPALTEN_*`; Datumszelle liest als `Date`; Bezeichnung `=HYPERLINK("x")` liest als Text; Datei < 2 MB bei 5 000 Zeilen; Erzeugung < 5 s.

#### BE-45 Export-Dienst, Demo, Datenzugriff, Routen

Dateien: `src/server/dienste-export.ts` (neu, §17.10), `src/server/repo/demo/repository.ts` (Export-Methoden), `src/server/repo/demo/daten.ts` (Demo-Fälle F-73, Statusverteilung von heute unverändert), `src/server/data.ts` (`holeExportKontext`, `holeExportBericht`), `src/app/api/export/xlsx/route.ts`, `src/app/api/export/manifest/route.ts` (neu, Logik in `src/server/export/routen.ts`), `tests/dienste-export.test.ts`, `tests/routen-export.test.ts`.

- `pruefeExportAuswahl` (Schema §17.2 + Geltungsbereich): VER mit fremdem Bereich → Feldfehler `bereichIds`; Stichtag außerhalb → Feldfehler `stichtag`.
- `erstelleExportStand`: `repo.holeExportRohdaten(org, bereichIds)` → je Gerät `standZumStichtag` → Filter (angelegt, ausgemustert) → Zähler → `ExportStand`. Grenzen: Zeilen > `EXPORT_XLSX_MAX_ZEILEN` (Excel) bzw. `EXPORT_BERICHT_MAX_ZEILEN` (Bericht) → Fehler mit Anzahl.
- `protokolliereExport` → `repo.protokolliereExport` (Demo: Ereignis `export_erstellt` wie Supabase-RPC).
- Routen (`runtime = 'nodejs'`, `dynamic = 'force-dynamic'`, `maxDuration = 60`): `GET /api/export/xlsx?stichtag&bereich*&ausgemustert&zip` → 200 `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Content-Disposition: attachment` mit Dateiname nach F-68, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`; protokolliert außer bei `zip=1`. `GET /api/export/manifest?…&nachweise=letzte|zeitraum&von` → JSON `ExportManifest`, > `EXPORT_ZIP_MAX_DATEIEN` → 422 `{ meldung }`; protokolliert Format `zip`. Ohne Sitzung/Recht → 404; ungültige Parameter → 400 `{ feldfehler }` ohne interne Details.
- `holeExportBericht(auswahl)` für die Druckseite: prüft wie oben, protokolliert Format `bericht`, liefert `ExportStand` oder `{ fehler }`.

Abnahme (Demo-Repository, `heute` injiziert): US-55, US-56 (Demo-Fälle F-73), US-59 als Dienst- und Routentests; Manifest-Pfade = `zipPfad`, `sha256` = Nachweis; Ereignisse: xlsx → 1, xlsx mit `zip=1` → 0, Manifest → 1, Bericht → 1; Antwortkopfzeilen wie oben; PRF/MA → 404; `npm run build` ohne Env grün.

#### BE-46 Migration Export

Dateien: `supabase/migrations/20261204000000_export.sql`, `supabase/tests/rls_export.test.sql`, `tests/sql/rls-szenario-i4c.sql`, `tests/migration-export.test.ts` (neu).

- `ereignis.typ`-Check um `export_erstellt` (alle bisherigen Typen bleiben).
- RPC `export_protokollieren(p_org uuid, p_daten jsonb) returns void` (`security definer`, `search_path` gesetzt): ADM/SIF der Organisation oder VER, wenn `p_daten->'bereichIds'` leer oder ⊆ eigene Bereiche; sonst `42501`. Prüft `format ∈ (xlsx, bericht, zip)`, `stichtag` Datum; schreibt genau ein Ereignis mit `akteur_id = auth.uid()`, `akteur_name = app.akteur_name(p_org)`. `revoke … from public, anon`, `grant … to authenticated`.

Abnahme: statisch – neuer Typ im Check, RPC `security definer` mit `revoke … anon`; SQL/pgTAP: SIF ok; VER mit fremdem Bereich → 42501; PRF/MA → 42501; Ereignis unveränderlich (bestehender Trigger).

#### BE-47 Supabase-Repository Export

Dateien: `src/server/repo/supabase/repository.ts`, `src/server/repo/supabase/mapping.ts`, `tests/supabase-mapping.test.ts` (erweitert).

- `holeExportRohdaten`: Geräte (RLS filtert, zusätzlich `.eq('organisation_id')`, `.in('bereich_id', …)` bei Auswahl), Prüfarten, Nachweise (Metadaten, kein PDF), Mängel, Anlässe, Ereignisse der Typen `frist_freigegeben`, `betriebsstatus_geaendert`, `geraet_verschoben` (ab I4e zusätzlich `stammdaten_geaendert` – ignoriert in I4c), Mitgliedsnamen für Verantwortliche, Aufbewahrung (ab I4e; bis dahin `null`). Seitenweise über `alle()` (keine 1 000-Zeilen-Kappung).
- `protokolliereExport` → RPC `export_protokollieren`.

Abnahme: Mapping-Tests; Fake-Supabase: 2 500 Prüfarten werden vollständig gelesen; RPC-Fehler `42501` → Dienst liefert Rechtefehler. Echter Lauf mit G-5b.

#### FE-15a Prüfplakette Variante Druck (freigegeben)

Dateien: `src/components/Pruefplakette.tsx` (+ Test, falls vorhanden), `src/components/Etikett.tsx` (`EtikettPlakette = 'statusfarbe' | 'druck'`, bei `'druck'` `<Pruefplakette druck … />`), `src/app/etiketten/page.tsx` (`PLAKETTE = 'druck'`). Inhalt und Abnahme wie §6 FE-15a und `docs/design/umsetzung.md` „FE-15a“; zusätzlich US-67.

#### FE-32 Export-Seite und Navigation (nach D-I4c)

Dateien: `src/app/export/page.tsx`, `src/components/ExportFormular.tsx` (neu), `src/components/AppHeader.tsx` (Eintrag „Export“ bei `can(rolle, 'export.erstellen')`).

- Seite: `erfordereSitzung('export.erstellen')`, `holeExportKontext()`. Ein GET-Formular (Felder exakt nach §17.2 `exportAuswahlSchema`: `stichtag` als `<input type="date" min max>`, `bereich` als Checkboxen aus `kontext.bereiche`, `ausgemustert` Checkbox, `nachweise` Radio `letzte`/`zeitraum`, `von` Datum) mit zwei Absende-Knöpfen über `formAction`: „Excel herunterladen“ → `/api/export/xlsx`, „Bericht öffnen“ → `/export/bericht` (`formTarget="_blank"`). Kein `<Link>` auf den Bericht (Prefetch, F-69). Grenzen als Hilfetext, Satz „Fristen erscheinen immer mit Quelle und Stufe.“
- Platz für das ZIP (FE-34) mit Text „ZIP mit Nachweisen erstellen (benötigt JavaScript)“.

Abnahme: US-55 und US-59 (Rechte-Teil) im Demo-Modus; ohne JavaScript Excel und Bericht nutzbar; 360/1280 px; Navigation: ADM, SIF, VER sehen „Export“, PRF/MA nicht.

#### FE-33 Prüfbericht (Druckseite, nach D-I4c und FE-15a)

Dateien: `src/app/export/bericht/page.tsx`, `src/app/export/bericht/bericht.css`, `src/components/ExportBericht.tsx` (neu, Server-Komponente).

- `erfordereSitzung('export.erstellen')`; `searchParams` → `holeExportBericht()`; Fehler → Meldung mit Link zurück zu `/export` (Feldfehler sichtbar); sonst Bericht nach F-69 und D-I4c. Frist-Text nur über `fristText()` (bestehend) bzw. `fristZellen` – keine eigene Formulierung; Plakette `druck`. `generateMetadata`: Titel „Prüfbericht {Betrieb} – Stichtag {TT.MM.JJJJ}“, `robots` noindex.
- `bericht.css`: `@page { size: A4 portrait; margin: 15mm 12mm }`, `thead { display: table-header-group }`, `tr { break-inside: avoid }`, Bedienleiste und Kopfnavigation `@media print { display: none }`.

Abnahme: US-57 im Demo-Modus (Druckvorschau Chrome und Firefox); HTML enthält zu jeder Monatszahl der Frist „Stufe“; > 1 000 Zeilen (Test-Fixture) → Meldung statt Bericht.

#### FE-34 ZIP im Browser

Dateien: `src/components/ExportZip.tsx` (neu, Client-Komponente), `src/components/ExportFormular.tsx` (einbinden).

- Liest die aktuelle Formularauswahl, lädt `/api/export/manifest?…` (Fehler 422/400 als Meldung), dann `xlsxUrl` und nacheinander (höchstens 4 gleichzeitig) jedes `dateien[].url` mit `fetch` (same-origin, Cookies); prüft SHA-256 mit `crypto.subtle.digest`; summiert Bytes und bricht bei > `EXPORT_ZIP_MAX_BYTES` ab; baut mit `fflate` (`Zip` + `ZipPassThrough` für PDFs, `ZipDeflate` für Texte) ein `Blob` und startet den Download über `URL.createObjectURL` (danach `revokeObjectURL`). `LIESMICH.txt` = `manifest.liesmich` + Abschnitt „Nicht enthalten / Abweichung“ (vom Browser ergänzt), `pruefsummen.txt` aus dem Manifest. Fortschritt „{n} von {m} Nachweisen“, Abbrechen (`AbortController`).
- Kein Upload, keine Speicherung außerhalb des Browsers.

Abnahme: US-58 im Demo-Modus (ZIP entpacken, `sha256sum` gegen `pruefsummen.txt`); ein manipuliertes Manifest im Test (Prüfsumme falsch) → Eintrag unter „Abweichung“; Abbrechen erzeugt keinen Download.

#### QA-8a

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (a) ohne Env, (b) mit Dummy-Supabase-Env. Demo-Durchlauf: SIF Excel heute und Stichtag vor 100 Tagen (US-55, US-56), VER Lager Bericht drucken (US-57), SIF ZIP „letzte“ und „Zeitraum“ (US-58), PRF/MA 404 (US-59), Ereignisse geprüft; Etiketten mit einfarbiger Plakette drucken (US-67). Supabase-Durchlauf und pgTAP nur mit lokaler Supabase, sonst als offen melden (G-5b).

### 16.2 Teil I4d – Sofortmeldung gefährlicher Mangel (+ R-I3-1)

#### BE-48 Domäne und Mail-Vorlage Sofortmeldung

Dateien: `src/domain/mangel-sofort.ts`, `src/server/mail/vorlagen.ts` (neue Funktion, bestehende unverändert), `tests/mangel-sofort.test.ts`, `tests/mail-vorlagen-sofort.test.ts`. Textteil vor D-I4d, HTML nach D-I4d (wie BE-24).

Abnahme:
- `planeMangelSofort` (Fixture wie BE-22: Bereiche Lager, Produktion, Verwaltung; VER Lager, VER Produktion, SIF, ADM A1, A2; Einstellung Produktion `sifaInKopie = false`): Lager, Melder MA → VER Lager zuständig, SIF Kopie, Schlüssel `mangel:{m}:{ver}`; Produktion → nur VER Produktion; Verwaltung → SIF zuständig mit Hinweis „Bereich ohne Verantwortlichen“; Verwaltung ohne aktive SIF → ADM-Auswahl bzw. alle ADM; Melder = VER Lager → nur SIF; Melder = VER Produktion in Produktion → keine Mail; deaktivierte/ohne E-Mail → ausgelassen; `bisherigeErfolgreich` enthält Schlüssel → dieser Empfänger fehlt; Schwere `erheblich` → `[]`; Mangel `behoben` → `[]`; Gerät `ausgemustert` → `[]` (ab I4e). Deterministisch bei vertauschter Eingabe.
- `renderMangelSofort`: Betreff nach F-76 (CR/LF entfernt, ≤ 150); Text/HTML enthalten Bereich, Inventarnummer, „gemeldet von: Mitarbeiter/in“, Link `/maengel/{id}`, `MANGEL_SOFORT_BEGRUENDUNG`; **kein** Demo-Name, **keine** Beschreibung (Fixture-Beschreibung „Seil angerissen – Hans Beispiel informiert“ taucht nicht auf); keine `List-Unsubscribe`-Kopfzeile, `X-Readyloop-Art: mangel_sofort`; HTML ohne `<img`, `<script`, `<link`, `http://`; Escaping wie BE-24; Snapshot Text und HTML.

#### BE-49 Sofortversand, Auslöser, Nachholung, Demo, Protokoll

Dateien: `src/server/erinnerungen/mangel-sofort.ts` (neu), `src/server/nach-antwort.ts` (neu), `src/server/erinnerungen/lauf.ts` (Nachholung, hängende Sofort-Versände), `src/server/repo/demo/system-repository.ts` (Sofort-Methoden), `src/server/dienste-erinnerungen.ts` (Benachrichtigungen `weitere`, Protokoll `inSumme` und Posten `mangel_sofort`), `src/server/actions.ts` (`mangelMelden`, `mangelErfassen`, `nachweisErfassen`-Weiterleitung unverändert), `tests/mangel-sofort-versand.test.ts`, `tests/actions-i4d.test.ts`.

- `sendeMangelSofort(repo, adapter, opt)` nach F-77: `adapter === null` → nichts; `holeMangelSofortDaten(org, mangelId)` → Prüfungen (Organisation, `gefaehrlich`, offen, nicht ausgemustert, bei `melderBenutzerId` = Erfasser) → `planeMangelSofort` → je Mail `reserviereMangelSofort` (`'bereits'` → überspringen, `'limit'` → abbrechen, Nachholung) → `renderMangelSofort` → senden (bis `MANGEL_SOFORT_VERSUCHE`, Wartezeit injizierbar) → `setzeVersandStatus`. Trockenlauf im Supabase-Vorschau-Modus wie F-33.
- `nachDerAntwort(aufgabe)`: ruft `after()` aus `next/server`; außerhalb eines Request-Kontexts (Tests) wird die Aufgabe direkt ausgeführt; Fehler werden ohne Inhalte geloggt (nur Code).
- Actions: nach erfolgreichem `mangelMelden`/`mangelErfassen` mit `schwere === 'gefaehrlich'` → `nachDerAntwort(() => sendeMangelSofort(holeSystemRepository(), holeMailAdapter(), { organisationId, mangelId, melderBenutzerId: sitzung.benutzer.id, jetzt }))`. Bestätigung `mangelMelden` nach F-78 (`MANGEL_GEMELDET_MIT_MAIL` bei Modus ≠ `aus`).
- Lauf: vor den Sammelmails je Organisation `offeneGefaehrlicheMaengel(org, heute − 7)` → `sendeMangelSofort` ohne `melderBenutzerId` (Budget wird geprüft); Lauf-Start setzt `vorbereitet`-Sofort-Versände > 15 Min. auf `fehler`/`abgebrochen`.
- Protokoll: `ProtokollPosten.inSumme`; Art `mangel_sofort` mit Empfängername (keine Maskierung, Empfänger sind keine MA); `holeEigeneBenachrichtigungen().weitere` nach `SOFORT_MAIL_ARTEN_FUER_ROLLE`.

Abnahme (Demo-System-Repository, Vorschau-Adapter, `warte` sofort): US-60 und US-61 als Tests (Empfänger, Doppel-Auslösung → je Empfänger 1 Versand, Adapterfehler → `fehler` + Nachholung im nächsten Lauf genau einmal, Modus `aus` → nichts, fremde Organisation/fremder Erfasser → nichts, 31. in der Stunde → `limit`); Action-Test: `mangelMelden` gefährlich antwortet, bevor der Adapter aufgerufen wird (Adapter mit verzögerter Promise), Bestätigungstext; Protokoll-Test US-68 (51. Posten `inSumme = true`).

#### BE-50 Migration Sofortmeldung

Dateien: `supabase/migrations/20261205000000_mangel_sofort.sql`, `supabase/tests/rls_mangel_sofort.test.sql`, `tests/sql/rls-szenario-i4d.sql`, `tests/migration-mangel-sofort.test.ts` (neu).

- `mail_versand`: `lauf_id` nullable + Check `(art = 'mangel_sofort') = (lauf_id is null)`; `art`-Check + `mangel_sofort`; Constraint `unique (organisation_id, empfaenger_benutzer_id, lauf_datum)` ersetzen durch partiellen Unique-Index `… where art <> 'mangel_sofort'`; `erinnerung_versand_reservieren` auf den partiellen Index umstellen (`on conflict (organisation_id, empfaenger_benutzer_id, lauf_datum) where art <> 'mangel_sofort' do nothing`).
- `erinnerung_posten`: `art`-Check + `mangel_sofort`; `stufe`-Regex + `gefaehrlich`.
- `erinnerung_lauf_starten`: zusätzlich `vorbereitet`-Versände mit `lauf_id is null` und `erstellt_am < now() - 15 min` → `fehler`/`abgebrochen`.
- RPC `mangel_sofort_reservieren(p_versand jsonb, p_posten jsonb) returns text` (nur `service_role`): `pg_advisory_xact_lock(hashtext(schluessel))`; existiert ein Posten mit demselben Schlüssel in einem Versand mit Status `vorbereitet`, `versendet`, `zugestellt`, `bounce`, `beschwerde` → `'bereits'`; Sofort-Versände der Organisation in der letzten Stunde ≥ 30 (Sperre je Organisation) → `'limit'`; sonst Versand (`lauf_id null`) + Posten einfügen → `'ok'`.
- `mail_protokoll`: Posten mit `in_summe`; Art `mangel_sofort` zeigt Empfänger (wie `frist_digest`); `letzter_lauf` unverändert.

Abnahme: statisch – Checks enthalten die neuen Werte (`MAIL_ARTEN`, `POSTEN_ARTEN`), RPC nur `service_role`, keine Policy für `authenticated` auf `mail_versand`; SQL/pgTAP: zwei Lauf-Versände gleicher Empfänger/Tag → zweiter `false` (unverändert); Sofort-Versand am selben Tag zusätzlich möglich; zweite Reservierung gleicher Schlüssel → `'bereits'`; nach Status `fehler` → `'ok'`; 31. in der Stunde → `'limit'`; `authenticated` ruft die RPC → Fehler; `mail_protokoll` liefert `in_summe`.

#### BE-51 Supabase-System-Repository Sofortmeldung

Dateien: `src/server/repo/supabase/system-repository.ts`, `src/server/repo/supabase/mapping.ts`, `tests/supabase-mapping.test.ts` (erweitert), `tests/service-role.test.ts` (unverändert grün).

- `holeMangelSofortDaten`, `offeneGefaehrlicheMaengel` mit `.eq('organisation_id', …)` je Abfrage; `reserviereMangelSofort` → RPC; Mapping `laufId` null, `inSumme`.

Abnahme: Mapping-Tests; statischer Service-Role-Test unverändert grün (kein neuer Importeur von `supabase/system`); `src/app/**` importiert `erinnerungen/mangel-sofort` nur über `src/server/actions.ts`.

#### FE-35 Versandprotokoll und Benachrichtigungen

Dateien: `src/components/ProtokollTabelle.tsx` (Kennzeichen `POSTEN_IN_SUMME_LABEL` bei `inSumme` in Tabelle und Karten; Art „Sofortmeldung gefährlicher Mangel“ über `MAIL_ART_LABEL`), `src/components/BenachrichtigungKarte.tsx` (falls nötig), `src/app/einstellungen/benachrichtigungen/page.tsx` (Karten für `benachrichtigung` und `weitere`, Pflicht ohne Schalter, Begründung `MANGEL_SOFORT_BEGRUENDUNG`).

Abnahme: US-60 (Benachrichtigungen-Teil), US-68 im Demo-Modus; PRF/MA sehen weiter genau eine Karte.

#### QA-8b

typecheck, lint, test, build. Demo-Durchlauf: Jonas meldet gefährlich an L-002 → `/admin/mails` (Katrin) zeigt Mails an Marco und Jens ohne Namen und ohne Beschreibung; Meldung in Produktion und Verwaltung; Marco erfasst selbst; Doppelklick; Protokoll mit neuer Art und „in Summe genannt“; Benachrichtigungen als VER. Echter Resend-Versand nur nach G-6, sonst als offen melden.

### 16.3 Teil I4e – Gerätelebenszyklus

#### BE-52 Vertrag I4e

Dateien: `src/domain/types.ts` (§17.1 Teil C), `src/domain/schemas.ts` (§17.2 C), `src/domain/rechte.ts` (`geraet.reaktivieren`, `aufbewahrung.einstellen`), `src/domain/lebenszyklus.ts` (§17.6, Stubs `… (BE-53)`), `src/server/repo/types.ts` (§17.7 C), Demo-/Supabase-Repository (Stubs), `src/server/data.ts`, `src/server/actions.ts` (§17.8/§17.9 C, Stubs), `src/components/VerlaufListe.tsx` (nur `case`-Zweige `stammdaten_geaendert`, `aufbewahrung_eingestellt`, `dokument_hochgeladen`), `tests/rechte.test.ts`; Literal-Objekte von `Geraet` in Tests und Demo-Daten um `ausgemustertAm: null`, `ausgemustertGrund: null` ergänzen.

Abnahme: typecheck im ganzen Projekt grün; bestehende Tests grün; Rechte-Test: `geraet.reaktivieren` und `aufbewahrung.einstellen` nur ADM.

#### BE-53 Domäne Lebenszyklus

Dateien: `src/domain/lebenszyklus.ts`, `src/domain/nutzung.ts`, `src/domain/kompakt.ts`, `tests/lebenszyklus.test.ts`, `tests/kompakt.test.ts` (ergänzt), `tests/nutzung.test.ts` (falls vorhanden, ergänzt).

Abnahme:
- `lebenszyklusFolgen`: Ausmustern eines zugeordneten `personenbezogen` → `zuordnungLoesen`; `wechselnd` mit offener Übernahme → `uebernahmeBeenden`; Zähler offener Mängel/Anlässe. Kategoriewechsel `personenbezogen → wechselnd` → Zuordnung lösen; `wechselnd → ortsgebunden` mit Übernahme → beenden; `ortsgebunden → wechselnd` → keine Folge.
- `stammdatenAenderungen`: nur geänderte Felder; Trimmen; leerer String = `null`; Baujahr 1899/aktuelles Jahr + 1 → Fehler; Inventarnummer nur Leerraum-Änderung („L-003 “) → keine Änderung.
- `aufbewahrungBis('2026-12-01T10:00:00Z', 10)` = `'2036-12-01'`; `(…, null)` = `'unbegrenzt'`; 29.02.2028 + 1 Jahr = 28.02.2029; `nachfristAbgelaufen` mit injiziertem heute.
- `ausgemustertSperre(geraet)` → `AUSGEMUSTERT_FEHLER` bzw. `null`.
- Nutzung: `ausgemustert` → `nicht_verwenden` mit Grund „Ausgemustert“ (vor „Außer Betrieb“); `kompaktAussagen` → `nutzungGrund = 'ausgemustert'`; `uebernahmeHinweis` → `ausser_betrieb`-Zweig bzw. neuer Wert lehnt ab.

#### BE-54 Dienste Ausmustern, Rücknahme, Sperren, Listen

Dateien: `src/server/dienste-lebenszyklus.ts` (neu: `geraetAusmustern`, `geraetReaktivieren`), `src/server/dienste.ts`, `src/server/dienste-maengel.ts`, `src/server/dienste-mitarbeiter.ts`, `src/server/dienste-etiketten.ts`, `src/server/dienste-basis.ts` (Listen, Zähler, Prüfer-Ansicht, MA-Suche ohne ausgemustert; Filter `ausgemustert`), `src/server/erinnerungen/laufdaten.ts` (nur prüfen: ausgemustert erzeugt keine Posten), `src/server/repo/demo/repository.ts`, `src/server/data.ts`, `src/server/actions.ts`, `tests/dienste-i4e.test.ts`, `tests/actions-i4e.test.ts`.

- Ausmustern nach F-79 in einer Demo-„Transaktion“ (alles oder nichts): Status, Zeitpunkt, Grund, Zuordnung lösen (+ `zuordnung_geaendert`), Übernahme `beendet_verwaltung`, Ereignis `betriebsstatus_geaendert` mit Booleans. Rücknahme nach F-81 (nur ADM).
- Sperren nach F-80 in allen genannten Diensten über `ausgemustertSperre` (eine Stelle je Dienst, Meldung `AUSGEMUSTERT_FEHLER`); `betriebsstatusSetzen` lehnt `ausgemustert` als Quelle ab.
- `holeGeraetDetail` liefert `ausmusterung`, `folgen`, `darfAusmustern`, `darfReaktivieren`.

Abnahme: US-62, US-63 als Dienst-/Action-Tests (Demo); Erinnerungslauf mit ausgemustertem L-008 → keine Posten; `holeTokenSeite` für L-008 → `nicht_verwenden`/„Ausgemustert“, keine Aktionen; `listeGeraete()` ohne Filter ohne L-008, mit `ausgemustert: true` mit L-008; Zähler ohne L-008.

#### BE-55 Dienste Stammdaten/Kategorie und Aufbewahrung

Dateien: `src/server/dienste-lebenszyklus.ts` (`stammdatenSpeichern`, `holeAufbewahrung`, `aufbewahrungSetzen`), `src/server/repo/demo/repository.ts`, `src/server/data.ts`, `src/server/actions.ts`, `tests/dienste-i4e-stammdaten.test.ts`.

- Stammdaten nach F-83: Recht, Geltungsbereich, Sperre, Schema, Inventarnummer-Dublette (normalisiert, gegen alle Geräte der Organisation; Demo direkt, Supabase über `import_dubletten` aus I4a – keine Daten des anderen Geräts), Folgen mit `folgenBestaetigt`, Ereignis `stammdaten_geaendert`, Hinweis Neudruck in der Erfolgsmeldung (`etikettHinweis: true`).
- Aufbewahrung nach F-82: ADM; Ereignis; `GeraetDetail.ausmusterung.aufbewahrungBis`; Export-Rohdaten liefern `aufbewahrungJahre` (BE-45-Pfad nutzt ihn ab hier).

Abnahme: US-64, US-65 als Tests (Demo); Export (BE-45) zeigt „Nachweise aufzubewahren bis“ nach Einstellung.

#### BE-56 Migration Lebenszyklus

Dateien: `supabase/migrations/20261206000000_lebenszyklus.sql`, `supabase/tests/rls_lebenszyklus.test.sql`, `tests/sql/rls-szenario-i4e.sql`, `tests/migration-lebenszyklus.test.ts` (neu).

- `geraet.ausgemustert_am timestamptz`, `geraet.ausgemustert_grund text` + Check (F-79/Datenmodell). Trigger: Wechsel auf/von `ausgemustert` und Änderung von `ausgemustert_*` nur, wenn `readyloop.kontext` die RPC kennzeichnet.
- RPCs (`security invoker`, `search_path`): `geraet_ausmustern(p_geraet, p_grund)` (Länge 10–500; löst `zugeordnet_an`, beendet offene Übernahme mit `beendet_verwaltung`, setzt Kontext für das Ereignis mit Booleans); `geraet_reaktivieren(p_geraet, p_grund)` (nur `app.hat_rolle(org, '{admin}')`, Ergebnis `ausser_betrieb`); `geraet_stammdaten_speichern(p_geraet, p_daten jsonb, p_folgen_bestaetigt boolean)` (nur erlaubte Felder, Folgen nach F-83, ohne Bestätigung bei Folgen → `22023`).
- Trigger `betriebsstatus_geaendert` ergänzt `zuordnungGeloest`/`uebernahmeBeendet` aus dem Kontext; neuer Trigger AFTER UPDATE `geraet` schreibt `stammdaten_geaendert` mit `aenderungen` (nur bei Änderung der Stammdatenfelder).
- Sperr-Trigger `app.ausgemustert_sperre()` (BEFORE INSERT/UPDATE) auf `geraet_pruefart` (Frist, GBU, Zuweisung), `nachweis`, `anlass`, `mangel` (INSERT), `uebernahme` (INSERT), `geraet_token` (INSERT), `geraet` (UPDATE außer über die RPCs und außer Mangel-Bearbeitung, die `geraet` nicht berührt) – Fehler `P0001` „Das Gerät ist ausgemustert.“; gilt auch für `service_role`.
- `app.geraet_nicht_verwenden` und `ma_kurzansichten`: ausgemustert = nicht verwenden bzw. nicht in der Suche; `geraet_oeffentlich` liefert `betriebsstatus` wie bisher.
- Tabelle `aufbewahrung_einstellung` nach §5, RLS nach §6 „RLS I4“, Trigger für Stempel und Ereignis `aufbewahrung_eingestellt`.
- `ereignis.typ`-Check um `stammdaten_geaendert`, `aufbewahrung_eingestellt`, `dokument_hochgeladen` (inkl. `export_erstellt` aus BE-46).

Abnahme: statisch – neue Typen im Check, RPCs `security invoker` mit `revoke … anon`, keine `for delete`-Policy; SQL/pgTAP: VER Lager mustert Lager-Gerät aus → Zuordnung null, Übernahme beendet, Ereignisse; VER mustert Produktion-Gerät aus → Fehler; direkte `update geraet set betriebsstatus = 'ausgemustert'` → Fehler; Nachweis-INSERT am ausgemusterten Gerät → Fehler (auch Service); Mangel-Kenntnis am ausgemusterten Gerät → ok; VER `geraet_reaktivieren` → 42501; Kategorie `wechselnd → ortsgebunden` ohne Bestätigung bei offener Übernahme → Fehler; SIF schreibt `aufbewahrung_einstellung` → Fehler.

#### BE-57 Betriebsanleitung: Dienst, Demo, Route

Dateien: `src/server/dienste-dokumente.ts` (neu), `src/server/repo/demo/repository.ts` (Dokument-Speicher im Prozess), `src/server/data.ts` (`holeGeraetDetail` + `dokumente`, `holeDokumentPdf`), `src/server/actions.ts` (`dokumentHochladen`), `src/app/api/dokumente/[id]/route.ts` (neu, wie Nachweis-Route), `tests/dienste-dokumente.test.ts`, `tests/routen-dokumente.test.ts`.

Abnahme: US-66 als Tests (Demo): PDF-Prüfung über Magic Bytes, Größe, Anzahl, Titel; Ereignis; PRF mit Zuweisung liest, ohne → `null`/404; MA/anonym → 404; ausgemustertes Gerät → Upload abgelehnt, Lesen erlaubt; Antwortkopfzeilen `private, no-store`, `nosniff`, `Content-Disposition: inline`.

#### BE-58 Migration Dokumente

Dateien: `supabase/migrations/20261207000000_dokumente.sql`, `supabase/tests/rls_dokumente.test.sql`, `tests/sql/rls-szenario-dokumente.sql`, `tests/migration-dokumente.test.ts` (neu).

- Tabelle `geraet_dokument` nach §5 (Checks: `art in ('betriebsanleitung')`, `groesse between 1 and 10485760`, `sha256 ~ '^[0-9a-f]{64}$'`, Titel 3–200, Dateiname 1–200); BEFORE INSERT stempelt `hochgeladen_*`, prüft ≤ 10 je Gerät und nicht ausgemustert; UPDATE/DELETE verboten (auch Service); AFTER INSERT → `dokument_hochgeladen`.
- RLS nach §6 „RLS I4“; Storage-Bucket `dokumente` (privat) mit Policies über Pfadsegmente (Organisation, Gerät) analog `nachweise`.

Abnahme: statisch – RLS an, keine UPDATE/DELETE-Policy, Bucket privat; SQL/pgTAP: VER Lager lädt für Lager hoch → ok + Ereignis; für Produktion → Fehler; PRF liest Dokument eines Geräts mit zugewiesener Prüfart → ok, sonst 0 Zeilen; MA → 0 Zeilen; elftes Dokument → Fehler; DELETE → Fehler.

#### BE-59 Supabase-Repository I4e

Dateien: `src/server/repo/supabase/repository.ts`, `src/server/repo/supabase/mapping.ts`, `tests/supabase-mapping.test.ts` (erweitert).

- RPCs `geraet_ausmustern`, `geraet_reaktivieren`, `geraet_stammdaten_speichern`; Tabelle `aufbewahrung_einstellung` (Upsert); `geraet_dokument` + Storage (Upload in Bucket, dann Zeile; schlägt die Zeile fehl, Datei entfernen ist **nicht** möglich ohne DELETE-Recht → Reihenfolge: Zeile über RPC mit `pfad` reservieren ist überflüssig; stattdessen Upload mit Pfad aus neuer UUID, danach INSERT; verwaiste Dateien ohne Zeile sind unschädlich und werden in G-5b dokumentiert); Mapping `Geraet.ausgemustert*`, `GeraetDokument`, `AufbewahrungEinstellung`; Export-Rohdaten ergänzen `stammdaten_geaendert` und Aufbewahrung.

Abnahme: Mapping-Tests; Fake-Supabase: RPC-Fehler `P0001` → `AUSGEMUSTERT_FEHLER`; `22023` → Feldfehler `folgenBestaetigt`. Echter Lauf mit G-5b.

#### FE-36 Ausmustern und Anzeige „Ausgemustert“ (nach D-I4e)

Dateien: `src/app/geraete/[id]/page.tsx`, `src/components/AusmusternForm.tsx` (neu), `src/components/ReaktivierenForm.tsx` (neu), `src/components/BetriebsstatusBadge.tsx`, `src/components/GeraeteFilter.tsx`, `src/components/GeraeteTabelle.tsx`, `src/app/geraete/page.tsx`, `src/components/TokenAktionen.tsx`, `src/components/VerlaufListe.tsx`.

- Akte: bei `detail.darfAusmustern` Disclosure „Gerät ausmustern“ (Folgenliste aus `detail.folgen` ohne Namen, Felder `geraetId`, `begruendung`, `bestaetigt` → `geraetAusmustern`); bei ausgemustert Kopf-Kennzeichen „Ausgemustert am … – {Grund}“ und „Nachweise aufzubewahren bis …“ bzw. „unbegrenzt“ (bei `nachfristAbgelaufen` der Satz aus F-82); Formulare für gesperrte Aktionen werden nicht angezeigt; ADM: „Ausmusterung zurücknehmen“ (`geraetReaktivieren`).
- Liste: Filter-Chip „Ausgemusterte anzeigen“ (`?ausgemustert=1`), in der Tabelle Kennzeichen statt Ampel/Plakette.
- `TokenAktionen`: bei `betriebsstatus === 'ausgemustert'` keine Aktionen.
- `VerlaufListe`: `betriebsstatus_geaendert` mit `neu: 'ausgemustert'` → „Ausgemustert: {Begründung}“ (+ „Zuordnung gelöst“, „Übernahme beendet“).

Abnahme: US-62, US-63 (Anzeige-Teile) im Demo-Modus; ohne JavaScript bedienbar; 360/1280 px.

#### FE-37 Stammdaten bearbeiten

Dateien: `src/app/geraete/[id]/bearbeiten/page.tsx` (neu), `src/components/StammdatenForm.tsx` (neu), `src/app/geraete/[id]/page.tsx` (Link „Stammdaten bearbeiten“ bei `detail.darfBearbeiten`), `src/components/VerlaufListe.tsx` (`stammdaten_geaendert` → „Stammdaten geändert: {Feld}: {alt} → {neu}“ mit `STAMMDATEN_FELD_LABEL`).

- Felder exakt nach §17.2 `stammdatenSchema`; Vorbelegung aus `holeGeraetDetail`; Einsatzort-Auswahl mit „wie Bereich ({Einsatzort})“; bei Kategoriewechsel mit Folge (Client-Hinweis aus `lebenszyklusFolgen`, Server prüft erneut) Checkbox `folgenBestaetigt`; Erfolg → Akte mit Meldung und ggf. Neudruck-Hinweis.

Abnahme: US-64 im Demo-Modus; ausgemustert → Seite 404; SIF/PRF → 404.

#### FE-38 Betriebsanleitung in der Akte

Dateien: `src/components/DokumenteAbschnitt.tsx` (neu), `src/components/DokumentHochladenForm.tsx` (neu, `encType` multipart), `src/app/geraete/[id]/page.tsx`, `src/components/VerlaufListe.tsx` (`dokument_hochgeladen` → „Betriebsanleitung hochgeladen: {Titel}“).

Abnahme: US-66 im Demo-Modus (VER Lager, PRF mit Zuweisung sieht Liste und öffnet, ohne Upload-Formular).

#### FE-39 Aufbewahrungs-Nachfrist

Dateien: `src/app/admin/aufbewahrung/page.tsx` (neu), `src/components/AufbewahrungForm.tsx` (neu), `src/components/VerwaltungNav.tsx` (Tab „Aufbewahrung“, `aktiv` + `'aufbewahrung'`).

Abnahme: US-65 im Demo-Modus; SIF/VER/PRF/MA → 404; ohne JavaScript bedienbar.

#### QA-8c

typecheck, lint, test, build. Demo-Durchlauf: VER Lager mustert L-008 aus (US-62), Liste/Prüfer-Ansicht/Etiketten/QR/Erinnerungslauf ohne L-008 (US-63), ADM nimmt zurück; Kategorie P-005 ändern mit Übernahme (US-64); ADM stellt 10 Jahre ein, Export zeigt „aufzubewahren bis“ (US-65); Betriebsanleitung hochladen und als Prüfer öffnen (US-66). Supabase und pgTAP nur mit lokaler Supabase, sonst offen (G-5b).

## 17. TypeScript-Vertrag Inkrement I4 (Rest)

Verbindlich für BE und FE. „GEÄNDERT“ ersetzt die bisherige Definition vollständig; nicht Aufgeführtes gilt unverändert (inkl. §13, §15). Teil A (Export) und B (Sofortmeldung) entstehen in BE-42, Teil C (Lebenszyklus) in BE-52.

### 17.1 `src/domain/types.ts`

```ts
// ===================== Teil A: Export (I4c, F-66–F-73) =====================
// GEÄNDERT: AKTIONEN + 'export.erstellen'
// GEÄNDERT: EREIGNIS_TYPEN + 'export_erstellt'; EREIGNIS_LABEL.export_erstellt = 'Export erstellt'

export const EXPORT_FORMATE = ['xlsx', 'bericht', 'zip'] as const;
export type ExportFormat = (typeof EXPORT_FORMATE)[number];
export const EXPORT_FORMAT_LABEL: Record<ExportFormat, string> = {
  xlsx: 'Excel',
  bericht: 'Prüfbericht (PDF)',
  zip: 'ZIP mit Nachweisen',
};

export const EXPORT_MAX_JAHRE_ZURUECK = 10;
export const EXPORT_XLSX_MAX_ZEILEN = 5_000; // Prüfart-Zeilen
export const EXPORT_BERICHT_MAX_ZEILEN = 1_000;
export const EXPORT_ZIP_MAX_DATEIEN = 500;
export const EXPORT_ZIP_MAX_BYTES = 300 * 1024 * 1024;

export type ExportNachweisUmfang = { umfang: 'letzte' } | { umfang: 'zeitraum'; von: IsoDate };

export interface ExportAuswahl {
  stichtag: IsoDate;
  bereichIds: Id[]; // leer = alle im Geltungsbereich
  mitAusgemusterten: boolean;
  nachweise: ExportNachweisUmfang; // für xlsx allein immer 'letzte'
}

export interface StichtagNachweis {
  id: Id;
  pruefartId: Id;
  pruefdatum: IsoDate;
  ergebnis: PruefErgebnis;
  pruefumfang: string;
  prueferName: string; // Pflichtinhalt § 14 Abs. 7 BetrSichV
  fristEmpfehlungMonate: number | null;
  erfasstAm: IsoDateTime;
  pdfDateiname: string;
  pdfSha256: string;
}

export interface StichtagPruefart {
  pruefartId: Id;
  bezeichnung: string;
  katalogSchluessel: string | null;
  katalogEntwurf: boolean; // Schlüssel gesetzt, kein freigegebener Eintrag (wie F-38)
  frist: FestgelegteFrist | null; // am Stichtag (F-67 Nr. 2); null = „Frist über GBU festlegen“
  herstellerfrist: { monate: number; quelle: string } | null;
  gbuDokument: GbuDokument | null;
  letztePruefung: IsoDate | null; // F-67 Nr. 3
  letztePruefungHerkunft: Datumsherkunft;
  status: StatusErgebnis; // F-9 mit heute = Stichtag
  letzterNachweis: StichtagNachweis | null; // neuester mit Prüfdatum ≤ Stichtag
  offeneAnlaesse: number;
}

export interface StichtagMangel {
  id: Id;
  pruefartBezeichnung: string | null;
  schwere: MangelSchwere;
  beschreibung: string;
  erfasstAm: IsoDateTime;
  termin: IsoDate;
  terminUeberschritten: boolean; // termin < Stichtag
  statusAmStichtag: 'offen' | 'in_bearbeitung';
  verantwortlichName: string | null; // nie der Melder (F-68)
  ausNachweisVom: IsoDate | null;
}

export interface StichtagGeraet {
  geraetId: Id;
  bezeichnung: string;
  inventarnummer: string | null;
  geraetegruppe: string;
  geraetegruppeLabel: string;
  kategorie: GeraeteKategorie;
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  baujahr: number | null;
  bereichId: Id; // aktuell (Filter, Geltungsbereich)
  bereichName: string;
  bereichAmStichtag: { id: Id; name: string } | null; // nur bei Abweichung
  betriebsstatus: Betriebsstatus; // am Stichtag
  ausgemustertAm: IsoDate | null; // nur wenn ≤ Stichtag
  aufbewahrungBis: IsoDate | 'unbegrenzt' | null; // null = nicht ausgemustert
  gesamtStatus: FristStatus;
  gesamtStatusGrund: VorNutzungGrund | null;
  naechsteFaelligkeit: IsoDate | null;
  pruefarten: StichtagPruefart[]; // nach Bezeichnung
  offeneMaengel: StichtagMangel[];
}

export interface ExportStand {
  organisation: { name: string; bg: string | null };
  auswahl: ExportAuswahl;
  heute: IsoDate;
  erstelltAm: IsoDateTime;
  erstelltVonName: string;
  bereiche: { id: Id; name: string }[]; // tatsächlich exportierte Bereiche
  rekonstruiert: boolean; // stichtag < heute
  geraete: StichtagGeraet[]; // Bereich, Inventarnummer, Bezeichnung
  zaehler: Record<FristStatus, number> & { ausgemustert: number; offeneMaengel: number; gefaehrlich: number };
  katalogEntwuerfe: number;
  aufbewahrungJahre: number | null; // bis I4e immer null
}

export interface ExportKontext {
  heute: IsoDate;
  minStichtag: IsoDate; // heute − 10 Jahre
  bereiche: Bereich[]; // im Geltungsbereich
  grenzen: { xlsxZeilen: number; berichtZeilen: number; zipDateien: number; zipBytes: number };
}

export interface ExportManifestDatei {
  nachweisId: Id;
  pfad: string; // im ZIP, nach zipPfad()
  sha256: string;
  url: string; // '/api/nachweise/{id}'
}

export interface ExportManifest {
  zipDateiname: string;
  xlsxPfad: string; // 'pruefstand_{S}.xlsx'
  xlsxUrl: string; // '/api/export/xlsx?…&zip=1'
  dateien: ExportManifestDatei[];
  liesmich: string; // ohne Abschnitt „Nicht enthalten / Abweichung“ (ergänzt der Browser)
  pruefsummen: string;
}

export type ExportErgebnis<T> = { ok: true; wert: T } | { ok: false; meldung: string; feldfehler: Record<string, string> };

// ===================== Teil B: Sofortmeldung (I4d, F-74–F-78) =====================
// GEÄNDERT: MAIL_ARTEN = ['frist_digest', 'pruefer_woche', 'ma_hinweis', 'mangel_sofort'] as const;
// MAIL_ART_LABEL.mangel_sofort = 'Sofortmeldung gefährlicher Mangel'
// MAIL_ART_BESCHREIBUNG.mangel_sofort = 'Sofort, wenn an einem Gerät Ihrer Bereiche ein gefährlicher Mangel gemeldet wird.'
// GEÄNDERT: POSTEN_ARTEN = ['frist', 'pruefer_woche', 'ma_hinweis', 'mangel_sofort'] as const;
// UNVERÄNDERT: MAIL_ART_FUER_ROLLE (Lauf-Art je Rolle), ABBESTELLBARE_MAIL_ARTEN (mangel_sofort ist Pflicht)

export const SOFORT_MAIL_ARTEN_FUER_ROLLE: Record<Rolle, readonly MailArt[]> = {
  admin: ['mangel_sofort'],
  sifa: ['mangel_sofort'],
  verantwortlicher: ['mangel_sofort'],
  pruefer: [],
  mitarbeiter: [],
};

export const MANGEL_SOFORT_STUFE = 'gefaehrlich'; // ErinnerungPosten.stufe; stufeLabel → 'Gefährlicher Mangel'
export const MANGEL_SOFORT_VERSUCHE = 2;
export const MANGEL_SOFORT_NACHHOLEN_TAGE = 7;
export const MANGEL_SOFORT_MAX_STUNDE = 30;
export const MANGEL_SOFORT_BEGRUENDUNG =
  'Diese Sofortmeldung gehört zur Organisation des Arbeitsschutzes Ihres Betriebs (§ 16 ArbSchG) und kann nicht abbestellt werden. Empfänger legt der Admin je Bereich fest.';
export const MANGEL_GEMELDET_MIT_MAIL =
  'Mangel gemeldet. Der Verantwortliche erhält sofort eine E-Mail. Bei unmittelbarer Gefahr bitte zusätzlich direkt Bescheid geben.';

/** F-76: Rolle statt Name in der Sofortmail. */
export const MELDER_ROLLE_LABEL: Record<Rolle, string> = {
  admin: 'Admin',
  sifa: 'Sifa',
  verantwortlicher: 'Verantwortliche/r',
  pruefer: 'Prüfer/in',
  mitarbeiter: 'Mitarbeiter/in',
};

// GEÄNDERT (F-77): MailVersand.laufId: Id | null  // null nur bei art 'mangel_sofort'
// GEÄNDERT (R-I3-1): ProtokollPosten + inSumme: boolean
// GEÄNDERT (F-78): EigeneBenachrichtigungen + weitere: EigeneBenachrichtigung[]  // ADM/SIF/VER: [mangel_sofort], sonst []

// ===================== Teil C: Lebenszyklus (I4e, F-79–F-85) =====================
// GEÄNDERT: AKTIONEN + 'geraet.reaktivieren', 'aufbewahrung.einstellen'
// GEÄNDERT: EREIGNIS_TYPEN + 'stammdaten_geaendert', 'aufbewahrung_eingestellt', 'dokument_hochgeladen'
//   EREIGNIS_LABEL: 'Stammdaten geändert', 'Aufbewahrung eingestellt', 'Betriebsanleitung hochgeladen'
// GEÄNDERT: Geraet + ausgemustertAm: IsoDateTime | null; ausgemustertGrund: string | null
// GEÄNDERT: KOMPAKT_NUTZUNG_GRUENDE = ['ausgemustert', 'ausser_betrieb', 'gefaehrlicher_mangel', 'pruefung_ueberfaellig', 'nicht_bestanden', 'anlass'];
//   KOMPAKT_NUTZUNG_GRUND_LABEL.ausgemustert = 'Ausgemustert'
// GEÄNDERT: GeraeteFilter + ausgemustert?: boolean  // true = nur/zusätzlich ausgemusterte anzeigen (Default: ausblenden)

export const AUSGEMUSTERT_FEHLER = 'Das Gerät ist ausgemustert.';
export const AUSMUSTERUNG_BESTAETIGUNG = 'Das Gerät wird nicht mehr verwendet. Nachweise und Verlauf bleiben erhalten.';
export const AUFBEWAHRUNG_MAX_JAHRE = 30;
export const AUFBEWAHRUNG_HINWEIS =
  'Readyloop löscht keine Nachweise. Die Nachfrist dokumentiert, wie lange Sie Nachweise ausgemusterter Geräte mindestens aufbewahren. Eine Löschfunktion folgt erst nach rechtlicher Klärung.';

export interface LebenszyklusFolgen {
  zuordnungLoesen: boolean;
  uebernahmeBeenden: boolean;
  offeneMaengel: number;
  offeneAnlaesse: number;
}

export interface Ausmusterung {
  am: IsoDate;
  grund: string;
  aufbewahrungBis: IsoDate | 'unbegrenzt';
  nachfristAbgelaufen: boolean;
}

export const STAMMDATEN_FELDER = ['bezeichnung', 'inventarnummer', 'hersteller', 'typ', 'seriennummer', 'baujahr', 'einsatzort', 'kategorie'] as const;
export type StammdatenFeld = (typeof STAMMDATEN_FELDER)[number];
export const STAMMDATEN_FELD_LABEL: Record<StammdatenFeld, string>; // 'Bezeichnung', 'Inventarnummer', …, 'Einsatzort', 'Kategorie'

export interface StammdatenAenderung {
  feld: StammdatenFeld;
  alt: string | number | null;
  neu: string | number | null;
}

export interface AufbewahrungEinstellung {
  organisationId: Id;
  jahre: number | null; // null = unbegrenzt
  geaendertVon: Id | null;
  geaendertVonName: string | null;
  geaendertAm: IsoDateTime | null;
}

export const DOKUMENT_ARTEN = ['betriebsanleitung'] as const;
export type DokumentArt = (typeof DOKUMENT_ARTEN)[number];
export const DOKUMENT_ART_LABEL: Record<DokumentArt, string> = { betriebsanleitung: 'Betriebsanleitung' };
export const DOKUMENT_MAX_BYTES = 10 * 1024 * 1024;
export const DOKUMENT_MAX_JE_GERAET = 10;

export interface GeraetDokument {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  art: DokumentArt;
  titel: string;
  dateiname: string;
  groesse: number;
  sha256: string;
  hochgeladenVon: Id;
  hochgeladenVonName: string;
  hochgeladenAm: IsoDateTime;
}

// GEÄNDERT: GeraetDetail +
//   dokumente: GeraetDokument[];          // neueste zuerst
//   ausmusterung: Ausmusterung | null;
//   folgen: LebenszyklusFolgen;           // für den Ausmustern-Dialog (ohne Namen)
//   darfAusmustern: boolean; darfReaktivieren: boolean; darfDokumentHochladen: boolean;
```

### 17.2 `src/domain/schemas.ts` (Ergänzungen, Zod 4)

```ts
// Teil A – GET-Parameter (Seite, Routen); bereich mehrfach
export const exportAuswahlSchema = z
  .object({
    stichtag: isoDate, // Default heute (Dienst), Grenzen prüft der Dienst (heute − 10 J. … heute)
    bereich: z.array(uuid).max(50).default([]),
    ausgemustert: z.enum(['1']).optional(),
    nachweise: z.enum(['letzte', 'zeitraum']).default('letzte'),
    von: isoDate.optional(), // Pflicht bei 'zeitraum', ≤ stichtag
    zip: z.enum(['1']).optional(), // nur /api/export/xlsx: kein Protokoll (F-71)
  })
  .refine((v) => v.nachweise !== 'zeitraum' || (v.von !== undefined && v.von <= v.stichtag), {
    message: 'Bitte ein Startdatum vor dem Stichtag angeben.',
    path: ['von'],
  });

// Teil C
export const ausmusternSchema = z.object({
  geraetId: uuid,
  begruendung: z.string().trim().min(10, 'Mindestens 10 Zeichen').max(500),
  bestaetigt: checkbox.refine((v) => v, 'Bitte bestätigen.'),
});
export const reaktivierenSchema = z.object({ geraetId: uuid, begruendung: z.string().trim().min(10, 'Mindestens 10 Zeichen').max(500) });
export const stammdatenSchema = z.object({
  geraetId: uuid,
  bezeichnung: z.string().trim().min(2).max(120),
  inventarnummer: optionalText(40),
  hersteller: optionalText(120),
  typ: optionalText(120),
  seriennummer: optionalText(120),
  baujahr: optionalJahr, // 1900 … aktuelles Jahr
  einsatzort: z.enum(['', ...EINSATZORTE]), // '' = wie Bereich
  kategorie: z.enum(GERAETE_KATEGORIEN),
  folgenBestaetigt: checkbox,
});
export const aufbewahrungSchema = z.object({
  modus: z.enum(['unbegrenzt', 'jahre']),
  jahre: z.coerce.number().int().min(1).max(AUFBEWAHRUNG_MAX_JAHRE).optional(),
}).refine((v) => v.modus === 'unbegrenzt' || v.jahre !== undefined, { message: 'Bitte 1 bis 30 Jahre angeben.', path: ['jahre'] });
export const dokumentHochladenSchema = z.object({
  geraetId: uuid,
  titel: z.string().trim().max(200).optional(), // leer → Dateiname ohne Endung; dann 3–200
  datei: pdfDatei(DOKUMENT_MAX_BYTES), // wie Nachweis-PDF
});
```

Hilfsbausteine (`isoDate`, `uuid`, `checkbox`, `optionalText`, `optionalJahr`, `pdfDatei`) wie in den bestehenden Schemas; fehlende legt BE-42/BE-52 an. `EINSATZORTE`/`GERAETE_KATEGORIEN` = bestehende Konstanten.

### 17.3 `src/domain/rechte.ts` (Ergänzungen)

```ts
// RECHTE['export.erstellen'] = ['admin', 'sifa', 'verantwortlicher'];   // BE-42; VER nur eigene Bereiche (Dienst)
// RECHTE['geraet.reaktivieren'] = ['admin'];                             // BE-52
// RECHTE['aufbewahrung.einstellen'] = ['admin'];                         // BE-52
// Ausmustern, Stammdaten, Dokument hochladen = 'geraet.bearbeiten' + Geltungsbereich + nicht ausgemustert
// Dokument lesen = 'geraet.lesen' + Geltungsbereich (PRF: Gerät mit zugewiesener Prüfart)

/** F-66: VER nur eigene Bereiche; ADM/SIF alle Bereiche der Organisation (prüft der Aufrufer); sonst false. */
export function darfExportBereiche(sitzung: Pick<Sitzung, 'rolle' | 'bereichIds'>, bereichIds: readonly Id[]): boolean;
```

### 17.4 `src/domain/stichtag.ts` und `src/domain/export.ts` (neu, rein)

```ts
// stichtag.ts
export interface StichtagEingabe {
  geraet: Geraet;
  pruefarten: GeraetPruefart[];
  nachweise: Nachweis[]; // des Geräts
  anlaesse: Anlass[];
  maengel: Mangel[];
  ereignisse: Ereignis[]; // des Geräts: frist_freigegeben, betriebsstatus_geaendert, geraet_verschoben (stammdaten_geaendert ignoriert)
  bereiche: Bereich[];
  katalog: KatalogEintrag[];
  gruppen: { schluessel: string; label: string }[];
  namen: Record<Id, string>; // Benutzer-ID → Name (nur für Verantwortliche von Mängeln)
  aufbewahrungJahre: number | null;
}
/** F-67: Stand am Ende von `stichtag` (Europe/Berlin); null, wenn das Gerät am Stichtag nicht existierte. */
export function standZumStichtag(e: StichtagEingabe, stichtag: IsoDate): StichtagGeraet | null;
/** F-67: heute − 10 Jahre ≤ s ≤ heute und gültiges Datum. */
export function stichtagGueltig(s: string, heute: IsoDate): { ok: true } | { ok: false; fehler: string };
/** Ende des Kalendertags in Europe/Berlin als UTC-Zeitpunkt (für Vergleiche mit IsoDateTime). */
export function endeDesTages(s: IsoDate): IsoDateTime;

// export.ts
export type ExportZelle = { art: 'text'; wert: string } | { art: 'zahl'; wert: number } | { art: 'datum'; wert: IsoDate } | { art: 'leer' };
export const EXPORT_BLAETTER = ['Info', 'Prüfungen', 'Offene Mängel', 'Nachweise'] as const;
export const EXPORT_SPALTEN_PRUEFUNGEN: readonly string[]; // F-68, genau diese Reihenfolge
export const EXPORT_SPALTEN_MAENGEL: readonly string[];
export const EXPORT_SPALTEN_NACHWEISE: readonly string[];
export const EXPORT_REKONSTRUKTION_HINWEIS: string; // F-67 Nr. 8 wörtlich
export function exportZeilen(stand: ExportStand, nachweise: ExportManifestDatei[] | StichtagNachweis[]): {
  info: [string, ExportZelle][];
  pruefungen: ExportZelle[][];
  maengel: ExportZelle[][];
  nachweise: ExportZelle[][];
};
export function exportHinweise(stand: ExportStand): string[];
export function betriebKurz(name: string): string;
export function sichererPfadteil(text: string, max?: number): string; // Default 60
export function nachweiseFuerZip(stand: ExportStand, umfang: ExportNachweisUmfang, alle: StichtagNachweis[]): StichtagNachweis[];
export function zipPfade(stand: ExportStand, nachweise: StichtagNachweis[]): ExportManifestDatei[]; // eindeutige Pfade
export function liesmichText(stand: ExportStand, dateien: number): string;
export function pruefsummenText(dateien: ExportManifestDatei[]): string; // „{sha256}  {pfad}“ je Zeile
export function dateinameXlsx(stand: ExportStand): string;
export function dateinameZip(stand: ExportStand): string;
```

`StichtagNachweis` für alle Nachweise der Auswahl liefert der Dienst (Repository-Rohdaten), nicht `standZumStichtag`.

### 17.5 `src/domain/mangel-sofort.ts` (neu, rein)

```ts
export interface MangelSofortEingabe {
  organisation: Organisation;
  mangel: Pick<Mangel, 'id' | 'geraetId' | 'geraetPruefartId' | 'schwere' | 'status' | 'erfasstVon' | 'erfasstAm'>;
  melderRolle: Rolle; // Rolle der Mitgliedschaft des Erfassers (Name wird nie übergeben)
  geraet: Pick<Geraet, 'id' | 'bezeichnung' | 'inventarnummer' | 'bereichId' | 'betriebsstatus'>;
  bereich: Bereich;
  pruefartBezeichnung: string | null;
  einstellung: ErinnerungEinstellung | null; // null = Standard
  mitglieder: LaufMitglied[]; // aktive, mit E-Mail (Typ aus I3)
  bisherigeErfolgreich: readonly string[]; // Posten-Schlüssel mit erfolgreichem oder vorbereitetem Versand
}
export interface MangelSofortMail {
  empfaenger: { benutzerId: Id; email: string; rolle: Rolle };
  rolle: PostenRolle;
  hinweis: 'Bereich ohne Verantwortlichen' | null;
  schluessel: string; // mangel:{mangelId}:{empfaengerId}
}
export function mangelSofortSchluessel(mangelId: Id, empfaengerId: Id): string;
/** F-75: je Empfänger eine Mail; [] bei Schwere ≠ gefaehrlich, behoben, ausgemustert oder ohne Empfänger. Deterministisch. */
export function planeMangelSofort(e: MangelSofortEingabe): MangelSofortMail[];

// src/server/mail/vorlagen.ts (Ergänzung)
export function renderMangelSofort(
  mail: MangelSofortMail,
  kontext: {
    organisationName: string;
    geraet: { id: Id; bezeichnung: string; inventarnummer: string | null };
    bereichName: string;
    pruefartBezeichnung: string | null;
    mangelId: Id;
    gemeldetAm: IsoDateTime;
    melderRolle: Rolle;
    siteUrl: string;
    versandId: Id;
  },
): GerenderteMail; // ohne List-Unsubscribe; X-Readyloop-Art: mangel_sofort
```

### 17.6 `src/domain/lebenszyklus.ts` (neu, rein)

```ts
export function lebenszyklusFolgen(
  geraet: Pick<Geraet, 'kategorie' | 'zugeordnetAn'>,
  offeneUebernahme: boolean,
  ziel: { art: 'ausmustern' } | { art: 'kategorie'; neu: GeraeteKategorie },
  zaehler: { offeneMaengel: number; offeneAnlaesse: number },
): LebenszyklusFolgen;
export function stammdatenAenderungen(
  alt: Pick<Geraet, StammdatenFeld>,
  neu: Record<StammdatenFeld, string | number | null>,
): StammdatenAenderung[];
export function aufbewahrungBis(ausgemustertAm: IsoDateTime, jahre: number | null): IsoDate | 'unbegrenzt';
export function nachfristAbgelaufen(bis: IsoDate | 'unbegrenzt', heute: IsoDate): boolean;
/** F-80: AUSGEMUSTERT_FEHLER oder null. */
export function ausgemustertSperre(geraet: Pick<Geraet, 'betriebsstatus'>): string | null;
// GEÄNDERT nutzung.ts: nutzungAus() liefert bei 'ausgemustert' Grund 'Ausgemustert'; uebernahmeHinweis() lehnt ab
// GEÄNDERT kompakt.ts: Grund 'ausgemustert' an erster Stelle (F-80)
```

### 17.7 `src/server/repo/types.ts` (Ergänzungen)

```ts
// Teil A (Repository, Sitzung, RLS)
export interface ExportRohdaten {
  organisation: Organisation;
  bereiche: Bereich[];
  geraete: Geraet[];
  pruefarten: GeraetPruefart[];
  nachweise: Nachweis[]; // nur Metadaten
  anlaesse: Anlass[];
  maengel: Mangel[];
  ereignisse: Ereignis[]; // Typen siehe StichtagEingabe
  katalog: KatalogEintrag[];
  namen: Record<Id, string>;
  aufbewahrungJahre: number | null;
}
holeExportRohdaten(organisationId: Id, bereichIds: readonly Id[] | null): Promise<ExportRohdaten>; // null = alle sichtbaren
protokolliereExport(organisationId: Id, daten: {
  format: ExportFormat; stichtag: IsoDate; bereichIds: Id[]; geraete: number; pruefarten: number; nachweise: number; mitAusgemusterten: boolean;
}, ereignis: Ereignis /* Demo */): Promise<void>;

// Teil B (ErinnerungsSystemRepository, Service-Role)
holeMangelSofortDaten(organisationId: Id, mangelId: Id, heute: IsoDate): Promise<Omit<MangelSofortEingabe, 'bisherigeErfolgreich'> & { bisherigeErfolgreich: string[] } | null>;
offeneGefaehrlicheMaengel(organisationId: Id, seit: IsoDate): Promise<Id[]>; // offen/in_bearbeitung, Gerät nicht ausgemustert
reserviereMangelSofort(daten: { versand: MailVersand; posten: ErinnerungPosten[] }): Promise<'ok' | 'bereits' | 'limit'>;

// Teil C (Repository)
ausmustern(daten: { geraetId: Id; grund: string; jetzt: IsoDateTime; ereignisse: Ereignis[] /* Demo */ }): Promise<void>;
reaktivieren(daten: { geraetId: Id; grund: string; ereignis: Ereignis }): Promise<void>;
speichereStammdaten(daten: { geraetId: Id; werte: Record<StammdatenFeld, string | number | null>; folgenBestaetigt: boolean; ereignisse: Ereignis[] }): Promise<void>;
holeAufbewahrung(organisationId: Id): Promise<AufbewahrungEinstellung>; // fehlt → jahre null
speichereAufbewahrung(organisationId: Id, jahre: number | null, ereignis: Ereignis): Promise<AufbewahrungEinstellung>;
listeDokumente(geraetId: Id): Promise<GeraetDokument[]>;
speichereDokument(dokument: GeraetDokument, inhalt: Uint8Array, ereignis: Ereignis): Promise<void>;
holeDokumentInhalt(dokumentId: Id): Promise<{ dokument: GeraetDokument; inhalt: Uint8Array } | null>;
```

### 17.8 `src/server/data.ts` (Ergänzungen)

```ts
/** export.erstellen; sonst notFound(). */
export async function holeExportKontext(): Promise<ExportKontext>;
/** export.erstellen + Auswahl aus searchParams; protokolliert Format 'bericht' (F-71). */
export async function holeExportBericht(searchParams: Record<string, string | string[] | undefined>): Promise<ExportErgebnis<ExportStand>>;
// GEÄNDERT: holeGeraetDetail() füllt dokumente, ausmusterung, folgen, darfAusmustern, darfReaktivieren, darfDokumentHochladen (Teil C)
// GEÄNDERT: listeGeraete(filter) blendet ausgemusterte aus, außer filter.ausgemustert (Teil C)
/** aufbewahrung.einstellen; sonst notFound(). */
export async function holeAufbewahrung(): Promise<AufbewahrungEinstellung>;
/** geraet.lesen + Geltungsbereich; sonst null. */
export async function holeDokumentPdf(id: Id): Promise<{ dateiname: string; inhalt: Uint8Array } | null>;
```

### 17.9 `src/server/actions.ts` (Ergänzungen und Änderungen)

```ts
// GEÄNDERT (Teil B): mangelMelden, mangelErfassen – bei schwere 'gefaehrlich' nachDerAntwort(sendeMangelSofort …);
//   mangelMelden-Meldung: MANGEL_GEMELDET_MIT_MAIL bei mailModus() !== 'aus', sonst unverändert.

/** geraet.bearbeiten + Geltungsbereich; F-79. Felder geraetId, begruendung, bestaetigt. Erfolg: revalidatePath('/geraete', `/geraete/${id}`), { status: 'ok', meldung: 'Gerät ausgemustert' }. */
export async function geraetAusmustern(prev: ActionState, formData: FormData): Promise<ActionState>;
/** geraet.reaktivieren; F-81. Felder geraetId, begruendung. Meldung 'Ausmusterung zurückgenommen – Gerät ist außer Betrieb'. */
export async function geraetReaktivieren(prev: ActionState, formData: FormData): Promise<ActionState>;
/** geraet.bearbeiten + Geltungsbereich; F-83. Felder nach stammdatenSchema. Erfolg: redirect(`/geraete/${id}?gespeichert=1` + ggf. '&etikett=1'). */
export async function stammdatenSpeichern(prev: ActionState, formData: FormData): Promise<ActionState>;
/** aufbewahrung.einstellen; F-82. Felder modus, jahre. */
export async function aufbewahrungSetzen(prev: ActionState, formData: FormData): Promise<ActionState>;
/** geraet.bearbeiten + Geltungsbereich; F-84. Felder geraetId, titel, datei. Meldung 'Betriebsanleitung gespeichert'. */
export async function dokumentHochladen(prev: ActionState, formData: FormData): Promise<ActionState>;
```

### 17.10 Dienste und Server-Hilfen (intern, BE)

```ts
// src/server/dienste-export.ts
export async function pruefeExportAuswahl(sitzung: Sitzung, repo: Repository, roh: unknown, heute: IsoDate): Promise<ExportErgebnis<ExportAuswahl>>;
export async function erstelleExportStand(sitzung: Sitzung, repo: Repository, auswahl: ExportAuswahl, format: ExportFormat, zeit: Zeit): Promise<ExportErgebnis<{ stand: ExportStand; alleNachweise: StichtagNachweis[] }>>;
export async function protokolliereExport(sitzung: Sitzung, repo: Repository, stand: ExportStand, format: ExportFormat, nachweise: number, jetzt: Date): Promise<void>;
// src/server/export/xlsx.ts
export async function erzeugeExportXlsx(stand: ExportStand, nachweise: StichtagNachweis[] | ExportManifestDatei[]): Promise<Uint8Array>;
// src/server/export/routen.ts
export async function exportXlsxAntwort(request: Request): Promise<Response>;
export async function exportManifestAntwort(request: Request): Promise<Response>;

// src/server/erinnerungen/mangel-sofort.ts
export async function sendeMangelSofort(
  repo: ErinnerungsSystemRepository,
  adapter: MailAdapter | null,
  opt: { organisationId: Id; mangelId: Id; melderBenutzerId?: Id; jetzt: Date; heute: IsoDate; trockenlauf?: boolean; warte?: (ms: number) => Promise<void> },
): Promise<{ mails: number; fehler: number; uebersprungen: number; limit: boolean }>;
// src/server/nach-antwort.ts
export function nachDerAntwort(aufgabe: () => Promise<unknown>): void;

// src/server/dienste-lebenszyklus.ts
export async function geraetAusmustern(sitzung: Sitzung, repo: Repository, e: z.infer<typeof ausmusternSchema>, jetzt: Date): Promise<DienstErgebnis<{ geraetId: Id }>>;
export async function geraetReaktivieren(sitzung: Sitzung, repo: Repository, e: z.infer<typeof reaktivierenSchema>, jetzt: Date): Promise<DienstErgebnis<{ geraetId: Id }>>;
export async function stammdatenSpeichern(sitzung: Sitzung, repo: Repository, e: z.infer<typeof stammdatenSchema>, jetzt: Date): Promise<DienstErgebnis<{ geraetId: Id; etikettHinweis: boolean }>>;
export async function holeAufbewahrung(sitzung: Sitzung, repo: Repository): Promise<AufbewahrungEinstellung>;
export async function aufbewahrungSetzen(sitzung: Sitzung, repo: Repository, jahre: number | null, jetzt: Date): Promise<DienstErgebnis<AufbewahrungEinstellung>>;
// src/server/dienste-dokumente.ts
export async function dokumentHochladen(sitzung: Sitzung, repo: Repository, e: { geraetId: Id; titel: string | null; datei: HochgeladeneDatei }, jetzt: Date): Promise<DienstErgebnis<{ id: Id; geraetId: Id }>>;
export async function holeDokumentPdf(sitzung: Sitzung, repo: Repository, id: Id): Promise<{ dateiname: string; inhalt: Uint8Array } | null>;
```

### 17.11 Routen I4

| Route | Besitzer | Zugriff |
|---|---|---|
| `/export` | FE (FE-32, FE-34) | `export.erstellen`, sonst 404 |
| `/export/bericht` | FE (FE-33) | `export.erstellen` + Auswahl im Geltungsbereich; protokolliert; `noindex` |
| `GET /api/export/xlsx` | BE (BE-45) | wie oben; `nodejs`, `force-dynamic`, `maxDuration = 60`; Download |
| `GET /api/export/manifest` | BE (BE-45) | wie oben; JSON; 422 bei > 500 Nachweisen |
| `/geraete/[id]/bearbeiten` | FE (FE-37) | `geraet.bearbeiten` + Geltungsbereich, nicht ausgemustert; sonst 404 |
| `/admin/aufbewahrung` | FE (FE-39) | `aufbewahrung.einstellen`, sonst 404 |
| `GET /api/dokumente/[id]` | BE (BE-57) | `geraet.lesen` + Geltungsbereich; sonst 404 |

### 17.12 Umgebungsvariablen I4

Keine neuen. Mail wie I3 (`RESEND_*`, `MAIL_*`, `NEXT_PUBLIC_SITE_URL`); die Sofortmeldung nutzt dieselben Variablen und verweigert ohne `NEXT_PUBLIC_SITE_URL` im Produktionsmodus wie F-36 (kein Versand, kein Protokoll).

## 18. Spätere Inkremente (Pakete grob)

**I4 Rest** – in §16 geplant (I4c, I4d, I4e). Kandidaten danach: Sammel-Freigabe von GBU-Fristen nach einem Import (Q-69); signierter Direkt-Upload/-Download für Nachweise und Dokumente (Q-104, abhängig vom G-5b-Befund); Liste „Exporte“ für ADM (Q-91); Löschfunktion nach Nachfrist (Q-100, nach Juristen-Klärung); Prüfart nachträglich hinzufügen (Q-101).

**I5 NFC, PWA, Offline** – in §19 geplant (Pakete), Vertrag §20. Kandidaten danach: Offline-Erfassung (Q-107), Schalter „Offline verfügbar machen“ (Q-110), serverseitiges Neukodieren von Fotos (Q-113), Fotos im Export (Q-116), Fotosymbol in der Mängelliste (Q-121).

**I6 Prüfdienstleister** – BE: Sammelupload; Import Prüfgeräte-CSV/XML über Inventarnummer (nutzt die Import-Strecke aus I4a). FE: Upload, Prüf- und Bestätigungsmaske. (KI-Import nach I4b vorgezogen.)

**I7 Should/Could-Rest** – nach Pilotfeedback priorisieren.

## 19. Inkrement 5 – NFC, PWA, Offline-Lesen, Foto zum Mangel – Pakete

Fachregeln F-86 bis F-97, User Stories US-69 bis US-78, P-15/P-16, Rechte-Matrix (Zeilen I5), RLS I5, Datenmodell (`mangel_foto`, Offline-Schnappschuss), Datenkatalog §6a, offene Fragen Q-107 bis Q-124, Gate G-5c: `docs/requirements.md`. Vertrag: §20 unten. Freigabe Max 02.12.2026.

**Reihenfolge der Teile:** Vertrag (BE-60) → drei unabhängige Stränge, die parallel laufen dürfen: **A Foto zum Mangel** (BE-62 → BE-63 → FE-42 → FE-43), **B PWA/Offline** (BE-61 → FE-40 → FE-41, dazu BE-64 für das Abmelden), **C NFC** (BE-61 → FE-44, Ereignis über BE-64). Migration BE-65 parallel ab BE-60; BE-66 am Ende. Ein QA-Lauf QA-9, dann Commit.

**Nicht in dieser Runde:** Offline-Schreibvorgänge/Synchronisierung, Push, Background Sync, eigener NFC-Token, Scan-Zählung, Fotos an Nachweisen/Anlässen, Fotos für MA/QR-Seite/Mails/Export, serverseitiges Neukodieren (`sharp`), signierter Direkt-Upload (Q-104), neue npm-Abhängigkeiten.

### 19.0 Code-Stand (geprüft 02.12.2026, main 2217b6d)

| Thema | Befund | Folge |
|---|---|---|
| Token/URL | `src/server/token.ts`: `neuerToken()` 16 Byte base64url, `tokenUrl()` = `{NEXT_PUBLIC_SITE_URL ∣∣ http://localhost:3000}/g/{token}`, `kurzUrl()` | NFC nutzt exakt `Etikett.url` bzw. `GeraetNutzung.etikett.url`; **kein** neuer Token, keine Migration für NFC außer Ereignistyp |
| QR-Seite | `src/app/g/[token]/page.tsx` dynamisch, `holeTokenSeite` → `TokenSeite { ansicht, angemeldet, andereOrganisation, kurz, akteUrl }`; Middleware setzt `Cache-Control: no-store` für `/g/*` (`src/server/kopfzeilen.ts`) | SW speichert kein HTML (F-90); Schnappschuss schreibt die Seite selbst aus `seite.ansicht` (F-91). `OeffentlicheGeraeteansicht.pruefarten[].letzterNachweis.prueferName` muss beim Schnappschuss wegfallen |
| Meine Geräte | `src/app/meine-geraete/page.tsx` → `listeMeineGeraete()` → `MeinGeraet[]` (`GeraetStatusKern` + `bezug`) | Schnappschuss über `offlineMeineGeraete(sitzung, geraete, jetzt)` (rein) |
| Kompakt | `src/domain/kompakt.ts`: `kompaktAussagen(kern)`, `kompaktTexte(a)`, `unklarHinweis(a)` | Offline-Anzeige baut darauf auf, keine zweite Statuslogik |
| Etiketten | `/etiketten` → `holeEtiketten` → `EtikettenErgebnis { etiketten: Etikett[] }` mit `url`; Druck-CSS `src/app/etiketten/druck.css` | CSV im Browser aus `etiketten` (F-87), Abschnitt `print:hidden` |
| Geräteakte Etikett | `src/components/NutzungAbschnitt.tsx` zeigt `nutzung.etikett` und bindet `EtikettErneuernForm` ein | NFC-Abschnitt dort (FE-44) |
| Mangel melden | `MangelMeldenForm` (Client, `useGeprueftesFormular(mangelMelden)`), Action `mangelMelden` liest `felder(formData, ['geraetId','schwere','beschreibung'])`; Büro: `MangelForm` + `mangelErfassen` | `fotos` per `formData.getAll('fotos')` (mehrere Dateien), leere Dateien (Größe 0) verwerfen |
| Datei-Upload | `dokumentHochladen` (Action + `src/server/dienste-dokumente.ts`): `z.file()`, Magic Bytes, SHA-256 (`src/server/pdf.ts` `sha256Hex`), `HOSTING_UPLOAD_GRENZE_BYTES` 4,5 MB bei `VERCEL=1`; Route `/api/dokumente/[id]` mit `private, no-store`, `nosniff`, `sandbox` | Fotos nach demselben Muster; Grenze 4 MB je Anfrage |
| Abmelden | `abmelden()` in `src/server/actions.ts` → `redirect('/login')`; Demo-Rolle über `setzeDemoRolle` | `abmelden` → `redirect('/api/sitzung/beendet')` (BE-64) |
| PWA | kein Manifest, kein Service Worker, nur `src/app/icon.svg`; `viewport.themeColor` `#44546a` in `layout.tsx` | FE-40 |
| Tests | `vitest` mit `environment: node`, Muster `tests/**/*.test.ts` und `src/**/*.test.ts` | FE-Tests als `.ts` mit Attrappen (Cache API, `NDEFReader`, Service-Worker-`self`) |
| Ereignisse | `EREIGNIS_TYPEN` endet mit `dokument_hochgeladen`; `VerlaufListe.beschreibung()` erschöpfender `switch` | BE-60 ergänzt drei minimale `case`-Zweige (wie BE-42/BE-52) |

### 19.0.1 Dateibesitz

| Besitzer | Dateien |
|---|---|
| backend-dev | `src/domain/**` (neu `offline.ts`, `nfc.ts`), `src/server/**` (neu `bild.ts`, `dienste-mangel-fotos.ts`), `src/app/api/**` (neu `api/maengel/fotos/[id]/route.ts`, `api/sitzung/beendet/route.ts`), `supabase/**`, `tests/**`; **ausnahmsweise** die minimalen `case`-Zweige in `src/components/VerlaufListe.tsx` nur in BE-60 |
| frontend-dev | FE-40: `src/app/manifest.ts`, `src/app/apple-icon.tsx`, `src/app/pwa-icon/[variante]/route.tsx`, `src/app/layout.tsx`, `public/sw.js`, `src/app/offline/page.tsx`, `src/components/OfflineAnsicht.tsx`, `src/components/offline-speicher.ts`, `src/components/offline-speicher.test.ts`, `src/components/sw.test.ts` (alle neu außer `layout.tsx`) · FE-41: `src/components/{OfflineAbgleich,OfflineSchnappschuss,AppInstallHinweis}.tsx` (neu), `src/components/AppHeader.tsx`, `src/components/OeffentlicheKopfleiste.tsx`, `src/components/AbmeldenForm.tsx`, `src/components/formular.tsx`, `src/app/login/page.tsx`, `src/app/meine-geraete/page.tsx`, `src/app/g/[token]/page.tsx` · FE-42: `src/components/FotoAuswahl.tsx`, `src/components/bild-verkleinern.ts`, `src/components/bild-verkleinern.test.ts` (neu), `src/components/MangelMeldenForm.tsx`, `src/components/MangelForm.tsx` · FE-43: `src/app/maengel/[id]/page.tsx`, `src/components/{MangelFotos,MangelFotoNachreichenForm,MangelFotoEntfernenForm}.tsx` (neu), `src/components/VerlaufListe.tsx` · FE-44: `src/components/NfcAufkleber.tsx`, `src/components/nfc-web.ts`, `src/components/nfc-web.test.ts`, `src/components/NfcListe.tsx` (neu), `src/components/NutzungAbschnitt.tsx`, `src/components/EtikettErneuernForm.tsx`, `src/app/etiketten/page.tsx` |
| designer | `docs/design/**` (neu `designsystem-i5.md`, `umsetzung-i5.md`) |
| niemand ohne Absprache | `package.json` + Lockfile (**keine** neue Abhängigkeit in I5), `next.config.*`, `tsconfig.json`, `eslint.config.*`, `src/middleware.ts`, `src/app/globals.css`, `vercel.json`, `.env.example` (keine neuen Variablen) |

- **Parallel möglich (keine gemeinsamen Dateien):** BE-61, BE-62, BE-65 nach BE-60 untereinander; FE-40, FE-42, FE-44 untereinander (nach BE-60 und D-I5); FE-43 zu FE-40/FE-41/FE-44; Backend-Strang zu Frontend-Strang jederzeit nach BE-60.
- **Nacheinander:** BE-63 nach BE-62 · BE-64 nach BE-63 (gemeinsame `actions.ts`, Demo-Repository) · BE-66 nach BE-64 und BE-65 · FE-41 nach FE-40 (`offline-speicher.ts`) · FE-43 nach FE-42 (`FotoAuswahl.tsx`) · FE-40-Anzeige mit echter Logik ab BE-61 (vorher Stubs, Typecheck grün) · FE-43/FE-42 mit Daten ab BE-63 · FE-44 Ereignis ab BE-64.
- Migration (Zeitstempel fest): `20261208000000_inkrement5.sql` (BE-65). Ersetzt den `ereignis.typ`-Check und enthält alle bisherigen Typen plus `mangel_foto_hinzugefuegt`, `mangel_foto_entfernt`, `nfc_beschrieben`. Statischer Test in eigener Datei `tests/migration-inkrement5.test.ts`; `tests/migration.test.ts` bleibt unverändert grün (`grant … to anon` weiterhin genau einmal).

### 19.0.2 Designer zuerst (D-I5)

Der designer liefert `docs/design/designsystem-i5.md` und `docs/design/umsetzung-i5.md` (Pakete D-I5a PWA/Offline, D-I5b Foto, D-I5c NFC). Ohne Lieferung gelten die Defaults rechts. Erkennungszeichen bleibt die Prüfplakette (`docs/design/corporate-design.md`).

| Paket | Designer vorher? | Was der designer liefert | Default ohne Lieferung |
|---|---|---|---|
| FE-40 Icons, Manifest, Offline-Seite | ja (D-I5a) | App-Icon aus der Prüfplakette (Varianten `any` und maskable mit Sicherheitszone 80 %, 180 px Apple), `theme_color`/`background_color`; Offline-Seite: Band „Offline – Stand von …“ (Farbe, Symbol, nicht nur Farbe), Gerätekarte offline (drei Aussagen wie I3K, Zusatzzeile „laut Stand“), Zustand „veraltet“, Leerzustände, Knopf „Erneut laden“ | Icon = Plakette `icon.svg` auf `paper`, Band im Stil `Meldung art="warnung"`, Karten wie `MeinGeraetKarte` ohne Aktionen |
| FE-41 Install-Hinweis, Offline-Meldung in Formularen | ja, klein (D-I5a) | eingeklappter Hinweis „Als App auf dem Startbildschirm“ (zwei kurze Anleitungen); Fehlermeldung „Keine Verbindung …“ | `Unteraufklapper`; `Meldung art="fehler"` |
| FE-42 Fotoauswahl | ja (D-I5b) | Feld „Fotos (optional, bis 3)“ mit Hinweis „keine Personen“, Knopf ≥ 48 px, Miniaturen 72 px mit „Entfernen“, Verarbeitungszustand, Fehlerzeilen je Foto, Platz im MA-Formular über der festen Aktionsleiste | `FeldGruppe` + Raster aus Miniaturen |
| FE-43 Fotos in der Mangelakte | ja, klein (D-I5b) | Galerie im Mangelkopf (Miniaturen 96 px, Link auf Bild), entfernte Fotos als Platzhalter mit Grund, Disclosures „Foto nachreichen“ und „Foto entfernen“ (ADM, Begründung) | `Unteraufklapper` wie „Behebung eintragen“ |
| FE-44 NFC | ja, klein (D-I5c) | Abschnitt in der Geräteakte unter „Aufkleber“: zwei Aktionen, Wartezustand „Aufkleber an die Rückseite des Handys halten“, Ergebnisse `passt`/`alte_adresse`/`fremd`/`leer`; Abschnitt „NFC-Aufkleber“ auf `/etiketten` (Bestellhinweis als Liste, CSV-Knopf) | Disclosure-Muster E-5 („Aufkleber erneuern“), `Meldung` für Ergebnisse |

### 19.0.3 Reihenfolge

```
BE-60 ──┬── BE-62 ── BE-63 ── BE-64 ──┐
        ├── BE-61 ──────────────────────┼── BE-66 ──┐
        └── BE-65 ──────────────────────┘           │
D-I5 ──┬── FE-40 ── FE-41 ─────────────────────────┤
       ├── FE-42 ── FE-43 ─────────────────────────┼── QA-9 ── Commit
       └── FE-44 ──────────────────────────────────┘
(FE kompiliert gegen die Stubs aus BE-60; Offline-Logik ab BE-61, Foto-Daten ab BE-63, NFC-Ereignis und Abmelden ab BE-64)
```

| Paket | Besitzer | Inhalt | Hängt ab von | Parallel |
|---|---|---|---|---|
| BE-60 | backend-dev | Vertrag I5: Typen, Schemas, Rechte, Stubs `offline.ts`/`nfc.ts`/`bild.ts`, Repository-Interfaces + Stubs, `data.ts`/`actions.ts`-Stubs, `VerlaufListe`-Minimalfälle | – | – |
| BE-61 | backend-dev | Domäne Offline (Schnappschuss, Anzeige, Schlüssel) und NFC (Prüfen, CSV, NDEF-Länge) + Tests | BE-60 | ja (BE-62, BE-65, alle FE) |
| BE-62 | backend-dev | Bildprüfung: Signatur, Abmessungen, Metadaten entfernen (JPEG/PNG/WebP), HEIC erkennen + Tests | BE-60 | ja (BE-61, BE-65) |
| BE-63 | backend-dev | Foto-Dienste (anhängen beim Melden/Erfassen, nachreichen, entfernen, ausliefern), Demo-Speicher und Demo-Foto, `holeMangel` mit Fotos, Actions, Route `/api/maengel/fotos/[id]` + Tests | BE-62 | ja (BE-61, BE-65) |
| BE-64 | backend-dev | Abmelden über `/api/sitzung/beendet` (Clear-Site-Data), Action/Dienst `nfcBeschrieben`, Demo-Ereignis + Tests | BE-63 | ja (BE-65) |
| BE-65 | backend-dev | Migration I5: `mangel_foto`, Hilfsfunktionen, RPCs, Bucket `mangel_fotos` + Policies, Ereignistypen, pgTAP, statischer Test | BE-60 | ja (BE-61–BE-64) |
| BE-66 | backend-dev | Supabase-Repository I5 + Mapping (Fotos mit Storage, Entfernen mit Service-Rolle, NFC-RPC) | BE-64, BE-65 | – |
| D-I5 | designer | D-I5a, D-I5b, D-I5c nach 19.0.2 | – | ja |
| FE-40 | frontend-dev | Manifest, Icons, `layout`-Metadaten, `public/sw.js`, Offline-Seite, Cache-Helfer + Tests | BE-60, D-I5a | ja (FE-42, FE-44) |
| FE-41 | frontend-dev | SW-Registrierung, Schlüssel-Abgleich, Schnappschüsse schreiben, Abmelden löscht, Install-Hinweis, Offline-Meldung in Formularen | FE-40 | ja (FE-42–FE-44) |
| FE-42 | frontend-dev | Fotoauswahl mit Verkleinerung im Browser in „Mangel melden“ und „Mangel erfassen“ | BE-60, D-I5b | ja (FE-40, FE-41, FE-44) |
| FE-43 | frontend-dev | Fotos in der Mangelakte, nachreichen, entfernen; Verlaufstexte I5 | FE-42 | ja (FE-40, FE-41, FE-44) |
| FE-44 | frontend-dev | NFC: Web NFC beschreiben/prüfen in der Akte, URL-Liste + Bestellhinweis auf `/etiketten`, Hinweis beim Erneuern | BE-60, D-I5c | ja (FE-40–FE-43) |
| QA-9 | test-runner | typecheck, lint, test, build; Demo-Durchlauf US-69–US-78 im Produktionsbuild | alle | – |

---

#### BE-60 Vertrag I5

Dateien: `src/domain/types.ts` (§20.1), `src/domain/schemas.ts` (§20.2), `src/domain/rechte.ts` (§20.3: `mangel.foto_entfernen` → `['admin']`), `src/domain/offline.ts` und `src/domain/nfc.ts` (§20.4: Konstanten, Texte und Typen fertig; Funktionen `throw new Error('nicht implementiert (BE-61)')`), `src/server/bild.ts` (§20.5, Stubs `… (BE-62)`), `src/server/repo/types.ts` (§20.6), Demo- und Supabase-Repository (neue Methoden `throw … (BE-63/BE-64/BE-66)`), `src/server/data.ts` (§20.7: `holeMangelFoto` Stub; `holeMangel` liefert vorerst `fotos: []`, `darfFotoNachreichen: false`, `darfFotoEntfernen: false`), `src/server/actions.ts` (§20.8: neue Actions als Stubs mit `{ status: 'fehler', meldung: 'Noch nicht verfügbar.' }`), `src/components/VerlaufListe.tsx` (nur `case 'mangel_foto_hinzugefuegt' | 'mangel_foto_entfernt' | 'nfc_beschrieben'` mit Titel aus `EREIGNIS_LABEL`), `tests/rechte.test.ts`; Literal-Objekte von `MangelAnsicht` in Tests/Demo um die drei neuen Felder ergänzen.

Abnahme: `npm run typecheck` im ganzen Projekt grün; bestehende Tests grün; Rechte-Test: `mangel.foto_entfernen` nur ADM; `can(r, 'mangel.lesen')` unverändert (Foto-Sicht hängt daran).

#### BE-61 Domäne Offline und NFC

Dateien: `src/domain/offline.ts`, `src/domain/nfc.ts`, `tests/offline.test.ts`, `tests/nfc.test.ts`. Rein, kein `Date.now()`, kein `window`; Datumslogik über die bestehenden Hilfen in `src/domain/datum.ts` (Europe/Berlin).

- `offlineSchluessel(sitzung)` = `v1:{benutzer.id}:{organisation.id}:{rolle}`.
- `offlineEintrag(kern, bezug)` aus `GeraetStatusKern`: `aussagen = kompaktAussagen(kern)`, `nachweise` je Prüfart `{ pruefart, pruefdatum, ergebnis }` **ohne** `prueferName`; keine IDs, kein Bereich.
- `offlineMeineGeraete(sitzung, geraete, jetzt)` und `offlineQr(sitzung, seite, jetzt)` (→ `null`, wenn `!seite.angemeldet || seite.andereOrganisation`).
- `offlineAnzeige(eintrag, stand, jetzt)` nach F-92 (Regeln 1–5), Texte über `kompaktTexte` + `OFFLINE_TEXTE`; `offlineAbgelaufen(stand, jetzt)`; `offlineStandText(stand)` → „Stand von 02.12.2026, 08:00 Uhr“.
- `nfcPruefen(gelesen, aktuelleUrl)`; `ndefNachrichtBytes(url)` (URI-Präfixcodes `https://`=0x04, `http://`=0x03; Kurzdatensatz-Kopf 4 Byte + Präfix 1 Byte + Rest; TLV 2 Byte + Terminator 1 Byte); `nfcCsv(etiketten)` nach F-87; `nfcCsvDateiname(heute)`.

Abnahme (je Fall ein Test):
- Schnappschuss aus allen Demo-MA-Geräten: `JSON.stringify` enthält keinen Prüfernamen aus den Demo-Nachweisen, keinen Halter-/Melder-Namen, keine Mängelbeschreibung, keine Geräte-ID (UUID-Regex), keinen Bereichsnamen, kein „Stufe“/„Quelle“.
- `offlineAnzeige` mit `stand` 2026-12-02T07:00Z: `jetzt` +2 h, verwendbar → `verwendbar`, Text enthält „laut Stand 08:00 Uhr“; +12 h exakt → noch frisch; +12 h + 1 min → `unklar`/`veraltet`, kein Text „Verwendbar“; `nicht_verwenden` + 3 Tage → bleibt „Nicht verwenden – …“; `naechsteFaelligkeit` 2026-12-02, `jetzt` 2026-12-03T06:00Z (Berlin 07:00) → „Nicht verwenden – Prüfung überfällig“, „Prüfung überfällig seit 03.12.2026“; 7 Tage exakt → angezeigt, 7 Tage + 1 min → `null`.
- `offlineQr`: anonym → `null`; andere Organisation → `null`; sonst `token` gesetzt.
- `nfcPruefen`: gleiche URL → `passt`; gleiche Origin `/g/{anderer22}` → `alte_adresse`; `https://example.org` → `fremd`; `null`/leer → `leer`; abschließender Schrägstrich oder Großschreibung der Domain → `passt` (URL-Normalisierung).
- `ndefNachrichtBytes('https://app.readyloop.de/g/' + 22 Zeichen)` < 60 und ≤ 144; 200 Zeichen → > 144.
- `nfcCsv`: BOM, Kopf, `;`, Anführungszeichen-Escaping (`"` → `""`), Formel-Präfix `'`, Zeilenende `\r\n`.

#### BE-62 Bildprüfung und Metadaten

Dateien: `src/server/bild.ts`, `tests/bild.test.ts`, `tests/fixtures/bilder.ts` (Bytes im Code erzeugt: minimales JPEG mit APP1-EXIF inkl. GPS-IFD, APP13 und COM; PNG mit `tEXt`/`eXIf`; WebP `VP8X` mit `EXIF`/`XMP `; HEIC-`ftyp`-Kopf; abgeschnittene Dateien). Nur `node:crypto`, keine neue Abhängigkeit, kein Logging von Inhalten.

- `erkenneBildTyp(bytes)`: `jpeg` (`FF D8 FF`), `png` (8-Byte-Signatur), `webp` (`RIFF….WEBP`), `heic` (`ftyp` mit `heic`/`heix`/`hevc`/`heif`/`mif1`/`msf1`), sonst `null`.
- `bildAbmessungen(bytes, typ)`: JPEG aus SOF0–SOF15 (außer DHT/JPG/DAC), PNG aus `IHDR`, WebP aus `VP8 `/`VP8L`/`VP8X`.
- `entferneMetadaten(bytes, typ)`: nach F-94; JPEG-Segmente bis SOS durchlaufen, danach Rest unverändert; PNG-Chunks mit CRC unverändert übernehmen; WebP RIFF-Größe neu berechnen, `VP8X`-Flags für EXIF/XMP löschen. Ungültige Struktur → Fehler.
- `pruefeMangelFoto(datei)`: Reihenfolge leer → Größe → Typ (HEIC eigene Meldung) → Abmessungen → Metadaten → SHA-256; Ergebnis `BildPruefung` (§20.5).

Abnahme: EXIF-JPEG → Ergebnis enthält kein `Exif\0\0`, kein `http://ns.adobe.com/xap`, kein APP13, kein COM; Bilddaten nach SOS byte-gleich; APP0 und APP2 (ICC) bleiben. PNG ohne `tEXt`/`eXIf`, `IHDR`/`IDAT`/`IEND` byte-gleich. WebP ohne `EXIF`/`XMP `, RIFF-Größe stimmt. HEIC → `code: 'heic'`; PDF → `code: 'format'`; abgeschnittenes JPEG → `code: 'beschaedigt'`; 10 001 px → `code: 'abmessung'`; 4 MB + 1 → `code: 'groesse'`. Idempotent: zweimal bereinigen = einmal. 3 MB-JPEG < 50 ms.

#### BE-63 Foto-Dienste, Demo, Datenzugriff, Route

Dateien: `src/server/dienste-mangel-fotos.ts` (neu, §20.9), `src/server/dienste-mitarbeiter.ts` (`mangelMelden` + Fotos), `src/server/dienste-maengel.ts` (`mangelErfassen` + Fotos; Mangelansicht mit `fotos`, `darfFotoNachreichen`, `darfFotoEntfernen`), `src/server/repo/demo/repository.ts` (Foto-Speicher im Prozess), `src/server/repo/demo/daten.ts` (ein Demo-Foto an einem offenen Lager-Mangel, F-97), `src/server/data.ts` (`holeMangel`, `holeMangelFoto`), `src/server/actions.ts` (`mangelMelden`, `mangelErfassen` lesen `formData.getAll('fotos')`; `mangelFotoNachreichen`, `mangelFotoEntfernen`), `src/app/api/maengel/fotos/[id]/route.ts` (neu, Muster `/api/dokumente/[id]`), `tests/dienste-mangel-fotos.test.ts`, `tests/routen-mangel-fotos.test.ts`, bestehende Tests zu `mangelMelden`/`mangelErfassen` ergänzt.

- `pruefeFotos(dateien)` vor jedem Schreiben: Anzahl ≤ 3 (bzw. Rest bis 3 beim Nachreichen), Summe ≤ `MANGEL_FOTO_MAX_ANFRAGE_BYTES`, je Datei `pruefeMangelFoto`; erster Fehler → Feldfehler `fotos`, nichts gespeichert. Bei `VERCEL=1` und Summe > Grenze dieselbe Meldung.
- Melden/Erfassen: bestehende Prüfungen → `pruefeFotos` → Mangel speichern (wie bisher, inkl. Sofortmeldung) → je Foto `repo.speichereMangelFoto` mit Ereignis `mangel_foto_hinzugefuegt`; Speicherfehler → Ergebnis `{ ok: true, id, fotoFehler: true }`, Action-Meldung `MANGEL_FOTO_TEXTE.nichtGespeichert`.
- Nachreichen: `mangel.bearbeiten`, Geltungsbereich, Mangel nicht `behoben`. Entfernen: `mangel.foto_entfernen`, Foto der Organisation, nicht bereits entfernt, Grund 10–500; Demo löscht den Inhalt und setzt `entfernt_*`.
- `holeMangelFoto(sitzung, repo, id)`: `mangel.lesen` + Sichtbarkeit des Mangels wie `holeMangel`; entfernt → `null`; Signatur/SHA-256 passen nicht → `null`.
- Route: `runtime = 'nodejs'`, `dynamic = 'force-dynamic'`; 200 mit Kopfzeilen nach F-95, sonst 404 ohne Details.

Abnahme: US-77 und US-78 als Dienst-, Action- und Routentests (Demo, `heute` injiziert): MA meldet mit 1 Foto → 2 Ereignisse; 4 Fotos/PDF/HEIC/zu groß → kein Mangel; Speicherfehler-Attrappe → Mangel da, Meldung; VER Produktion/MA/PRF ohne Zuweisung → Route 404; ADM entfernt → Route 404, `entferntGrund` sichtbar; Nachreichen bei `behoben` → Fehler; Kopfzeilen; `npm run build` ohne Env grün.

#### BE-64 Abmelden mit Clear-Site-Data, NFC-Ereignis

Dateien: `src/app/api/sitzung/beendet/route.ts` (neu), `src/server/actions.ts` (`abmelden` → `redirect('/api/sitzung/beendet')`; `nfcBeschrieben`), `src/server/dienste-etiketten.ts` (`nfcBeschrieben`), `src/server/repo/demo/repository.ts` (`protokolliereNfcBeschrieben`), `tests/sitzung-beendet.test.ts`, `tests/dienste-nfc.test.ts`.

- Route `GET /api/sitzung/beendet`: ohne Sitzungsprüfung (Abmelden ist schon passiert), Antwort 303 `Location: /login`, `Clear-Site-Data: "cache", "storage"`, `Cache-Control: no-store`. Löscht keine Cookies (das macht `abmelden`), liest keine Parameter (kein offener Redirect).
- `nfcBeschrieben`: `etikett.verwalten` + Geltungsbereich, nicht ausgemustert (`ausgemustertSperre`), Ereignis `nfc_beschrieben` `{ schreibgeschuetzt }`. Erfolg-Meldung „NFC-Aufkleber beschrieben.“ bzw. „NFC-Aufkleber beschrieben und schreibgeschützt.“

Abnahme: Routentest (Status, Kopfzeilen, kein Body mit Daten); `abmelden` leitet auf die Route; Demo: `nfcBeschrieben` VER Lager → Ereignis, VER Produktion/SIF/MA → Fehler, ausgemustertes L-008 → `AUSGEMUSTERT_FEHLER`.

#### BE-65 Migration I5

Dateien: `supabase/migrations/20261208000000_inkrement5.sql`, `supabase/tests/rls_mangel_foto.test.sql`, `tests/sql/rls-szenario-i5.sql`, `tests/migration-inkrement5.test.ts` (neu).

- Tabelle `public.mangel_foto` nach requirements §5 (Checks: `mime in (…)`, `groesse between 1 and 4194304`, `sha256 ~ '^[0-9a-f]{64}$'`, `breite`/`hoehe between 32 and 10000`, `entfernt_grund` 10–500 ⇔ `entfernt_am is not null`), RLS an.
- `app.sieht_mangel(p_mangel)` (spiegelt `mangel_select`), `app.darf_mangel_foto_anhaengen(p_mangel)` (F-94/§5: `mangel.bearbeiten`-Rollen mit Sicht und nicht behoben **oder** `erfasst_von = auth.uid()` und `erfasst_am ≥ now() - interval '15 minutes'`), beide `security definer`, `search_path` gesetzt, `revoke … from public, anon`.
- RPC `mangel_foto_anlegen(p_foto jsonb) returns uuid` (prüft Recht, ≤ 3 nicht entfernte, Pfadschema `{org}/{geraet}/{mangel}/{id}.(jpg|png|webp)` passend zu Mime und Zeile, Existenz in `storage.objects` Bucket `mangel_fotos`); RPC `mangel_foto_entfernen(p_foto uuid, p_grund text)` (nur `app.hat_rolle(org, '{admin}')`); RPC `nfc_beschrieben_protokollieren(p_geraet uuid, p_schreibgeschuetzt boolean)` (ADM oder VER des Bereichs, nicht ausgemustert). Alle `security definer`, `grant … to authenticated`, `revoke … from public, anon`.
- Trigger: BEFORE INSERT stempelt `hochgeladen_*`, setzt `geraet_id` aus dem Mangel; BEFORE UPDATE erlaubt nur den Übergang `entfernt_* null → gesetzt` über den RPC-Kontext (`readyloop.kontext`), sonst `P0001`, auch für `service_role`; BEFORE DELETE verbietet immer. AFTER INSERT/UPDATE schreiben `mangel_foto_hinzugefuegt`/`mangel_foto_entfernt`.
- Storage: Bucket `mangel_fotos` (`public = false`, `file_size_limit` 4194304, `allowed_mime_types` die drei); Policies INSERT/SELECT nach requirements „RLS I5“; keine UPDATE-Policy; keine DELETE-Policy für `authenticated`.
- `ereignis.typ`-Check: alle bisherigen + 3 neue.

Abnahme: statisch – RLS an, keine INSERT/UPDATE/DELETE-Policy auf `mangel_foto` für `authenticated`, Bucket privat, neue Funktionen ohne `anon`, Check enthält alle Typen. pgTAP: MA meldet Mangel und legt binnen 15 min ein Foto an → ok + Ereignis; MA nach 16 min oder an fremdem Mangel → 42501; MA SELECT → 0 Zeilen; VER Lager liest Lager-Foto, VER Produktion 0 Zeilen; PRF mit/ohne Zuweisung; viertes Foto → Fehler; behobener Mangel, VER nachreichen → 42501; SIF `mangel_foto_entfernen` → 42501, ADM ok; zweites Entfernen → Fehler; direktes UPDATE/DELETE auch als `service_role` → Fehler; `nfc_beschrieben_protokollieren` VER fremder Bereich bzw. ausgemustert → Fehler.

#### BE-66 Supabase-Repository I5

Dateien: `src/server/repo/supabase/repository.ts`, `src/server/repo/supabase/mapping.ts`, `tests/supabase-mapping.test.ts` (erweitert).

- `speichereMangelFoto`: Upload in `mangel_fotos` unter neuem Pfad (`upsert: false`, `contentType`), danach RPC `mangel_foto_anlegen`; scheitert der RPC, bleibt eine verwaiste Datei ohne Zeile (unsichtbar, da SELECT die Zeile verlangt) – in G-5c dokumentiert, kein DELETE durch `authenticated`.
- `listeMangelFotos`, `holeMangelFotoInhalt` (Zeile per RLS, Download aus Storage; entfernt → `null`).
- `entferneMangelFoto`: RPC `mangel_foto_entfernen`, danach Datei mit dem Service-Client (`src/server/supabase/admin.ts`) entfernen; Fehler beim Entfernen der Datei wird protokolliert (ohne Inhalt) und erneut versucht; die Route liefert entfernte Fotos ohnehin nicht.
- `protokolliereNfcBeschrieben` → RPC. Mapping `MangelFoto`.

Abnahme: Mapping-Tests; Fake-Supabase: RPC-Fehler `42501` → Rechtefehler, `P0001` (ausgemustert) → `AUSGEMUSTERT_FEHLER`; Reihenfolge Upload → RPC. Echter Lauf mit G-5c.

#### FE-40 PWA-Grundlage und Offline-Seite (nach D-I5a)

Dateien: `src/app/manifest.ts`, `src/app/apple-icon.tsx`, `src/app/pwa-icon/[variante]/route.tsx`, `src/app/layout.tsx`, `public/sw.js`, `src/app/offline/page.tsx`, `src/components/OfflineAnsicht.tsx`, `src/components/offline-speicher.ts`, `src/components/offline-speicher.test.ts`, `src/components/sw.test.ts`.

- `manifest.ts` nach F-89; Icons über `ImageResponse` aus `next/og` (keine Binärdateien, keine Abhängigkeit): `/pwa-icon/192`, `/pwa-icon/512`, `/pwa-icon/512-maskable` (`Cache-Control: public, max-age=86400`); `apple-icon.tsx` 180 px. `layout.tsx`: `appleWebApp: { capable: true, title: 'Readyloop', statusBarStyle: 'default' }`, `formatDetection: { telephone: false }`.
- `public/sw.js` (reines JavaScript, `SW_VERSION`-Konstante): `install` → Shell vorab laden (`/offline` holen, `/_next/static/…`-URLs aus dem HTML ziehen, alles in `readyloop-shell-{SW_VERSION}`), `skipWaiting`; `activate` → fremde `readyloop-shell-*` löschen, `clients.claim()`; `fetch` → nur F-90 (a)/(b), sonst `return` ohne `respondWith`; `message` `shell-aktualisieren` (≤ 1×/h), `alles-loeschen` (alle `readyloop-*`-Caches). Netz-Timeout `OFFLINE_NETZ_TIMEOUT_MS`.
- `offline-speicher.ts` (Client-Helfer, Cache API mit synthetischen JSON-`Response`s unter `OFFLINE_DATEN_URL`): `schreibeSchnappschuss`, `leseMeineGeraete`, `leseQr(token)`, `leseSchluessel`, `loescheAlles`, Verdrängung auf 20 QR-Einträge, Verwerfen abgelaufener Einträge.
- `/offline` (statisch, `dynamic = 'force-static'`, `robots` noindex, ohne Sitzung und ohne Serverdaten): `OfflineAnsicht` liest `location.pathname` (`/meine-geraete` bzw. `/g/{token}`), lädt den Schnappschuss, rendert mit `offlineAnzeige` und `offlineStandText` nach F-92 und D-I5a. Keine Formulare.

Abnahme: Manifest-/Icon-Routen 200 mit `image/png`; `sw.test.ts` lädt `public/sw.js` in einer Attrappe von `self`/`caches`/`fetch` und prüft US-75 (kein `respondWith` für Büro-Pfade, `/api/**`, POST, RSC-Anfragen mit Kopf `RSC: 1`) und F-90 (a) (Netzfehler → `/offline` aus dem Cache; Antwort der Seite wird nicht gespeichert); `offline-speicher.test.ts`: Verdrängung, Ablauf, `loescheAlles`; US-73/US-74 Anzeige im Demo-Produktionsbuild (Chrome DevTools offline); 320/1280 px.

#### FE-41 Offline-Anbindung, Abmelden, Formulare (nach FE-40)

Dateien: `src/components/OfflineAbgleich.tsx` (neu), `src/components/OfflineSchnappschuss.tsx` (neu), `src/components/AppInstallHinweis.tsx` (neu), `src/components/AppHeader.tsx`, `src/components/OeffentlicheKopfleiste.tsx`, `src/components/AbmeldenForm.tsx`, `src/components/formular.tsx`, `src/app/login/page.tsx`, `src/app/meine-geraete/page.tsx`, `src/app/g/[token]/page.tsx`.

- `OfflineAbgleich` (Client, Prop `schluessel: string | null`): in `AppHeader` mit `offlineSchluessel(sitzung)`, in `OeffentlicheKopfleiste` und auf `/login` mit `null`. Bei `null` oder abweichendem gespeicherten Schlüssel → `loescheAlles()` und Nachricht `alles-loeschen` an den SW; bei Schlüssel und `process.env.NODE_ENV === 'production'` → `navigator.serviceWorker.register('/sw.js', { scope: '/' })`, danach `shell-aktualisieren`.
- `OfflineSchnappschuss` (Client, Prop `schnappschuss: OfflineSchnappschuss | null`): schreibt nach dem Mounten; auf `/meine-geraete` mit `offlineMeineGeraete(sitzung, geraete, new Date())`, auf `/g/[token]` mit `offlineQr(sitzung, seite, new Date())` (nur mit Sitzung). Berechnung serverseitig in der Seite, keine neue Datenabfrage.
- `AbmeldenForm`: vor dem Absenden `loescheAlles()` (höchstens 1 s, dann trotzdem absenden).
- `formular.tsx` (`useFormularAction`, `useGeprueftesFormular`): bei `navigator.onLine === false` Absenden verhindern und `KEINE_VERBINDUNG` als Formularfehler zeigen; Netzfehler der Action (abgewiesenes Promise) → dieselbe Meldung statt Fehlerseite (F-93). `MangelMeldenForm` zeigt dabei den Gefahrensatz (Text kommt aus `OFFLINE_TEXTE`).
- `AppInstallHinweis` auf „Meine Geräte“ (eingeklappt, F-89).

Abnahme: US-73–US-76 im Demo-Produktionsbuild: Schnappschuss nach Laden vorhanden; Demo-Rolle wechseln → gelöscht; Abmelden → gelöscht und `Clear-Site-Data` in der Antwort; anonyme QR-Seite → kein SW registriert; „Mangel melden“ offline → Meldung, kein Mangel. `npm run dev` registriert keinen SW.

#### FE-42 Foto beim Melden und Erfassen (nach D-I5b)

Dateien: `src/components/FotoAuswahl.tsx` (neu, Client), `src/components/bild-verkleinern.ts` (neu), `src/components/bild-verkleinern.test.ts` (neu, reine Teile: Zielgröße, Qualitätsstufen, Grenzen), `src/components/MangelMeldenForm.tsx`, `src/components/MangelForm.tsx`.

- `FotoAuswahl` (Props `name='fotos'`, `max`, `state`): `<input type="file" name="fotos" accept="image/jpeg,image/png,image/webp" multiple>`, Hinweis `MANGEL_FOTO_HINWEIS`; mit JavaScript: je Datei `verkleinereFoto(file)` (`createImageBitmap(file, { imageOrientation: 'from-image' })`, Canvas/`OffscreenCanvas`, lange Kante `MANGEL_FOTO_MAX_KANTE`, `toBlob('image/jpeg', 0.8)`, über 1,5 MB erneut 0,7), Ergebnis als `File` `foto-{n}.jpg` per `DataTransfer` zurück ins Feld; Miniaturen (`URL.createObjectURL`, beim Entfernen/Unmount `revokeObjectURL`), „Entfernen“, Zähler „{n} von 3“; Dekodierfehler → HEIC-/Formatmeldung je Datei; Summe > 4 MB → Meldung vor dem Absenden. Ohne JavaScript bleibt das native Feld.
- In `MangelMeldenForm` unter der Beschreibung; in `MangelForm` (Büro) ebenso. Erfolgsmeldung zeigt `state.meldung` (inkl. `nichtGespeichert`-Fall).

Abnahme: US-77 im Demo-Modus (Chrome Android-Emulation und Desktop; ohne JavaScript ein JPEG); gespeichertes Foto ≤ 1600 px; Feldfehler vom Server erscheinen am Feld `fotos`; Touch-Ziele ≥ 48 px; 320/1280 px.

#### FE-43 Fotos in der Mangelakte (nach FE-42 und D-I5b)

Dateien: `src/app/maengel/[id]/page.tsx`, `src/components/MangelFotos.tsx` (neu), `src/components/MangelFotoNachreichenForm.tsx` (neu, nutzt `FotoAuswahl`), `src/components/MangelFotoEntfernenForm.tsx` (neu), `src/components/VerlaufListe.tsx` (Texte: „Foto zum Mangel hinzugefügt“, „Foto zum Mangel entfernt: {Grund}“, „NFC-Aufkleber beschrieben“ + „(schreibgeschützt)“).

- Galerie aus `mangel.fotos` (Miniatur per `<img src={url}>`, Link auf `url`, Platzhalter für entfernte); Disclosure „Foto nachreichen“ bei `mangel.darfFotoNachreichen`; je Foto „Entfernen“ bei `mangel.darfFotoEntfernen` (Begründung, Pflicht-Checkbox „Die Datei wird endgültig gelöscht.“).

Abnahme: US-78 im Demo-Modus (VER Lager, ADM, PRF); ohne JavaScript bedienbar (Nachreichen mit nativem Feld); 360/1280 px.

#### FE-44 NFC (nach D-I5c)

Dateien: `src/components/NfcAufkleber.tsx` (neu, Client), `src/components/nfc-web.ts` (neu: `webNfcVerfuegbar()`, `schreibeNfc(url, schreibschutz, signal)`, `leseNfc(signal)` über `NDEFReader`; Typen lokal deklariert, da nicht in `lib.dom`), `src/components/nfc-web.test.ts` (neu, Attrappe `NDEFReader`), `src/components/NfcListe.tsx` (neu, Client: CSV per `Blob` + `nfcCsv`), `src/components/NutzungAbschnitt.tsx`, `src/components/EtikettErneuernForm.tsx` (Satz aus F-86), `src/app/etiketten/page.tsx` (Abschnitt „NFC-Aufkleber“ mit `print:hidden`, `NFC_BESTELLHINWEIS`, `NfcListe`, Längenhinweis über `ndefNachrichtBytes`).

- `NfcAufkleber` (Props `geraetId`, `url`, `demo`): rendert nur bei `webNfcVerfuegbar()` die Aktionen „beschreiben“ (Checkbox Schreibschutz, Default an) und „prüfen“ nach F-88; sonst den Hinweissatz. Nach erfolgreichem Kontroll-Lesen ruft er `nfcBeschrieben` (FormData `geraetId`, `schreibgeschuetzt`). Eingebunden in `NutzungAbschnitt` neben dem Etikett, nur wenn `nutzung.etikett` gesetzt und das Gerät nicht ausgemustert ist.

Abnahme: US-69–US-71 (Demo: CSV und Hinweise; Web-NFC-Teil über `nfc-web.test.ts` mit Attrappe; echtes Gerät in G-5c); Etiketten-Druckvorschau ohne NFC-Abschnitt; Desktop-Chrome zeigt den Hinweissatz statt der Aktionen.

#### QA-9

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (a) ohne Env, (b) mit Dummy-Supabase-Env. Demo-Durchlauf im Produktionsbuild (`READYLOOP_DEMO=1 npm run build && READYLOOP_DEMO=1 npm start`): Manifest/Icons, Installierbarkeit in Chrome (US-72); MA „Meine Geräte“ online, dann offline (DevTools) inkl. veraltet per manipuliertem `stand` (US-73); QR-Seite als VER online/offline, anonym ohne SW (US-74); Abmelden und Rollenwechsel löschen (US-75); Mangel melden offline (US-76); Foto melden mit/ohne JavaScript, Fotos als VER/ADM/PRF/MA prüfen, entfernen (US-77, US-78); `/etiketten` CSV, Erneuern-Hinweis (US-69, US-70); Web-NFC-Tests grün (US-71). Ergebnis-Datei eines Demo-Fotos mit `exiftool` o. ä. prüfen, falls vorhanden. Supabase-Durchlauf und pgTAP nur mit lokaler Supabase, sonst als offen melden (G-5c); Gerätetests Android/iPhone als offen melden (G-5c).

## 20. TypeScript-Vertrag Inkrement 5

Verbindlich für BE und FE. „GEÄNDERT“ ersetzt die bisherige Definition vollständig; nicht Aufgeführtes gilt unverändert (inkl. §17). Alles entsteht in BE-60.

### 20.1 `src/domain/types.ts`

```ts
// GEÄNDERT: AKTIONEN + 'mangel.foto_entfernen'
// GEÄNDERT: EREIGNIS_TYPEN + 'mangel_foto_hinzugefuegt', 'mangel_foto_entfernt', 'nfc_beschrieben'
//   EREIGNIS_LABEL: 'Foto zum Mangel hinzugefügt', 'Foto zum Mangel entfernt', 'NFC-Aufkleber beschrieben'

// ===================== Teil A: Foto zum Mangel (F-94, F-95) =====================
export const MANGEL_FOTO_MAX_JE_MANGEL = 3;
export const MANGEL_FOTO_MAX_BYTES = 4 * 1024 * 1024;
export const MANGEL_FOTO_MAX_ANFRAGE_BYTES = 4 * 1024 * 1024;
export const MANGEL_FOTO_MAX_KANTE = 1600; // Browser-Verkleinerung
export const MANGEL_FOTO_JPEG_QUALITAET = [0.8, 0.7] as const; // zweite Stufe über MANGEL_FOTO_ZIEL_BYTES
export const MANGEL_FOTO_ZIEL_BYTES = 1.5 * 1024 * 1024;
export const MANGEL_FOTO_MIN_PX = 32;
export const MANGEL_FOTO_MAX_PX = 10_000;
export const MANGEL_FOTO_MAX_MEGAPIXEL = 40;
export const MANGEL_FOTO_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type MangelFotoMime = (typeof MANGEL_FOTO_MIME)[number];
export const MANGEL_FOTO_HINWEIS = 'Nur den Schaden fotografieren – keine Personen, Gesichter, Namensschilder oder Kennzeichen.';
export const MANGEL_FOTO_TEXTE = {
  format: 'Nur Fotos im Format JPEG, PNG oder WebP.',
  heic: 'Dieses Fotoformat kann der Browser nicht öffnen. Bitte als JPEG aufnehmen (iPhone: Einstellungen › Kamera › Formate › Maximale Kompatibilität).',
  beschaedigt: 'Das Foto ist beschädigt.',
  abmessung: 'Das Foto ist zu klein oder zu groß (32 bis 10 000 Pixel je Seite).',
  zuGross: 'Ein Foto ist größer als 4 MB. Bitte ein kleineres Foto wählen oder JavaScript aktivieren.',
  anfrageZuGross: 'Die Fotos sind zusammen größer als 4 MB. Bitte weniger oder kleinere Fotos wählen.',
  zuViele: 'Höchstens 3 Fotos.',
  nichtGespeichert: 'Mangel gemeldet. Das Foto konnte nicht gespeichert werden.',
  entfernenGrund: 'Bitte einen Grund mit 10 bis 500 Zeichen angeben.',
} as const;

export interface MangelFoto {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  mangelId: Id;
  mime: MangelFotoMime;
  groesse: number; // Bytes nach Bereinigung
  sha256: string;
  breite: number;
  hoehe: number;
  hochgeladenVon: Id;
  hochgeladenVonName: string;
  hochgeladenAm: IsoDateTime;
  entferntAm: IsoDateTime | null;
  entferntVonName: string | null;
  entferntGrund: string | null;
}

export interface MangelFotoAnsicht {
  id: Id;
  nr: number; // 1..n nach hochgeladenAm
  url: string | null; // '/api/maengel/fotos/{id}', null wenn entfernt
  breite: number;
  hoehe: number;
  hochgeladenAm: IsoDateTime;
  hochgeladenVonName: string;
  entfernt: { am: IsoDateTime; vonName: string; grund: string } | null;
}

// GEÄNDERT: MangelAnsicht + 
//   fotos: MangelFotoAnsicht[];          // nur mit mangel.lesen; sonst gibt es keine MangelAnsicht
//   darfFotoNachreichen: boolean;       // mangel.bearbeiten + Geltungsbereich, status ≠ 'behoben', < 3 nicht entfernte
//   darfFotoEntfernen: boolean;         // mangel.foto_entfernen

// ===================== Teil B: PWA und Offline (F-89–F-93) =====================
export const OFFLINE_ABLAUF_TAGE = 7;
export const OFFLINE_FRISCH_STUNDEN = 12;
export const OFFLINE_MAX_QR_SEITEN = 20;
export const OFFLINE_NETZ_TIMEOUT_MS = 6_000;
export const OFFLINE_CACHE_DATEN = 'readyloop-daten-v1';
export const OFFLINE_CACHE_SHELL_PRAEFIX = 'readyloop-shell-';
export const OFFLINE_SEITE = '/offline';
/** Schlüssel-URLs der synthetischen Cache-Einträge: `${OFFLINE_DATEN_URL}meine-geraete`, `${OFFLINE_DATEN_URL}g/{token}`, `${OFFLINE_DATEN_URL}schluessel`. Nie vom Server ausgeliefert. */
export const OFFLINE_DATEN_URL = '/__readyloop-offline/';

export interface OfflineNachweis {
  pruefart: string;
  pruefdatum: IsoDate | null; // null = unbekannt
  ergebnis: PruefErgebnis | null; // ohne Prüfername (Q-122)
}

export interface OfflineGeraet {
  bezeichnung: string;
  inventarnummer: string | null;
  kategorie: GeraeteKategorie;
  betriebsstatus: Betriebsstatus;
  aussagen: KompaktAussagen; // aus kompaktAussagen(kern), unverändert
  naechsteFaelligkeit: IsoDate | null;
  nachweise: OfflineNachweis[];
  bezug: 'zugeordnet' | 'uebernommen' | null; // nur art 'meine_geraete'
}

export interface OfflineSchnappschuss {
  version: 1;
  art: 'meine_geraete' | 'qr';
  schluessel: string; // offlineSchluessel(sitzung)
  token: string | null; // nur art 'qr'
  stand: IsoDateTime; // Serverzeit der Berechnung
  organisationName: string;
  eintraege: OfflineGeraet[]; // art 'qr': genau 1
}

export type OfflineNutzungGrund = KompaktNutzungGrund | 'veraltet';

export interface OfflineAnzeige {
  nutzung: Nutzung; // nach F-92; nie 'verwendbar', wenn veraltet
  nutzungGrund: OfflineNutzungGrund | null;
  texte: KompaktTexte; // nutzung-Text enthält bei verwendbar „laut Stand HH:MM Uhr“
  zusatz: string | null; // „Seitdem gemeldete Mängel sind nicht berücksichtigt.“ bzw. null
  standText: string; // „Stand von 02.12.2026, 08:00 Uhr“
  veraltet: boolean;
  zeitlichUeberfaellig: boolean; // Regel 3
}

export const OFFLINE_TEXTE = {
  band: 'Offline',
  keineAktionen: 'Übernehmen, Zurückgeben und Mangel melden brauchen eine Verbindung.',
  veraltet: 'Aktueller Stand unbekannt – vor Nutzung Verantwortlichen fragen',
  seitdem: 'Seitdem gemeldete Mängel sind nicht berücksichtigt.',
  ohneName: 'Prüfername und vollständiger Nachweis nur mit Verbindung.',
  keineDatenQr:
    'Für dieses Gerät liegen auf diesem Gerät keine gespeicherten Daten vor. Ohne Verbindung ist keine Aussage zur Verwendbarkeit möglich. Prüfplakette auf dem Aufkleber beachten; im Zweifel nicht verwenden und Verantwortlichen fragen.',
  keineDatenMeine: 'Keine gespeicherten Daten. Bitte mit Verbindung öffnen.',
  keineVerbindung: 'Keine Verbindung. Nichts wurde gespeichert. Bitte erneut senden, sobald Sie Netz haben.',
  gefahr: 'Bei Gefahr: Gerät nicht verwenden und den Verantwortlichen sofort ansprechen.',
} as const;

// ===================== Teil C: NFC (F-86–F-88) =====================
export const NFC_NTAG213_NUTZBYTES = 144;
export const NFC_CSV_KOPF = ['Inventarnummer', 'Bezeichnung', 'URL'] as const;
export const NFC_BESTELLHINWEIS: readonly string[] = [
  'Chip NTAG213 genügt (144 Byte); NTAG215 oder NTAG216 gehen ebenfalls.',
  'An Metallgeräten „On-Metal“-Aufkleber mit Ferritschicht verwenden.',
  'Je Aufkleber ein NDEF-Datensatz vom Typ URI mit der URL aus der Liste.',
  'Nach dem Beschreiben schreibschützen lassen.',
  'QR-Code und Kurz-URL zusätzlich aufdrucken.',
  'Beständigkeit gegen Öl, Reinigungsmittel, UV und Temperatur beim Lieferanten erfragen.',
];
export const NFC_PRUEF_ERGEBNISSE = ['passt', 'alte_adresse', 'fremd', 'leer'] as const;
export type NfcPruefErgebnis = (typeof NFC_PRUEF_ERGEBNISSE)[number];
export const NFC_PRUEF_TEXT: Record<NfcPruefErgebnis, string> = {
  passt: 'Der Aufkleber gehört zu diesem Gerät.',
  alte_adresse: 'Der Aufkleber zeigt auf eine alte oder andere Geräte-Adresse – neu beschreiben oder ersetzen.',
  fremd: 'Kein Readyloop-Aufkleber.',
  leer: 'Der Aufkleber ist leer.',
};
export const NFC_ERNEUERN_HINWEIS =
  'Ein NFC-Aufkleber an diesem Gerät zeigt danach ebenfalls auf die alte Adresse und muss neu beschrieben oder – wenn schreibgeschützt – ersetzt werden.';
export const NFC_OHNE_WEB_NFC =
  'NFC-Aufkleber beschreiben Sie mit einer NFC-App oder lassen sie beim Lieferanten beschreiben (URL-Liste unter Etiketten).';
```

### 20.2 `src/domain/schemas.ts` (Ergänzungen, Zod 4)

```ts
/** Leere Dateifelder (ohne Auswahl, Größe 0) werden vor der Prüfung entfernt. Inhalt prüft der Dienst (pruefeFotos). */
export const fotosFeld = z.preprocess(
  (v) => (Array.isArray(v) ? v : v == null ? [] : [v]).filter((f) => f instanceof File && f.size > 0),
  z.array(z.file()).max(MANGEL_FOTO_MAX_JE_MANGEL, MANGEL_FOTO_TEXTE.zuViele),
);
// GEÄNDERT: mangelMeldenSchema + fotos: fotosFeld
// GEÄNDERT: mangelErfassenSchema + fotos: fotosFeld
// Actions übergeben fotos als formData.getAll('fotos') (nicht über felder()).
export const mangelFotoNachreichenSchema = z.object({ mangelId: pflichtId, fotos: fotosFeld.refine((a) => a.length >= 1, 'Bitte mindestens ein Foto wählen.') });
export const mangelFotoEntfernenSchema = z.object({
  fotoId: pflichtId,
  grund: z.string().trim().min(10, MANGEL_FOTO_TEXTE.entfernenGrund).max(500, MANGEL_FOTO_TEXTE.entfernenGrund),
  bestaetigt: z.literal('on', { error: 'Bitte bestätigen, dass die Datei endgültig gelöscht wird.' }),
});
export const nfcBeschriebenSchema = z.object({ geraetId: pflichtId, schreibgeschuetzt: z.enum(['0', '1']).transform((v) => v === '1') });
```

### 20.3 `src/domain/rechte.ts` (Ergänzungen)

```ts
'mangel.foto_entfernen': ['admin'],
// Foto anhängen = mangel.erfassen (beim Erfassen/Melden) bzw. mangel.bearbeiten (nachreichen); Foto sehen = mangel.lesen;
// NFC beschreiben/URL-Liste = etikett.verwalten; Offline-Schnappschuss Meine Geräte = meine_geraete.lesen. Keine weiteren Aktionen.
```

### 20.4 `src/domain/offline.ts` und `src/domain/nfc.ts` (neu, rein)

```ts
// offline.ts
export function offlineSchluessel(s: Pick<Sitzung, 'benutzer' | 'organisation' | 'rolle'>): string;
export function offlineEintrag(kern: GeraetStatusKern, bezug: OfflineGeraet['bezug']): OfflineGeraet;
export function offlineMeineGeraete(s: Sitzung, geraete: MeinGeraet[], jetzt: Date): OfflineSchnappschuss;
export function offlineQr(s: Sitzung | null, seite: TokenSeite, jetzt: Date): OfflineSchnappschuss | null;
export function offlineAbgelaufen(stand: IsoDateTime, jetzt: Date): boolean; // > OFFLINE_ABLAUF_TAGE
export function offlineVeraltet(stand: IsoDateTime, jetzt: Date): boolean; // > OFFLINE_FRISCH_STUNDEN
export function offlineStandText(stand: IsoDateTime): string; // Europe/Berlin
/** null = abgelaufen (Regel 1). Regeln 2–5 aus F-92 in dieser Reihenfolge. */
export function offlineAnzeige(e: OfflineGeraet, stand: IsoDateTime, jetzt: Date): OfflineAnzeige | null;

// nfc.ts
export function ndefNachrichtBytes(url: string): number;
export function nfcPruefen(gelesen: string | null, aktuelleUrl: string): NfcPruefErgebnis;
export function nfcCsv(etiketten: Pick<Etikett, 'inventarnummer' | 'bezeichnung' | 'url'>[]): string; // mit BOM, ';', '\r\n'
export function nfcCsvDateiname(heute: IsoDate): string; // 'nfc-urls-2026-12-02.csv'
```

### 20.5 `src/server/bild.ts` (neu, intern BE)

```ts
export type BildTyp = 'jpeg' | 'png' | 'webp';
export type BildFehlerCode = 'leer' | 'groesse' | 'format' | 'heic' | 'beschaedigt' | 'abmessung';
export type BildPruefung =
  | { ok: true; typ: BildTyp; mime: MangelFotoMime; endung: 'jpg' | 'png' | 'webp'; inhalt: Uint8Array; breite: number; hoehe: number; sha256: string }
  | { ok: false; code: BildFehlerCode; fehler: string }; // fehler aus MANGEL_FOTO_TEXTE
export function erkenneBildTyp(b: Uint8Array): BildTyp | 'heic' | null;
export function bildAbmessungen(b: Uint8Array, typ: BildTyp): { breite: number; hoehe: number } | null;
export function entferneMetadaten(b: Uint8Array, typ: BildTyp): Uint8Array; // wirft bei ungültiger Struktur
export function pruefeMangelFoto(datei: HochgeladeneDatei): BildPruefung;
```

### 20.6 `src/server/repo/types.ts` (Ergänzungen)

```ts
listeMangelFotos(mangelId: Id): Promise<MangelFoto[]>; // inkl. entfernte, nach hochgeladenAm
speichereMangelFoto(foto: MangelFoto, inhalt: Uint8Array, ereignis: Ereignis): Promise<void>;
holeMangelFotoInhalt(fotoId: Id): Promise<{ foto: MangelFoto; inhalt: Uint8Array } | null>; // null auch bei entfernt
entferneMangelFoto(daten: { fotoId: Id; grund: string; jetzt: Date; ereignis: Ereignis }): Promise<void>;
protokolliereNfcBeschrieben(ereignis: Ereignis): Promise<void>;
```

### 20.7 `src/server/data.ts` (Ergänzungen)

```ts
// GEÄNDERT: holeMangel(id) → MangelAnsicht inkl. fotos, darfFotoNachreichen, darfFotoEntfernen
/** mangel.lesen + Sichtbarkeit des Mangels, nicht entfernt, Signatur/SHA-256 passend; sonst null. */
export async function holeMangelFoto(id: Id): Promise<{ mime: MangelFotoMime; dateiname: string; inhalt: Uint8Array } | null>;
```

### 20.8 `src/server/actions.ts` (Ergänzungen und Änderungen)

```ts
// GEÄNDERT: mangelMelden, mangelErfassen – zusätzlich fotos = formData.getAll('fotos'); Fotofehler → Feldfehler 'fotos', nichts gespeichert;
//   Speicherfehler eines Fotos nach gespeichertem Mangel → { status: 'ok', id, meldung: MANGEL_FOTO_TEXTE.nichtGespeichert }.
// GEÄNDERT: abmelden – wie bisher, aber redirect('/api/sitzung/beendet').
/** mangel.bearbeiten + Geltungsbereich, nicht behoben; F-94. Felder mangelId, fotos. Meldung '{n} Foto(s) hinzugefügt'. revalidatePath(`/maengel/${id}`). */
export async function mangelFotoNachreichen(prev: ActionState, formData: FormData): Promise<ActionState>;
/** mangel.foto_entfernen; F-95. Felder fotoId, grund, bestaetigt. Meldung 'Foto entfernt'. */
export async function mangelFotoEntfernen(prev: ActionState, formData: FormData): Promise<ActionState>;
/** etikett.verwalten + Geltungsbereich, nicht ausgemustert; F-88. Felder geraetId, schreibgeschuetzt ('0'|'1'). */
export async function nfcBeschrieben(prev: ActionState, formData: FormData): Promise<ActionState>;
```

### 20.9 Dienste (intern, BE)

```ts
// src/server/dienste-mangel-fotos.ts
export async function pruefeFotos(dateien: HochgeladeneDatei[], bereitsVorhanden: number): Promise<{ ok: true; fotos: Extract<BildPruefung, { ok: true }>[] } | { ok: false; fehler: string; feld: 'fotos' }>;
export async function fotosSpeichern(sitzung: Sitzung, repo: Repository, mangel: Mangel, fotos: Extract<BildPruefung, { ok: true }>[], jetzt: Date): Promise<{ gespeichert: number; fehler: boolean }>;
export async function mangelFotoNachreichen(sitzung: Sitzung, repo: Repository, e: { mangelId: Id; dateien: HochgeladeneDatei[] }, jetzt: Date): Promise<DienstErgebnis<{ mangelId: Id; anzahl: number }>>;
export async function mangelFotoEntfernen(sitzung: Sitzung, repo: Repository, e: { fotoId: Id; grund: string }, jetzt: Date): Promise<DienstErgebnis<{ mangelId: Id }>>;
export async function holeMangelFoto(sitzung: Sitzung, repo: Repository, id: Id): Promise<{ mime: MangelFotoMime; dateiname: string; inhalt: Uint8Array } | null>;
export function fotoAnsichten(fotos: MangelFoto[]): MangelFotoAnsicht[];
// src/server/dienste-etiketten.ts
export async function nfcBeschrieben(sitzung: Sitzung, repo: Repository, e: { geraetId: Id; schreibgeschuetzt: boolean }, jetzt: Date): Promise<DienstErgebnis<{ geraetId: Id }>>;
// GEÄNDERT: dienste-mitarbeiter.mangelMelden / dienste-maengel.mangelErfassen – Eingabe + dateien: HochgeladeneDatei[]; Ergebnis + fotoFehler?: boolean
```

### 20.10 Routen I5

| Route | Besitzer | Zugriff |
|---|---|---|
| `/manifest.webmanifest` (`app/manifest.ts`) | FE (FE-40) | öffentlich |
| `/pwa-icon/[variante]`, `/apple-icon` | FE (FE-40) | öffentlich, PNG |
| `/sw.js` (`public/sw.js`) | FE (FE-40) | öffentlich; registriert nur mit Sitzung im Produktionsbuild |
| `/offline` | FE (FE-40) | öffentlich, statisch, ohne Daten; `noindex` |
| `GET /api/maengel/fotos/[id]` | BE (BE-63) | `mangel.lesen` + Sichtbarkeit des Mangels; sonst 404; `nodejs`, `force-dynamic` |
| `GET /api/sitzung/beendet` | BE (BE-64) | jeder; 303 → `/login` mit `Clear-Site-Data` |

### 20.11 Umgebungsvariablen I5

Keine neuen. NFC-URLs und CSV nutzen `NEXT_PUBLIC_SITE_URL` wie F-24 (ohne Variable `http://localhost:3000`, im Demo-Modus mit Hinweis F-88).

## 21. Geräte-Vorschlag und Kamera (Entscheidung Max, 14.12.2026)
- F-90: Mitarbeiter schlagen am Handy ein Gerät vor (Bereich, Bezeichnung, optionale Kennung, 1 Typenschild-Foto mit `capture="environment"`). Rechte `geraet.vorschlagen`, `geraet.vorschlag.entscheiden` (admin, verantwortlicher). Sifa ohne Zugriff.
- Annehmen legt das Gerät in einer Transaktion an (RPC `geraet_vorschlag_annehmen`, Sperre gegen Doppelannahme), Fristen weiter nur über freigegebenen Katalog oder GBU. Ablehnen mit optionalem Grund. Nichts wird gelöscht.
- Seiten: `/geraete/vorschlagen`, `/geraete/vorschlaege`, `/geraete/vorschlaege/[id]`. Migration `20261209000000_geraet_vorschlag.sql`.
- Offen: Offline-Puffer für Vorschläge, eigene Ereignistypen, echtes Handy testen.

### 21.1 Typenschild-Foto füllt Felder (Max, 15.12.2026)
- F-91: In „Gerät vorschlagen“ und „Gerät anlegen“ liest die KI (serverseitig, optional, nur mit Admin-Einwilligung, Gate G-7) bezeichnung/hersteller/typ/seriennummer/baujahr vom Typenschild; Felder werden vorbelegt, Nutzer prüft. Ohne KI: Hinweis, Handeingabe. Nichts wird gespeichert außer dem Zähler.
- Mitarbeiter-Teilkontingent 8 von 20 Aufrufen je Tag (Migration `20261210000000_ki_typenschild.sql`).
- Offen (Max): Namensabgleich der KI-Ausgabe entfällt für Mitarbeiter; Einwilligungstext um Mitarbeiter erweitern.
