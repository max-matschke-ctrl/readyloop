# Anforderungen Readyloop – Pilot Mittelstand

Stand 01.12.2026 (I3M und I3 umgesetzt. **Neue Reihenfolge, Entscheidung Max 01.12.2026: I3K → I4a → I4b**, danach I4-Rest, I5, I6, I7. Geplant: **I3K** kompakte Mitarbeiter-Ansicht (§3d F-44–F-48, US-44–US-46, Entscheidungen Max 25.11.2026), **I4a** Excel/CSV-Import, aus I4 vorgezogen (§3e F-49–F-57, US-16 → US-47–US-50), **I4b** optionaler KI-Import, aus I6 vorgezogen (§3f F-58–F-65, US-20 → US-51–US-54, Gate G-7); offene Fragen Q-61–Q-84. Offen aus früheren Runden: FE-15a, Rest R-I3-1 (Backlog §8.0), Gates G-4/G-5/G-6) · Quellen: `docs/context/projektstand.md`, `docs/research/recherche-anforderungen.md`, `docs/research/infobedarf-mitarbeiter.md` · Backlog: `docs/backlog.md`

## 1. Rahmen

- Pilot: ein Mittelständler (20–500 Beschäftigte), ein Rechtsträger, ein Standort, mehrere Bereiche (z. B. Lager, Produktion, Verwaltung).
- Kern: Fristen je **Gerät × Prüfart**, nie je Gerät. Ein Gerät hat 1..n Prüfarten.
- Frist wirkt erst nach Freigabe durch Verantwortlichen oder Sifa. Vorschläge kommen nur aus freigegebenen Katalogeinträgen oder aus der Herstellerangabe. Sonst: „Frist über GBU festlegen“.
- Katalogeinträge im Repo haben Status `entwurf`, bis ein Sicherheitsingenieur sie freigibt (Name, Datum, Version). Die Regel-Engine ignoriert Entwürfe für Vorschläge; die UI zeigt sie nur als Orientierung, klar als Entwurf gekennzeichnet.
- Unbekannte Prüfdaten werden nicht geschätzt. Jedes Prüfdatum trägt seine Herkunft.
- MVP-Ausschlüsse aus dem Projektstand bleiben: Sperren, Prüfdienstleister-Vorschlag/Terminbuchung, mehrere Standorte (Funktion), UHF/Bluetooth, SAP, Steuerberater-Export, Push, KI für Nachweise. Der KI-Import (I4b) ist keine „KI für Nachweise“: Die KI erzeugt weder Nachweise noch Fristen, sie schlägt nur Stammdaten vor, die ein Mensch bestätigt (F-62).
- „Jede Frist zeigt Quelle und Stufe“ (CLAUDE.md) gilt ab I3K so: Ein **Fristwert** (n Monate) erscheint nie ohne Quelle und Stufe. Ein reines Fälligkeitsdatum („geprüft bis …“) ohne Fristwert ist in den Mitarbeiter-Ansichten und auf der QR-Seite zulässig (Entscheidung Max 25.11.2026, F-44). In allen Büro-Ansichten (Geräteliste, Geräteakte, Prüfer-Ansicht, Mails an ADM/SIF/VER/PRF, Export) bleiben Fristwert, Quelle und Stufe Pflicht.

## 2. Priorisierung (alle Anforderungen der Recherche)

Regel: Must = Gewicht 5, rechtlich zwingend oder Kern des Pilots. Gewichte unverändert übernommen; Abweichungen von „Gewicht → MoSCoW“ in Spalte Begründung. Inkrement (I1, I2, I3M, I3, I3K, I4a, I4b, I4–I7) siehe `docs/backlog.md`. I3M (Mitarbeiter) lief auf Wunsch von Max vor I3. Seit 01.12.2026 (Max): I3K → I4a (Import aus I4 vorgezogen) → I4b (KI-Import aus I6 vorgezogen) → I4-Rest.

| ID | Anforderung (kurz) | Gew. | MoSCoW | Inkr. | Begründung / Abweichung |
|---|---|---|---|---|---|
| R-01 | Nachweis mit Pflichtfeldern § 14 Abs. 7 | 5 | Must | I1 | |
| R-02 | Nachweise nicht löschbar, Nachfrist einstellbar | 5 | Must | I1 / I4 | I1: keine Löschfunktion, keine Delete-Policy. Nachfrist-Einstellung I4 |
| R-03 | Nachweis am Einsatzort per QR/NFC ohne Login | 5 | Must | I3M / I3K / I5 | I3M: QR-Seite ohne Login (F-24); bei schlechtem Netz trägt die gedruckte Prüfplakette auf dem Etikett den Termin (TRBS 1201 lässt Plakette zu). I3K: Hauptansicht nur drei Aussagen, Nachweis der letzten Prüfung (§ 14 Abs. 7 S. 4 BetrSichV) bleibt eingeklappt auf der Seite (F-47, Q-62). NFC und Offline I5 |
| R-04 | Frist mit Fundstelle, Stufe, Freigabe, Katalogversion | 5 | Must | I1 | |
| R-05 | Mehrere Prüfarten je Gerät | 5 | Must | I1 | |
| R-06 | Frist nach Prüfergebnis neu festlegen | 4 | Must | I2 | rechtlich zwingend (§ 14 Abs. 2 BetrSichV). I1 erlaubt Neufestlegung jederzeit über „Frist freigeben“. I2: Bezug auf Nachweis, Prüfer-Empfehlung, Richtung (F-13) |
| R-07 | Anlassbezogene Prüfungen | 4 | Must | I2 | rechtlich zwingend (§ 14 Abs. 1, 3 BetrSichV). F-10 |
| R-08 | Frist ab tatsächlichem Prüfdatum; außer Betrieb → vor Nutzung prüfen | 4 | Must | I1 / I2 | Kern der Regel-Engine (I1). „Außer Betrieb“-Logik I2 (F-11) |
| R-09 | „Überfällig, nicht verwenden“ deutlich anzeigen | 4 | Must | I1 / I2 / I3M / I3K | Kern des Pilots. I1 Büro-Ampel, I2 Status „vor Nutzung prüfen“, I3M Nutzbarkeit für Mitarbeiter und QR-Seite (F-21), I3K drei Aussagen „Mängel? Verwendbar? Geprüft?“ (F-45) |
| R-10 | Prüferqualifikation + Warnung bei Typ-Konflikt | 4 | Should | I2 | Pflicht ist die Befähigung, nicht ihre Hinterlegung in Software. I2: Typen je Prüfer-Mitgliedschaft, nur Warnung (F-15); Gültigkeit/Nachweisdokument später |
| R-11 | Verweis auf GBU je Frist | 3 | Should | I1 (Teil) / I2 | I1: GBU-Frist verlangt Fundstelle. I2: Titel + https-Link je Prüfart, kein Upload (F-18, Q-21) |
| R-12 | Mängel als eigene Objekte | 5 | Must | I2 | F-14 |
| R-13 | Überwachungsbedürftige Anlagen als eigene Klasse | 3 | Should | I7 | |
| R-14 | Kontrollen (arbeitstäglich/wöchentlich) | 3 | Could | I7 | |
| R-15 | Elektro-Messwerte, Fehlerquote | 3 | Could | I7 | |
| R-16 | Fälligkeitsübersicht, Vorlauf 90/60/30 | 5 | Must | I1 / I3 | I1: Übersicht mit festem Vorlauf 30 Tage. I3: Mail-Staffel 90/60/30 je Bereich einstellbar (F-31); Status-Schwelle „bald fällig“ bleibt 30 Tage (F-30, Q-4) |
| R-17 | Eskalationskette per E-Mail | 5 | Must | I3 | F-32: VER (+0) → SIF (+7) → ADM/Geschäftsführung (+14), je Bereich einstellbar; Sammelmail, idempotent, Versandprotokoll (F-33, F-41) |
| R-18 | Geräteakte | 5 | Must | I1 / I2 / I4 | I1 Stammdaten, Herstellerfrist, Historie. I2 Mängel, Anlässe, Betriebsstatus. Betriebsanleitung-Upload von I2 nach I4 verschoben (nicht im I2-Umfang; Upload-Strecke entsteht dort mit dem Import) |
| R-19 | „Prüfdatum unbekannt“, Datum mit Herkunft | 4 | Must | I1 | Projektstand: nicht verhandelbar |
| R-20 | QR/NFC-Etiketten, Prüfplakette drucken | 4 | Must | I3M / I5 | MVP-Entscheidung (NFC + QR für wechselnde Geräte). I3M: QR-Etikett mit Prüfplakette als Druckseite (F-25). NFC I5 |
| R-21 | Offline-Erfassung | 4 | Should | I5 | Nicht in I3M (Vorgabe Max) |
| R-22 | Organisationsstruktur, Geräte verschiebbar | 5 | Must | I1 / I2 | Abweichung: Ebene Gebäude/Kostenstelle entfällt im Pilot (ein Standort; Bereich reicht). Standort-Tabelle ab I1. Verschieben mit Historie I2 |
| R-23 | Bereichsbezogene Rollen und Rechte | 5 | Must | I1 | |
| R-24 | Unveränderlicher Audit-Trail | 5 | Must | I1 / I2 | I1: Ereignisse geraet_angelegt, frist_freigegeben, nachweis_erfasst; I2: alle Typen aus F-19 |
| R-25 | Export BG/Behörde | 5 | Must | I4 | |
| R-26 | ISO-Audit-Berichte | 4 | Should | I7 | |
| R-27 | Excel/CSV-Import | 5 | Must | I4a | Aus I4 vorgezogen (Max 01.12.2026): Pilotkunden starten mit ihrer Excel-Liste; ohne Import ist die Ersterfassung der Engpass. F-49–F-57 |
| R-28 | Externe Prüfdienstleister: Konto über mehrere Betriebe, Aufträge, Sammelupload | 5 | Must | I1 / I2 / I6 | I1: Prüfer-Ansicht, Mitgliedschaft je Betrieb im Datenmodell. I2: Einladen, Zuweisen, Betriebswechsel (F-8, F-15, F-17). Aufträge/Sammelupload I6 |
| R-29 | Import aus Prüfgeräte-Software | 4 | Should | I6 | |
| R-30 | Mehrere Standorte | 4 | Won't (Pilot) | – | MVP-Ausschluss. Datenmodell enthält Standort ab I1 |
| R-31 | BG-Zuständigkeit je Rechtsträger | 3 | Must (Teil) | I1 | Abweichung nach oben: Projektstand verlangt BG je Betrieb (UVV gelten je BG). Mehrere Rechtsträger: Won't |
| R-32 | SSO | 3 | Won't (Pilot) | – | Projektstand: „später SSO“ |
| R-33 | REST-API, CSV-Export | 3 | Could | I7 | |
| R-34 | SAP/ERP-Schnittstelle | 2 | Won't | – | MVP-Ausschluss |
| R-35 | Bedienerqualifikation | 2 | Won't | – | |
| R-36 | Unterweisung, Vorsorge | 1 | Won't | – | Gesundheitsdaten, anderes Produktfeld |
| R-37 | Prüfkosten | 2 | Won't | – | |
| R-38 | Mitarbeiter-App (PWA) | 4 | Must | I3M / I5 | MVP-Entscheidung: drei Zugänge. Abweichung in der Form (Vorgabe Max 20.11.): I3M liefert eine responsive Web-App, gleichwertig am Handy und am Büro-PC (P-09); „Scan“ = Kamera-App des Handys öffnet die QR-URL, am PC Suche. PWA-Manifest, Offline, NFC I5 |
| R-39 | Preise, Self-Service-Test | 3 | Could | – | Vertrieb, nicht Pilot |
| R-40 | Vorbefüllter Katalog, fachlich freigegeben | 5 | Must | I1 + Gate | I1: 17 Einträge als Entwurf. Freigabe = Pilot-Gate |
| R-41 | Mehrsprachige Mitarbeiter-App | 2 | Could | I7 | |
| R-42 | AVV, TOM, Unterauftragsverarbeiter | 5 | Must | Gate | organisatorisch, vor erstem echten Datensatz |
| R-43 | EU-Hosting, KI ohne Personennamen | 4 | Must | I1 / I4b | CLAUDE.md: nicht verhandelbar. I1: Supabase-Region EU. KI-Adapter aus I6 nach I4b vorgezogen (Max 01.12.2026): nur serverseitig, Namensentfernung vor dem Aufruf, standardmäßig aus, eigenes Gate G-7 (F-58–F-65) |
| R-44 | Betriebsrats-Paket | 4 | Must | Gate G-4 (vor Pilotnutzung I3M) | Projektstand: Betriebsrat vor Pilot. Datenkatalog Mitarbeiter in §6a als Baustein |
| R-45 | Keine Leistungsauswertung je Mitarbeiter, Löschkonzept | 4 | Should | ab I1 (Designregel) / I3M / I3 | Designregel gilt ab I1: keine Auswertung je Person. I3M: Sichtbarkeit, 90-Tage-Pseudonymisierung der Übernahmen, Lösen bei Austritt (F-27). I3: Versandprotokoll ohne Filter/Zählung je Person, MA-Hinweise ohne Gerät in der Ansicht und nach 90 Tagen ohne Empfänger (F-41) |

Ergänzende Anforderungen aus Projektstand und Vorgaben dieser Runde:

| ID | Anforderung | MoSCoW | Inkr. |
|---|---|---|---|
| P-01 | Deterministische Regel-Engine: Frist aus Katalogeintrag × Einsatzort × letzte Prüfung | Must | I1 |
| P-02 | Kürzere Herstellerfrist hat Vorrang vor Katalogfrist | Must | I1 |
| P-03 | Frist erst nach Freigabe wirksam (Verantwortlicher, Sifa) | Must | I1 |
| P-04 | Status-Ampel ok / bald fällig / überfällig / unbekannt / „Frist über GBU festlegen“ + Prüfplaketten-Badge | Must | I1 |
| P-05 | Demo-Modus ohne Datenbank (In-Memory, Rollenwahl per Cookie), `npm run build` ohne Umgebungsvariablen | Must | I1 |
| P-06 | Frontend greift nur über `src/server/data.ts` und `src/server/actions.ts` auf Daten zu (reine Domänenfunktionen aus `src/domain` sind erlaubt) | Must | I1 |
| P-07 | Supabase-Betrieb: Repository gegen Supabase mit gleicher Schnittstelle wie Demo, Login E-Mail/Passwort, RLS als zweite Verteidigungslinie | Must | I2 |
| P-08 | Demo-Schutz: Demo in Produktion nur mit `READYLOOP_DEMO=1` (Q-9) | Must | I2 |
| P-09 | Mitarbeiter-Funktionen gleichwertig am Handy und am Büro-PC: responsive Web-App, gleicher Login, keine Funktion setzt App-Installation, Kamera-Zugriff, Service Worker oder Push voraus (Vorgabe Max 20.11.2026, F-29) | Must | I3M |
| P-10 | E-Mail nur serverseitig hinter austauschbarem `MailAdapter` (Resend; wie der KI-Adapter); Demo/Dev ohne Versand mit Mail-Vorschau; Auslöser Vercel Cron und `pg_cron` gleichwertig, Lauf mit injizierbarem „heute“ (F-36, F-37; Vorgabe Max 23.11.2026) | Must | I3 |
| P-11 | Kompakte Mitarbeiter-Ansicht: je Gerät nur drei Aussagen (offene Mängel? verwendbar? aktuell geprüft?) in „Meine Geräte“, Gerätesuche MA und QR-Seite; Büro-Ansichten unverändert mit Quelle und Stufe (Vorgabe Max 25.11.2026, F-44–F-48) | Must | I3K |
| P-12 | KI-Import optional: standardmäßig aus; aktiv nur mit `ANTHROPIC_API_KEY` **und** bewusster Einschaltung durch den Admin des Betriebs; KI nur hinter `KiAdapter`, Demo mit deterministischem Fake-Adapter; ohne KI funktioniert der Excel-Import unverändert (Vorgabe Max 01.12.2026, F-58) | Must | I4b |

## 3. Fachregeln Regel-Engine (verbindlich für I1)

Datumswerte sind Kalendertage `YYYY-MM-DD`; „heute“ = aktuelles Datum in Europe/Berlin.

**F-1 Einsatzort.** Wirksamer Einsatzort = Override am Gerät, sonst Einsatzort des Bereichs.

**F-2 Katalogwahl.** Kandidaten: Einträge mit gleichem `schluessel` (Prüfart) und Status `freigegeben`; je (`schluessel`, `einsatzort`) nur die höchste Version. Eintrag mit exakt passendem Einsatzort schlägt Eintrag mit `einsatzort = null`. Bleiben mehrere, gilt der mit dem kürzesten Intervall.

**F-3 Vorschlag.**
1. Herstellerfrist vorhanden und (kein freigegebener Eintrag oder Eintrag ohne Intervall oder Herstellerfrist < Katalogintervall) → Vorschlag `hersteller`, Stufe C, verdrängter Eintrag wird referenziert.
2. Sonst freigegebener Eintrag mit Intervall → Vorschlag `katalog` mit Stufe, Fundstelle, Quelle-URL des Eintrags. Gleich lange Herstellerfrist ändert nichts.
3. Sonst → `gbu` mit Grund `ohne_intervall` (freigegebener Eintrag ohne Zahl), `nur_entwurf` (nur Entwurf vorhanden; Entwurf wird zur Orientierung mitgegeben) oder `kein_eintrag`.

**F-4 Freigabe.** Modus `vorschlag`: nur bei Vorschlag `katalog` oder `hersteller`; übernimmt Monate, Quelle, Stufe, Fundstelle, Katalog-ID und -Version als Snapshot. Modus `gbu`: Monate (ganzzahlig 1–120), Fundstelle (GBU-Verweis, ≥ 3 Zeichen) und Begründung (≥ 10 Zeichen) Pflicht; Quelle `gbu`, Stufe C. Abgelehnt wird eine GBU-Frist, die (a) eine freigegebene Stufe-A-Höchstfrist oder (b) eine hinterlegte Herstellerfrist überschreitet. Jede Freigabe speichert Freigebenden und Zeitpunkt und erzeugt ein Ereignis. Neufestlegung ist jederzeit möglich; die alte Frist bleibt im Verlauf.

**F-5 Status je Prüfart.**
- keine freigegebene Frist → `gbu` („Frist über GBU festlegen“)
- Frist, aber kein letztes Prüfdatum → `unbekannt` („Prüfdatum unbekannt → Prüfung veranlassen“)
- `faelligAm` = letzte Prüfung + Frist in Monaten (Monatsende-Klemme: 31.01. + 1 Monat = 28./29.02.)
- heute > `faelligAm` → `ueberfaellig`; 0 ≤ Resttage ≤ 30 → `bald_faellig`; sonst `ok`

**F-6 Gesamtstatus Gerät.** Schlechtester Status der Prüfarten in der Reihenfolge `ueberfaellig` > `unbekannt` > `gbu` > `bald_faellig` > `ok`. Gerät ohne Prüfart → `gbu`. Nächste Fälligkeit des Geräts = frühestes `faelligAm`.

**F-7 Nachweis.** Prüfdatum ≤ heute. Ergebnis `ohne_maengel` oder `maengel_weiterbetrieb` setzt die letzte Prüfung der Prüfart auf das Prüfdatum, wenn es neuer ist (Herkunft `nachweis`). Ergebnis `nicht_bestanden` ändert die letzte Prüfung nicht; die Prüfart zeigt den Hinweis „Weiterbetrieb nicht zulässig“ bis zu einem bestandenen Nachweis. (Ab I2 ergänzt durch F-12.)

## 3a. Fachregeln Inkrement 2

F-9 ersetzt die Reihenfolge in F-5 und die Rangfolge in F-6. Alle übrigen Regeln aus §3 gelten weiter.

**F-8 Betriebsmodus und Sitzung (Q-9).**
- `supabase`: `NEXT_PUBLIC_SUPABASE_URL` und `NEXT_PUBLIC_SUPABASE_ANON_KEY` gesetzt. `demo`: beide fehlen und (`NODE_ENV` ≠ `production` oder `READYLOOP_DEMO=1`). Sonst `unkonfiguriert` (auch, wenn nur eine der beiden Variablen gesetzt ist): keine Sitzung, Login zeigt „Readyloop ist nicht konfiguriert“. `npm run build` bleibt ohne Variablen grün.
- Supabase-Sitzung = angemeldeter Auth-Benutzer + aktive Mitgliedschaft. Organisation aus Cookie `rl_org`, wenn dort eine aktive Mitgliedschaft besteht, sonst die alphabetisch erste. Ohne aktive Mitgliedschaft → „Kein Zugang“. Das Demo-Cookie wird im Modus `supabase` ignoriert.
- Login mit E-Mail und Passwort; Fehlermeldung unterscheidet nicht zwischen unbekannter E-Mail und falschem Passwort. „Passwort vergessen“ antwortet immer gleich (keine Kontoaufzählung). Passwort mindestens 10 Zeichen.
- Der Service-Role-Schlüssel wird nur serverseitig und nur für Einladungen verwendet; Fachdaten laufen immer über den Benutzer-Client, damit RLS greift.

**F-9 Status je Prüfart und Gesamtstatus.** Die erste zutreffende Regel gilt:
1. Offener Anlass (F-10) → `vor_nutzung_pruefen`, Grund `anlass`.
2. Letzter Nachweis `nicht_bestanden` (F-12) → `vor_nutzung_pruefen`, Grund `nicht_bestanden`.
3. Keine freigegebene Frist → `gbu`.
4. Kein letztes Prüfdatum → `unbekannt`.
5. Heute > `faelligAm`: Gerät `ausser_betrieb` → `vor_nutzung_pruefen`, Grund `ausser_betrieb`; sonst `ueberfaellig`.
6. 0 ≤ Resttage ≤ 30 → `bald_faellig`; sonst `ok`.

`faelligAm` und Resttage werden berechnet, sobald Frist und Datum vorliegen, auch bei `vor_nutzung_pruefen`. Gesamtstatus: schlechtester in der Rangfolge `ueberfaellig` > `vor_nutzung_pruefen` > `unbekannt` > `gbu` > `bald_faellig` > `ok`. Ein offener Mangel der Schwere `gefaehrlich` am Gerät hebt den Gesamtstatus auf mindestens `vor_nutzung_pruefen` (Grund `gefaehrlicher_mangel`). In der Prüfer-Ansicht zählt `vor_nutzung_pruefen` zur Gruppe „fällig“. Text: „Vor Nutzung prüfen – nicht verwenden“, nie nur über Farbe.

**F-10 Anlassprüfung (R-07).** Arten: vor (Wieder-)Inbetriebnahme, prüfpflichtige Änderung/Instandsetzung, Unfall oder Schadensfall, längere Nichtbenutzung, Naturereignis, sonstiges außergewöhnliches Ereignis (§ 14 Abs. 1 und 3 BetrSichV). Ein Vorgang erfasst den Anlass für 1..n Prüfarten eines Geräts (je Prüfart ein Datensatz); Datum ≤ heute, Beschreibung Pflicht (≥ 5 Zeichen). Ein Anlass ist offen, bis (a) zur selben Prüfart ein Nachweis mit Ergebnis `ohne_maengel` oder `maengel_weiterbetrieb` vorliegt, dessen Prüfdatum nach dem Anlassdatum liegt oder – bei gleichem Datum – der nach dem Anlass erfasst wurde (Erfassungszeitpunkt Nachweis > Erfassungszeitpunkt Anlass; ein am Anlasstag zuvor erfasster Nachweis erledigt den Anlass nicht), oder (b) er mit Begründung (≥ 10 Zeichen) aufgehoben wird (Q-25); aufheben lässt sich nur ein offener Anlass, ein durch Nachweis erledigter nicht (Server und DB lehnen ab). Anlässe sind sonst unveränderlich. Der erledigende Nachweis schreibt die letzte Prüfung nach F-7 fort (Q-14).

**F-11 Außer Betrieb (R-08).** Betriebsstatus `in_betrieb` ↔ `ausser_betrieb`, Begründung optional, Ereignis. Außer Betrieb hemmt die Frist nicht; eine abgelaufene Frist zeigt `vor_nutzung_pruefen` statt `ueberfaellig` (und wird in I3 nicht eskaliert). Zurück auf `in_betrieb` mit abgelaufener Frist ergibt sofort `ueberfaellig`; die Oberfläche warnt vorher. `ausgemustert` ist in I2 nicht setzbar (I4, Q-20).

**F-12 Nicht bestanden (Q-6).** `nicht_bestanden` lässt die letzte Prüfung unverändert; die Frist startet erst mit einem bestandenen Nachweis (Nachprüfung) neu. Bis dahin `vor_nutzung_pruefen`. Nach einem Nachweis mit Ergebnis ≠ `ohne_maengel` wird die erfassende Person zur Mängelerfassung geführt (wenn sie `mangel.erfassen` darf); die Prüfart zeigt „Mängel aus Nachweis vom … noch nicht erfasst“, bis mindestens ein Mangel mit diesem Nachweis verknüpft ist. Erzwungen wird die Erfassung nicht.

**F-13 Frist nach Prüfergebnis (R-06).** Der Prüfer kann im Nachweis eine Frist empfehlen (1–120 Monate); die Empfehlung wirkt nie selbst. SIF oder VER legen die Frist nach F-4 neu fest und können dabei einen Nachweis derselben Prüfart referenzieren (`nachweisId`). Verkürzen und Verlängern laufen über Modus `gbu` (Begründung ≥ 10 Zeichen und Fundstelle/Grundlage ≥ 3 Zeichen Pflicht); Grenzen aus F-4 bleiben: nie über eine freigegebene Stufe-A-Höchstfrist, nie über die Herstellerfrist. Das Ereignis `frist_freigegeben` enthält `nachweisId` und `richtung` (`erstmalig`, `kuerzer`, `laenger`, `gleich`). Hinweis `empfehlung_abweichend`, wenn der letzte Nachweis eine Empfehlung ≠ aktuelle Frist enthält und danach keine Freigabe erfolgte (Freigabezeitpunkt < Erfassungszeitpunkt des Nachweises).

**F-14 Mängel (R-12).**
- Mangel gehört zu einem Gerät; Prüfart optional (Pflicht für Prüfer, die nur an zugewiesenen Prüfarten erfassen); optional aus einem Nachweis desselben Geräts (dann Prüfart des Nachweises).
- Pflicht: Beschreibung (≥ 5 Zeichen), Schwere (`gefaehrlich` – Weiterbetrieb nicht zulässig, `erheblich`, `gering`), Termin (≥ heute; Vorschlag heute / +30 / +90 Tage nach Schwere, Q-16). Verantwortlicher (Mitglied mit Rolle admin, sifa oder verantwortlicher) bei Erfassung durch SIF/VER; Prüfer setzen keinen Verantwortlichen.
- Status `offen` → `in_bearbeitung` (Kenntnisnahme: Verantwortlicher und Termin festlegen; Name und Zeitpunkt werden gestempelt) → `behoben` (Behebungsdatum ≤ heute und ≥ Erfassungsdatum, „behoben durch“ als Name oder Firma, Maßnahme; Erfasser der Behebung gestempelt). `offen` → `behoben` direkt ist erlaubt. Kein Rückweg, kein Löschen; Beschreibung, Schwere, Bezug sind nach Erfassung unveränderlich. Neuer Befund = neuer Mangel.
- Termin überschritten (nicht behoben, Termin < heute) wird markiert. Keine Auswertung je Person (R-45).

**F-15 Prüfer-Zuweisung und Qualifikation (R-10, R-28, Q-7).** Zuweisung je Prüfart an ein aktives Mitglied mit Rolle `pruefer` derselben Organisation oder Entfernen der Zuweisung; ADM für alle Bereiche, VER für eigene Bereiche. Prüfer-Mitgliedschaften tragen Qualifikationstypen (`PRUEFER_TYPEN`). Fordert der passende Katalogeintrag (freigegeben oder Entwurf) Typen und hat der Prüfer keinen davon, erscheint eine Warnung mit geforderten und hinterlegten Typen – bei der Zuweisung und auf der Prüfart. Ohne Katalogeintrag keine Warnung. Die Warnung blockiert nicht (Q-22).

**F-16 Gerät verschieben (R-22).** ADM in jeden Bereich der Organisation; VER nur von einem eigenen in einen eigenen Bereich. Frist-Snapshot, Nachweise, Mängel, Anlässe und Prüfer-Zuweisungen bleiben. Ergibt der wirksame Einsatzort danach (oder nach Änderung des Bereichs-Einsatzorts) einen freigegebenen Vorschlag (`katalog`/`hersteller`) mit weniger Monaten als die aktuelle Frist, zeigt die Prüfart den Hinweis „Kürzere Frist für neuen Einsatzort vorgeschlagen – Frist prüfen“ (`kuerzerer_vorschlag`). Ereignis mit Quell- und Zielbereich.

**F-17 Verwaltung (Bereiche, Mitglieder).**
- Bereiche: ADM legt an und ändert Name und Einsatzort; kein Löschen.
- Einladen: E-Mail, Name, Rolle (`admin`, `sifa`, `verantwortlicher`, `pruefer`; `mitarbeiter` ab I3M, F-20). VER braucht ≥ 1 Bereich; Bereiche nur bei VER, Qualifikationstypen nur bei Prüfern gespeichert. Unbekannte E-Mail → Einladungs-Mail mit Link zum Passwort-Setzen; bekannte E-Mail (z. B. Prüfer anderer Betriebe) → nur Mitgliedschaft, keine Mail (Q-23). Je Organisation und Benutzer höchstens eine Mitgliedschaft.
- Ändern: Name, Rolle, Bereiche, Qualifikationstypen, aktiv. Deaktivieren statt Löschen; deaktivierte Mitglieder haben keinen Zugriff, bleiben in Verlauf und Nachweisen sichtbar und sind nicht mehr zuweisbar. Der letzte aktive Admin kann weder deaktiviert noch herabgestuft werden; die eigene Mitgliedschaft kann man nicht deaktivieren und nicht in der Rolle ändern.
- Prüfer mit mehreren Betrieben wechseln die Organisation ohne Neuanmeldung (F-8).

**F-18 GBU-Verweis (R-11).** Je Prüfart optional ein Verweis: Titel (≤ 200 Zeichen, Pflicht wenn gesetzt) und optional ein https-Link. Kein Upload in I2. Setzen, Ändern, Entfernen durch SIF und VER (Bereich) mit Recht `frist.freigeben`; Ereignis mit alt/neu. Anzeige in der Geräteakte, ab I4 im Export.

**F-19 Ereignisse I2 (R-24).** Supabase: ausschließlich per Trigger; Demo: durch die Dienste; gleiche `daten`-Struktur.

| Typ | geraetId | daten |
|---|---|---|
| `frist_freigegeben` (erweitert) | ✓ | wie I1 + `nachweisId`, `richtung` |
| `pruefer_zugewiesen` | ✓ | `pruefartId`, `pruefart`, `alt`, `neu`, `neuName` |
| `gbu_dokument_gesetzt` | ✓ | `pruefartId`, `pruefart`, `alt`, `neu` (GbuDokument oder null) |
| `geraet_verschoben` | ✓ | `vonBereichId`, `vonBereich`, `nachBereichId`, `nachBereich`, `begruendung` |
| `betriebsstatus_geaendert` | ✓ | `alt`, `neu`, `begruendung` |
| `anlass_erfasst` | ✓ | `anlassId`, `pruefartId`, `pruefart`, `art`, `datum` |
| `anlass_aufgehoben` | ✓ | `anlassId`, `pruefartId`, `grund` |
| `mangel_erfasst` | ✓ | `mangelId`, `pruefartId`, `nachweisId`, `schwere`, `termin` |
| `mangel_kenntnis` | ✓ | `mangelId`, `verantwortlichId`, `verantwortlichName`, `terminAlt`, `terminNeu` |
| `mangel_behoben` | ✓ | `mangelId`, `behobenAm`, `behobenDurch` |
| `bereich_gespeichert` | null | `bereichId`, `name`, `einsatzortAlt`, `einsatzort` |
| `mitglied_gespeichert` | null | `mitgliedschaftId`, `name`, `rolle`, `bereichIds`, `aktiv`, `eingeladen` |

## 3b. Fachregeln Inkrement I3M – Mitarbeiter

Umfang: Rolle Mitarbeiter (MA), „Meine Geräte“, Übernahme/Rückgabe, Zuordnung personenbezogener Geräte, Mangel melden, öffentliche QR-Seite, QR-Etiketten mit Prüfplakette, Datensparsamkeit. Nicht in I3M: NFC, Offline, Push, Mehrsprachigkeit, PWA-Manifest, Foto zum Mangel. Alle Regeln aus §3 und §3a gelten weiter.

**F-20 Rolle Mitarbeiter und Zugang.**
- MA = Mitgliedschaft mit Rolle `mitarbeiter`, ohne Bereiche und ohne Prüfertypen. Anmeldung wie alle Rollen mit E-Mail und Passwort (F-8). Startseite `/meine-geraete`.
- Einladen: ADM über die Verwaltung (alle Rollen), VER über `/mitarbeiter` (nur Rolle `mitarbeiter`, Q-35). Ablauf wie F-17 (unbekannte E-Mail → Einladungs-Mail, bekannte → nur Mitgliedschaft). Deaktivieren und Rollenwechsel nur ADM.
- E-Mail ist Pflicht (Q-33). Beschäftigte ohne E-Mail-Adresse bekommen im MVP keinen Zugang; sie sehen den Prüfstatus über die öffentliche QR-Seite (F-24) und melden Mängel beim Verantwortlichen. Das Einladungsformular weist darauf hin, eine dienstliche Adresse zu verwenden (Q-34).
- Login mit Rücksprung: `/login?next=<Pfad>`. Nach erfolgreicher Anmeldung (Supabase und Demo-Rollenwahl) Weiterleitung auf `next`, nur relative Pfade (`sichererRuecksprung`), sonst `/`.
- Demo: Rollenwahl enthält „Mitarbeiter“ (Jonas Richter, fiktiv).
- Deaktivieren eines MA oder Rollenwechsel weg von `mitarbeiter` löst in derselben Transaktion alle Zuordnungen (F-22) und beendet offene Übernahmen mit Ende-Art `austritt` (F-23). Das ist das Löschkonzept bei Austritt (R-45); gemeldete Mängel bleiben (Sicherheitsdokumentation).

**F-21 Nutzbarkeit (R-09).** Grundlage ist der Gesamtstatus nach F-9 über **alle** Prüfarten und **alle** offenen Mängel des Geräts, unabhängig vom Geltungsbereich des Betrachters. Die erste zutreffende Regel gilt:
1. Betriebsstatus ≠ `in_betrieb` → `nicht_verwenden` (Grund „Außer Betrieb“).
2. Gesamtstatus `ueberfaellig` oder `vor_nutzung_pruefen` → `nicht_verwenden` (Grund = Status-Label bzw. `VOR_NUTZUNG_GRUND_LABEL`).
3. Gesamtstatus `unbekannt` oder `gbu` → `unklar`: „Prüfstatus unklar – vor Nutzung Verantwortlichen fragen“.
4. `bald_faellig` oder `ok` → `verwendbar`.

„Nicht verwenden“ steht als erste Information auf jeder MA-Ansicht und auf der QR-Seite, mit Symbol, Text und Grund, nie nur als Farbe. Keine technische Sperre (MVP-Ausschluss).

**F-22 Zuordnung personenbezogener Geräte.**
- Nur Geräte der Kategorie `personenbezogen`. Höchstens eine Person je Gerät (Q-43); Ziel ist ein aktives Mitglied mit Rolle `mitarbeiter` derselben Organisation (Q-42). Zuordnung lösen ist jederzeit möglich.
- Recht `geraet.zuordnen`: ADM ganze Organisation, VER eigene Bereiche.
- Ereignis `zuordnung_geaendert` mit `daten = { zugeordnet: boolean }`, ohne Name oder ID der Person (F-27). Akteur ist ADM/VER.
- Verschieben (F-16) und Außer-Betrieb (F-11) lassen die Zuordnung bestehen.

**F-23 Übernahme und Rückgabe (wechselnde Geräte).**
- Übernehmen darf nur die Rolle MA (Q-36), nur Geräte der Kategorie `wechselnd`, nur mit Betriebsstatus `in_betrieb` und nur, wenn die Nutzbarkeit nicht `nicht_verwenden` ist (Q-29). Bei `unklar` ist die Übernahme möglich, die Oberfläche zeigt den Hinweis vorher (Q-30).
- Übernahme nur durch ausdrücklichen Klick „Gerät übernehmen“, nie durch den Scan allein. Wege: QR-Seite (F-24) oder Suche am Computer/Handy (`/meine-geraete/suchen`).
- Je Gerät höchstens eine offene Übernahme. Übernimmt ein anderer MA, endet die bestehende Übernahme in derselben Transaktion mit Ende-Art `uebergabe`; der neue Halter sieht vorher nur „Wird von einer anderen Person genutzt“, ohne Namen. Der vorherige Halter wird nicht benachrichtigt (Q-44).
- Eine Übernahme endet durch (a) Rückgabe durch den MA (`rueckgabe`), (b) Übernahme durch einen anderen MA (`uebergabe`), (c) „Übernahme beenden“ durch ADM oder VER im Bereich (`beendet_verwaltung`, Recht `geraet.zuordnen`), (d) Deaktivierung oder Rollenwechsel des MA (`austritt`, F-20). **Keine zeitliche Beendigung im MVP** (Q-28). Außer Betrieb, Verschieben, Mangel oder Überfälligkeit beenden die Übernahme nicht; die Oberfläche zeigt dann „Nicht verwenden“ und bietet „Zurückgeben“ an.
- Zurückgeben kann der MA nur eigene offene Übernahmen, immer (auch bei „Nicht verwenden“). Ein zweites „Übernehmen“ durch denselben MA → Fehler „Sie haben dieses Gerät bereits übernommen.“
- Eine Übernahme ist ein eigener Datensatz (`uebernahme`: von, bis, Ende-Art) und **kein** Eintrag in `ereignis` (F-27).

**F-24 Geräte-Token und öffentliche QR-Seite (R-03, US-18).**
- Jedes Gerät hat genau einen aktiven Token: 16 Byte aus einem kryptografisch sicheren Zufallsgenerator, base64url ohne Auffüllung, 22 Zeichen (128 Bit). Der Token entsteht beim Anlegen des Geräts; für den Bestand legt die Migration Tokens an. „Aufkleber erneuern“ (`etikett.verwalten`) deaktiviert den alten Token sofort und legt einen neuen an; Ereignis `etikett_erneuert`.
- URL `{NEXT_PUBLIC_SITE_URL}/g/{token}`. Falsches Format, unbekannter oder deaktivierter Token ergeben dieselbe Seite „Dieser Aufkleber ist nicht gültig.“ mit HTTP 404, ohne Unterscheidung.
- Inhalt ohne Login (Datenumfang; **Darstellung ab I3K nach F-47**: Hauptansicht nur drei Aussagen, Prüfnachweis eingeklappt ohne Frist, Quelle, Stufe, Herkunft): Betrieb (Name), Bezeichnung, Inventarnummer, Hersteller, Typ; Nutzbarkeit (F-21) mit Grund; Gesamtstatus; nächste Fälligkeit; je Prüfart: Bezeichnung, Status, fällig am, Frist (Monate, Quelle, Stufe, Fundstelle) oder „Frist über GBU festlegen“, letzte Prüfung mit Herkunft, letzter Nachweis (Prüfdatum, Ergebnis, Prüfername); Zeitpunkt „Stand“.
- Nicht enthalten: Personennamen außer dem Prüfernamen aus dem Nachweis (Pflichtinhalt § 14 Abs. 7 BetrSichV); kein Halter, keine Zuordnung, kein Freigebender, kein Melder; keine Mängelbeschreibungen (nur der Grund „Gefährlicher Mangel offen“); kein Nachweis-PDF (Q-38); keine Bereichsnamen; kein Verlauf (je Prüfart nur der neueste Nachweis, nur offene Anlässe).
- Keine internen IDs (weder Gerät noch Organisation, Prüfart, Nachweis oder Anlass), damit sich alter und neuer Aufkleber nicht verknüpfen und Geräte keinem Betrieb zuordnen lassen. Prüfarten tragen in den Rohdaten nur eine laufende Nummer je Gerät (`nr`), Nachweise und Anlässe verweisen über `pruefart_nr`. Einzige Ausnahme: Ist der Aufrufer angemeldet, aktives Mitglied der Geräte-Organisation und ist diese seine aktuelle Organisation der Sitzung, erhält der Server zusätzlich die Geräte-ID (für MA-Kurzansicht und Link „Geräteakte öffnen“). Anonyme und fremde Aufrufer erhalten sie nie; ein geratener Organisationsparameter hilft nicht.
- Antwort mit `Cache-Control: no-store`, `Referrer-Policy: same-origin`, `robots: noindex, nofollow`. `same-origin` statt `no-referrer`, weil Chrome bei `no-referrer` für Formular-POST ohne JavaScript `Origin: null` sendet und Next.js die Server Action dann ablehnt; die Token-URL geht weiterhin an keine fremde Origin (externe Links und Ressourcen erhalten keinen Referrer).
- Aktionen: ohne Anmeldung „Anmelden und übernehmen“ (nur wenn `uebernahmeHinweis(ansicht, ansicht.nutzung) === null`, also `wechselnd`, `in_betrieb` und Nutzbarkeit ≠ `nicht_verwenden`; **Bugfix I3, US-43** – vorher erschien der Knopf auch bei „Nicht verwenden“) bzw. „Anmelden und Mangel melden“ (immer) → `/login?next=/g/{token}`. Mit MA-Sitzung derselben Organisation direkt „Gerät übernehmen“, „Zurückgeben“, „Mangel melden“ nach F-23/F-26. Mit anderer Rolle und Recht `geraet.lesen` im Geltungsbereich: Link „Geräteakte öffnen“. Gehört das Gerät nicht zur aktuellen Organisation der Sitzung: nur die öffentliche Ansicht.

**F-25 QR-Etiketten (R-20, ohne NFC).**
- Recht `etikett.verwalten`: ADM ganze Organisation, VER eigene Bereiche. Druckseite `/etiketten`: Auswahl nach Bereich und Kategorie oder ein einzelnes Gerät aus der Geräteakte (`?geraet=`, hat Vorrang). Kategorie: ohne URL-Parameter `kategorie` gilt `wechselnd`; Parameter leer oder `alle` = alle Kategorien. Geräte außerhalb des Geltungsbereichs werden ignoriert.
- Höchstens 120 Etiketten je Druck (`ETIKETTEN_MAX`). Passen mehr Geräte, werden die ersten 120 (Sortierung Bereich, Inventarnummer, Bezeichnung) gedruckt, und die Seite zeigt den Hinweis „Es passen {n} Geräte, gedruckt werden nur die ersten 120. Bitte nach Bereich oder Kategorie auswählen.“
- Je Etikett: QR-Code der Token-URL (Fehlerkorrektur M, serverseitig mit npm-Paket `qrcode` erzeugt, kein externer Dienst), Kurz-URL als Text, Bezeichnung, Inventarnummer, Betrieb, Prüfplakette mit der nächsten Fälligkeit (Stand Druckdatum; `gbu` → „GBU“, `unbekannt` → „?“) und Text „Aktueller Status: QR scannen“.
- Format Default A4, 3 × 8 Etiketten à 70 × 37 mm (Q-39). Ausgabe als Druckseite; „Als PDF speichern“ über den Browser. Kein serverseitiges PDF in I3M.
- Drucken erzeugt kein Ereignis; Erneuern schon (F-24).

**F-26 Mangel melden durch Mitarbeiter (R-12, R-38).**
- MA melden Mängel an jedem Gerät der eigenen Organisation (über „Meine Geräte“, Suche oder QR-Seite). Felder: Schwere (`MANGEL_SCHWEREN`) und Beschreibung (≥ 5 Zeichen). Foto folgt später.
- Gespeichert wird ein Mangel nach F-14: Status `offen`, ohne Prüfart, ohne Nachweis, ohne Verantwortlichen; Termin automatisch nach Q-16 (gefährlich heute, erheblich +30, gering +90). Ereignis `mangel_erfasst`. Ein gefährlicher Mangel macht das Gerät sofort `vor_nutzung_pruefen` (F-9) und damit „Nicht verwenden“.
- MA erfassen Mängel nur über „Mangel melden“; die Action `mangelErfassen` lehnt die Rolle `mitarbeiter` ab.
- Der Name des Melders ist für ADM, SIF und VER (Bereich) am Mangel sichtbar (Rückfragen, Q-37). Kein Filter, keine Spalte und keine Zählung nach Melder (R-45). MA sehen keine Mängelliste, nur die Anzahl offener Mängel je Gerät.
- Bestätigung: „Mangel gemeldet. Er steht beim Verantwortlichen in der Mängelliste.“ (Eine Mail an den VER bei gemeldeten Mängeln ist **nicht** Teil von I3, Q-50.)

**F-27 Datensparsamkeit bei Zuordnung und Übernahme (R-45; Betriebsrats-Gate G-4 bleibt).**
- Aktueller Halter (offene Übernahme) und Zuordnung mit Namen: ADM, SIF, VER (Bereich). PRF: nichts. Andere MA: nur „Wird von einer anderen Person genutzt“. Öffentlich: nichts.
- Abgeschlossene Übernahmen mit Namen sieht nur ADM (`uebernahmen.lesen`), nur in der Geräteakte je Gerät, nur bis 90 Tage nach Ende (`UEBERNAHME_AUFBEWAHRUNG_TAGE`), ohne die beendende Person (`beendet_von`). Supabase: Kein direkter SELECT auf abgeschlossene Zeilen, auch nicht für ADM; der Verlauf kommt nur über die RPC `uebernahmen_verlauf(p_geraet)`, die die 90 Tage selbst prüft – unabhängig davon, ob die Pseudonymisierung gelaufen ist. Zweck: Aufklärung von Unfällen und Schäden („wer hatte das Gerät zuletzt“). Keine Ansicht je Person, keine Suche oder Filter nach Person, keine Zählung, kein Export.
- Begründung ADM statt VER: Der VER ist meist direkter Vorgesetzter; eine Rückschau „wer hatte was wann“ beim Vorgesetzten ist die naheliegendste Form der Verhaltenskontrolle (§ 87 Abs. 1 Nr. 6 BetrVG). Der ADM verwaltet das Firmenkonto, braucht die Daten nur im Einzelfall und je Gerät.
- Nach 90 Tagen entfernt ein täglicher Job (`pg_cron`, 03:15 Europe/Berlin) Person, Namen und beendende Person aus abgeschlossenen Übernahmen (Pseudonymisierung); Gerät, Zeitraum und Ende-Art bleiben. Fehlt `pg_cron` im Supabase-Projekt, meldet die Migration das als WARNING mit Anleitung; der pgTAP-Test `cron_pseudonymisierung.test.sql` schlägt dann fehl (Gate G-5).
- Übernahmen und die Person einer Zuordnung stehen nicht in `ereignis`, weil Ereignisse unveränderlich und unbefristet sind und so keine Löschfrist zuließen.
- MA sehen nur eigene offene Übernahmen und eigene Zuordnungen; eigene abgeschlossene Übernahmen nicht (auch nicht, wer sie beendet hat).
- Änderungen an dieser Regel (Frist, Rollen) nur nach Abstimmung mit dem Betriebsrat (G-4).

**F-28 Ereignisse I3M (R-24).**

| Typ | geraetId | daten |
|---|---|---|
| `zuordnung_geaendert` | ✓ | `zugeordnet` (boolean) – ohne Personenbezug |
| `etikett_erneuert` | ✓ | `{}` |
| `mangel_erfasst` (auch durch MA) | ✓ | wie F-19 |
| `mitglied_gespeichert` (auch Einladung durch VER) | null | wie F-19 |

Übernahme, Übergabe und Rückgabe erzeugen bewusst kein Ereignis (F-27).

**F-29 Zugang am Handy und am Computer (P-09).**
- Alle MA-Seiten und die QR-Seite sind responsive Web-Seiten, vollständig nutzbar von 320 px bis 1920 px, mit Touch sowie mit Maus und Tastatur. Login, Rechte und Funktionen sind auf beiden Gerätearten gleich.
- Keine Funktion setzt App-Installation, Kamera-Berechtigung, Service Worker oder Push voraus. QR-Scan über die Kamera-App des Handys; am Computer über die Suche.
- Touch-Ziele auf MA-Seiten ≥ 48 px. Unterstützt: aktuelle Versionen von Chrome, Edge, Firefox, Safari (iOS) und Chrome (Android).
- Gemeinsam genutzte Büro-PCs (Q-40): „Abmelden“ im Menü auf jeder Seite; Login-Seite zeigt den Hinweis „An gemeinsam genutzten Computern nach der Arbeit abmelden.“; kein „Angemeldet bleiben“.

## 3c. Fachregeln Inkrement I3 – E-Mail-Erinnerungen

Umfang: Fälligkeitsjob mit Vorlauf-Staffel und Eskalation, Prüfer-Wochenübersicht, Hinweis an Mitarbeiter, Sammelmail, Idempotenz, Versandprotokoll, Resend-Adapter mit Vorschau, Einstellungen je Bereich, persönliche Abmeldung, Bugfix QR-Seite. **Nicht in I3:** SMS, Push, Kalender-Export (ICS, später), Terminbuchung, Mail bei gemeldeten Mängeln oder Anlässen (Q-50), Benachrichtigung bei Einladung bekannter Konten (Q-56), Export des Protokolls. Alle Regeln aus §3 bis §3b gelten weiter.

**F-30 Grundsatz und Mailarten.**
- Es gibt genau drei Mailarten. Rollen sind je Organisation exklusiv, deshalb hat jede Mail genau eine Art (`MAIL_ART_FUER_ROLLE`):

  | Art | Empfänger | Inhalt | Abbestellbar |
  |---|---|---|---|
  | `frist_digest` | ADM, SIF, VER | Vorlauf (F-31) und Eskalation (F-32) | nein (Pflicht, F-40) |
  | `pruefer_woche` | PRF | zugewiesene fällige Prüfungen (F-34) | ja, Default an |
  | `ma_hinweis` | MA | eigene Geräte „Nicht verwenden“ (F-35) | ja, Default an |

- **Sammelmail:** je Organisation, Empfänger und Kalendertag (Europe/Berlin) höchstens **eine** Mail, gruppiert nach Dringlichkeit (F-38). Prüfer und Sifa mit mehreren Betrieben erhalten je Betrieb eine eigene Mail (Mandantentrennung, Betrieb im Betreff; Q-47).
- Empfänger sind nur aktive Mitgliedschaften; Adresse = E-Mail des Benutzerkontos.
- Grundlage ist die freigegebene Frist und der Status nach F-9. Ohne freigegebene Frist (`gbu`) oder ohne letztes Prüfdatum (`unbekannt`) gibt es kein Fälligkeitsdatum und deshalb keine Fristerinnerung – es wird nichts geschätzt. Diese Prüfarten stehen weiter in der App und in der Prüfer-Wochenübersicht.
- Vorlauf und Eskalation nur für Geräte mit Betriebsstatus `in_betrieb` (F-11: außer Betrieb wird nicht eskaliert).
- Die Status-Schwelle `bald_faellig` bleibt 30 Tage (F-9). Die Staffel steuert nur Mails (Q-4 damit erledigt).

**F-31 Vorlauf (R-16).** Je Bereich eine Staffel aus 1–3 verschiedenen Werten (Tage, 1–365, absteigend gespeichert), Default 90/60/30. Für jede Prüfart mit `faelligAm` und Resttagen r ≥ 1 sind die Stufen `v{s}` mit r ≤ s erreicht; maßgeblich ist die dringlichste (kleinstes s). Zuständig: alle aktiven VER des Bereichs. Kopie: SIF, wenn `sifaInKopie` (Default an) – ausgewählte SIF oder alle aktiven.

**F-32 Eskalation (R-17).** u = −r = Tage seit Fälligkeit (u = 0 am Fälligkeitstag). Schwellen je Bereich 0 ≤ eVER ≤ eSIF ≤ eADM ≤ 90, Default 0 / 7 / 14. Maßgeblich ist die höchste erreichte Stufe:

| Stufe | erreicht ab | zuständig | Kopie |
|---|---|---|---|
| `e_verantwortlicher` | u ≥ eVER | VER des Bereichs | SIF, wenn `sifaInKopie` |
| `e_sifa` | u ≥ eSIF | SIF (Auswahl oder alle) | VER |
| `e_admin` | u ≥ eADM | ADM (Auswahl oder alle) = Geschäftsführung | SIF, VER |

Rangfolge aller Stufen (dringlicher rechts): `v{größtes s}` < … < `v{kleinstes s}` < `e_verantwortlicher` < `e_sifa` < `e_admin`. Nach `e_admin` gibt es zu dieser Fälligkeit keine weitere Mail (Q-48). Liegt u unter eVER (eVER > 0), gilt keine Stufe.

**F-33 Versandregel und Idempotenz.**
- Ein Empfänger erhält zu einer Prüfart und Fälligkeit (`faelligAm`) eine Stufe nur, wenn sie dringlicher ist als die dringlichste, die er zu dieser Fälligkeit schon erfolgreich erhalten hat (gleich ob zuständig oder in Kopie). Damit: jede Stufe höchstens einmal je (Prüfart, Stufe, Fälligkeit, Empfänger); nach einem Ausfall wird nur die aktuelle Stufe nachgeholt, keine verpassten Zwischenstufen; ein neu eingesetzter VER erhält beim nächsten Lauf die aktuelle Stufe; eine neue Fälligkeit (Nachweis, neue Frist) startet die Staffel neu.
- Posten-Schlüssel (eindeutig je Versand): `frist:{geraetPruefartId}:{stufe}:{faelligAm}:{empfaengerId}` · `pruefer:{geraetPruefartId}:woche:{MontagDerIsoWoche}:{empfaengerId}` · `ma:{geraetId}:{zustandsKennung}:{empfaengerId}`.
- „Erfolgreich“ = Versandstatus `versendet`, `zugestellt`, `bounce` oder `beschwerde` (`VERSAND_ERFOLGREICH`). Bounce und Beschwerde zählen als versendet, damit nicht täglich an eine tote Adresse nachgesendet wird; das Protokoll zeigt das Problem (F-41). `vorschau` zählt **nur im Demo-Modus** als erfolgreich (`VERSAND_ERFOLGREICH_DEMO`), weil dort die Vorschau den Versand ersetzt.
- Vorschau im Supabase-Modus = **Trockenlauf**: kein Lauf-Datensatz, keine Reservierung von Versand und Posten, kein Statusschreiben; die gerenderten Mails stehen nur in der Mail-Vorschau (F-37). Eine Vorschau kann deshalb nie als „erinnert“ zählen und keinen echten Versand desselben Tages blockieren. Gelesen wird der echte Stand (bisherige erfolgreiche Posten), die Vorschau zeigt also, was ein echter Lauf jetzt senden würde; sie ist beliebig wiederholbar.
- Der manuelle Lauf („Erinnerungslauf jetzt ausführen“, F-37) betrifft strikt nur die Organisation der Sitzung (`sitzung.organisation.id`), nie andere Betriebe. Ein manueller Lauf zählt nicht als Tageslauf: Er löst bei Vercel Cron/`pg_cron` kein `bereits_gelaufen` aus.
- Ist ein Empfänger für denselben Posten zuständig und in Kopie, erhält er ihn einmal als zuständig.
- Kappung (`MAIL_MAX_POSTEN` = 50): Posten ab Platz 51 der Sammelmail stehen nicht einzeln in der Mail, sondern nur in Summe („… und {n} weitere Prüfungen – in Readyloop ansehen“). Sie gelten trotzdem als erinnert: Sie werden mit demselben Versand wie gesendet protokolliert, mit dem Kennzeichen „in Summe genannt“ (`inSumme`), und zählen für diese Regel wie einzeln gezeigte Posten. So entsteht am Folgetag keine zweite Mail zur selben Stufe.
- Bereich ohne aktiven VER: zuständig wird die SIF (Auswahl oder alle), ohne aktive SIF die ADM-Auswahl; Posten-Hinweis „Bereich ohne Verantwortlichen“. Gilt für Vorlauf und `e_verantwortlicher`.
- Ausgewählte SIF/ADM, die nicht mehr aktiv sind, werden ignoriert; bleibt niemand übrig, gelten alle aktiven der Rolle, und die Einstellungsseite warnt.

**F-34 Prüfer-Wochenübersicht.** Montags – fällt der Montagslauf aus, beim ersten Lauf der ISO-Woche – erhält jeder aktive Prüfer eine Mail mit allen ihm zugewiesenen Prüfarten der Organisation, die in der Prüfer-Ansicht in der Gruppe „fällig“ stehen (alles außer `ok`, wie `prueferGruppe`). Höchstens eine je ISO-Woche; ohne Posten keine Mail. Default an, abbestellbar (F-40). Je Posten Gerät, Inventarnummer, Bereich, Prüfart, Status, fällig am, Frist mit Quelle, Stufe, Fundstelle oder „Frist über GBU festlegen“; Link `/pruefer`.

**F-35 Hinweis an Mitarbeiter (datensparsam).**
- Hat ein Gerät, das einem aktiven MA zugeordnet ist (F-22) oder das er offen übernommen hat (F-23), die Nutzbarkeit `nicht_verwenden` (F-21), erhält **nur dieser MA** einen Hinweis – einmal je Zustand. Bei `unklar` kein Hinweis. Andere Geräte, andere Personen, Halterwechsel: nichts.
- Zustandskennung (erste zutreffende Regel, Gesamtstatus und Grund nach F-9): Betriebsstatus ≠ `in_betrieb` → `ausser_betrieb:{ID des letzten Ereignisses betriebsstatus_geaendert, sonst „ohne“}`; Gesamtstatus `ueberfaellig` → `ueberfaellig:{frühestes überschrittenes faelligAm}`; Gesamtstatus `vor_nutzung_pruefen` mit Grund `gefaehrlicher_mangel` → `mangel:{ID des ältesten offenen gefährlichen Mangels}`, Grund `anlass` → `anlass:{ID des ältesten offenen Anlasses}`, Grund `nicht_bestanden` → `nicht_bestanden:{ID des letzten Nachweises nicht_bestanden}`.
- Inhalt nur: Betrieb, Bezeichnung, Inventarnummer, „Nicht verwenden“ mit Grund (`NUTZUNG_LABEL`, `VOR_NUTZUNG_GRUND_LABEL`), Handlung „Gerät nicht verwenden und den Verantwortlichen informieren“ (übernommen: „… und zurückgeben“), Link `/meine-geraete`. Keine Mängelbeschreibung, keine Namen, keine Fristwerte.
- Versand im Tageslauf (morgens), nicht sofort – Push ist ausgeschlossen; sofort maßgeblich bleibt die Anzeige in der App und auf der QR-Seite.

**F-36 Lauf und Auslöser (P-10).**
- Ein Lauf je Werktag (Mo–Fr), Zeitplan `0 5 * * 1-5` UTC (06:00 MEZ / 07:00 MESZ), Fortsetzungs-Auslöser `20 5 * * 1-5` UTC (siehe Zeitbudget). „heute“ = Datum Europe/Berlin zum Laufzeitpunkt. An Samstag und Sonntag antwortet der Lauf `kein_werktag`; was am Wochenende fällig wird, holt der nächste Werktag nach F-33 nach. Keine Feiertagslogik (Q-51).
- Zwei gleichwertige Auslöser auf dieselbe Route `/api/cron/erinnerungen`: Vercel Cron (GET) und Supabase `pg_cron` + `pg_net` (POST). Beide senden `Authorization: Bearer {CRON_SECRET}`; Vergleich zeitkonstant. `CRON_SECRET` fehlt oder ist kürzer als 32 Zeichen → 503 `nicht_konfiguriert`; falsches Secret → 401 ohne Details. Beide Auslöser feuern um 05:00 und 05:20 UTC (Vercel Cron: zwei Einträge in `vercel.json`; `pg_cron`: Jobs `readyloop_erinnerungen` und `readyloop_erinnerungen_fortsetzung`).
- Lauf-Sperre: höchstens ein laufender Lauf; je Datum höchstens ein fertiger (nicht manueller) Lauf – der zweite Auslöser erhält `bereits_gelaufen`. Ein Lauf, der länger als 15 Minuten `laeuft` (z. B. Funktion beendet), gilt als abgebrochen: Der nächste Start setzt ihn auf `fehler` und übernimmt.
- Zeitbudget: Ein Aufruf arbeitet höchstens 20 s (`LAUF_BUDGET_MS`; Route `maxDuration` 60 s; ein Versand mit Wiederholungen kann bis 35 s dauern). Geprüft wird vor jeder Organisation und vor jeder Reservierung – es bleibt also kein Versand halb angelegt. Ist das Budget erschöpft, endet der Lauf mit Status `teilweise` (Antwort 200 `teilweise`). `teilweise` blockiert nicht: Der nächste Auslöser (05:20 UTC) startet einen neuen Lauf für dasselbe Datum; bereits versorgte Empfänger überspringt die Reservierung (eindeutig je Organisation, Empfänger, Datum), es entsteht keine Doppelmail. Reihenfolge der Organisationen: zuerst Betriebe ohne Versand am heutigen Datum, dann die übrigen (je nach ID).
- Abgebrochene Versände: Versände im Status `vorbereitet`, deren Lauf nicht mehr `laeuft` (abgebrochen/übernommen), setzt der nächste Lauf-Start auf `fehler` mit Fehlercode `abgebrochen`. Erneut versucht wird nach den F-Regeln: Die Posten gelten als nicht gesendet (F-33) und kommen am nächsten Werktag in die neue Sammelmail; am selben Tag keine zweite Mail an diesen Empfänger (es ist offen, ob die Mail vor dem Abbruch noch hinausging).
- Ablauf je Organisation: Daten lesen → Plan (rein, deterministisch, F-31–F-35) → je Empfänger Versand und Posten in **einer** Transaktion reservieren (eindeutig je Organisation, Empfänger, Datum) → senden → Status setzen. Ein Fehler bei einer Organisation oder einem Empfänger bricht den Lauf nicht ab.
- Wiederholung: vorübergehende Fehler (Netz, 429, 5xx) bis 3 Versuche im selben Lauf (Wartezeit 1 s, dann 4 s), danach `fehler`. Dauerhafte Fehler (z. B. ungültige Adresse) → sofort `fehler`. Posten ohne erfolgreichen Versand gelten als nicht gesendet und kommen am nächsten Werktag in die neue Sammelmail – so bleibt es bei einer Mail je Tag.
- Mail-Modus `aus` (F-37) → 503 `nicht_konfiguriert`, nichts wird geschrieben.
- Links in Mails: Im Produktionsmodus (Supabase und `NODE_ENV = production`) ist `NEXT_PUBLIC_SITE_URL` Pflicht; fehlt sie, verweigert der Lauf (503 `nicht_konfiguriert`, nichts geschrieben) statt Links auf `localhost` zu versenden. Im Demo-Modus und bei `NODE_ENV ≠ production` bleibt `http://localhost:3000` erlaubt.
- Testbarkeit: Der Dienst erhält `heute` und `jetzt` als Parameter. Die Route übernimmt `?heute=YYYY-MM-DD` nur im Demo-Modus oder bei `NODE_ENV ≠ production`.

**F-37 Versandweg und Mail-Modus (P-10, R-43 sinngemäß).**
- Mails entstehen nur serverseitig und gehen nur über `MailAdapter`. Modus: `resend`, wenn `RESEND_API_KEY`, `MAIL_ABSENDER`, `MAIL_ABMELDE_SECRET` gesetzt sind; sonst `vorschau` im Demo-Modus oder bei `NODE_ENV ≠ production`; sonst `aus`.
- Resend über die HTTPS-API mit `fetch` (keine neue Abhängigkeit), Kopfzeile `Idempotency-Key` = Versand-ID, Öffnungs- und Klick-Tracking aus, Senderegion EU (Gate G-6, Q-55).
- `vorschau`: gerenderte Mails im Speicher des Server-Prozesses (höchstens 200, älteste werden verworfen). Demo-Modus: Versandstatus `vorschau` im (In-Memory-)Protokoll. Supabase-Modus: Trockenlauf ohne Datensätze (F-33). Ansicht `/admin/mails` nur für ADM und nur im Modus `vorschau`; sie zeigt nur Mails der eigenen Organisation (Filter nach Organisations-ID, nicht nach Name). HTML im Iframe mit `sandbox` ohne Skripte. Button „Erinnerungslauf jetzt ausführen“ – nur für die Organisation der Sitzung (F-33); ein abweichendes Datum ist nur im Demo-Modus wählbar.
- Zustellstatus: Webhook `/api/mail/webhook` prüft die Svix-Signatur (Toleranz 5 Minuten) und setzt über die Anbieter-ID `zugestellt`, `bounce` oder `beschwerde`.

**F-38 Mailinhalt.**
- Deutsch, kurz. Betreff mit Betrieb und Zählung, z. B. „Readyloop · Elbtal Fördertechnik GmbH: 2 überfällig, 1 heute fällig, 4 demnächst“. Anrede „Guten Tag,“ ohne Namen. **Kein Personenname** in Mails (weder Empfänger noch VER, Prüfer oder Melder).
- Gruppen in dieser Reihenfolge (`DRINGLICHKEITEN`), leere Gruppen entfallen: „Nicht verwenden“, „Überfällig“, „Heute fällig“, „In den nächsten 30 Tagen fällig“, „Vorlauf“, „Ohne Termin“; innerhalb nach fällig am, Bereich, Gerät.
- Je Posten: Gerät und Inventarnummer, Bereich, Prüfart, fällig am mit „in n Tagen“ bzw. „seit n Tagen überfällig“, Frist als „{n} Monate · {Quelle} · Stufe {A–D} · {Fundstelle}“, Rolle („Sie sind zuständig“ / „Zur Kenntnis“), ggf. Hinweis (Eskalationsstufe, „Bereich ohne Verantwortlichen“), Link `{NEXT_PUBLIC_SITE_URL}/geraete/{id}`.
- Ein Fristwert erscheint nie ohne Quelle und Stufe; ohne freigegebene Frist steht „Frist über GBU festlegen“. Status nie nur über Farbe.
- Entwurfshinweis: Hat mindestens eine Prüfart der Mail einen Katalogschlüssel, zu dem es keinen freigegebenen Eintrag gibt, steht über der Fußzeile: „Der Readyloop-Prüfkatalog ist für {n} Prüfart(en) dieser Mail noch nicht fachlich freigegeben (Entwurf). Maßgeblich sind die in Readyloop freigegebenen Fristen mit der angegebenen Quelle und Ihre Gefährdungsbeurteilung.“
- Höchstens 50 Posten je Mail (`MAIL_MAX_POSTEN`), die dringlichsten in der obigen Reihenfolge. Ab Platz 51 nur in Summe: Einleitung ergänzt um „Diese Mail zeigt die 50 dringlichsten von {N}.“ (MA-Hinweis: „Diese Mail zeigt 50 von {N}.“), Gruppentitel „{gezeigt} von {gesamt}“, unter den Posten „… und {n} weitere Prüfungen – in Readyloop ansehen“ (n = 1: „Prüfung“; MA-Hinweis „Gerät“/„Geräte“; D-I3a M-10, §5.10). Die gekappten Posten gelten als erinnert (F-33, `inSumme`).
- Fußzeile: Grund des Empfangs. Pflichtmail: `PFLICHTMAIL_BEGRUENDUNG`, ohne `List-Unsubscribe`. Abbestellbare Mail: Link „Diese Mails abbestellen“ und Kopfzeilen `List-Unsubscribe: <{One-Click-URL}>` und `List-Unsubscribe-Post: List-Unsubscribe=One-Click` (RFC 8058).
- Text- und HTML-Teil; HTML ohne externe Bilder, Schriften, Skripte, Tracking-Pixel; Prüfplakette als Text-Badge (Gestaltung: designer, D-I3).

**F-39 Einstellungen je Bereich (ADM).** Staffel (F-31), Eskalationstage (F-32), `sifaInKopie`, SIF-Empfänger („alle aktiven“ oder Auswahl ≥ 1), ADM-Empfänger („alle aktiven“ oder Auswahl ≥ 1). VER sind immer alle aktiven VER des Bereichs – Zuständigkeit folgt der Bereichsverantwortung, nicht einer Mail-Einstellung. „Auf Standard zurücksetzen“ speichert die Standardwerte. Wirkung ab dem nächsten Lauf. Jede Änderung erzeugt `erinnerung_einstellung_gespeichert` (F-42). SIF sieht die Einstellungen aller Bereiche, VER die seiner Bereiche lesend in „Benachrichtigungen“.

**F-40 Abmeldung.**
- Jede Person kann **ihre** abbestellbare Mailart (`pruefer_woche` bzw. `ma_hinweis`) je Organisation ab- und wieder anbestellen: angemeldet unter `/einstellungen/benachrichtigungen` oder ohne Anmeldung über den Link in der Mail.
- Link-Token: HMAC-SHA256 über (Organisation, Benutzer, Art) mit `MAIL_ABMELDE_SECRET`, base64url, ohne Ablauf, ohne E-Mail-Adresse. `GET /abmelden?t=` zeigt nur eine Bestätigungsseite (Link-Scanner ändern nichts); geändert wird nur per POST (Formular oder One-Click `POST /api/mail/abmelden?t=`). Ungültiges Token → „Dieser Link ist nicht gültig.“
- `frist_digest` ist **nicht abbestellbar**. Begründung: § 3 Abs. 6 und § 14 BetrSichV verpflichten den Arbeitgeber, Prüffristen festzulegen und einzuhalten; überträgt er Aufgaben auf Bereichsverantwortliche (§ 13 Abs. 2 ArbSchG), muss er deren Erfüllung organisieren und überwachen. Die Erinnerung mit Eskalation ist diese Organisationsmaßnahme. Eine persönliche Abmeldung würde sie unbemerkt aushebeln; Empfänger ändert deshalb nur der ADM, und jede Änderung ist protokolliert (F-39). Prüfer-Übersicht und MA-Hinweis sind Service: Die Pflicht liegt beim Betrieb, und die Information steht in der App bzw. am QR-Code.
- Abmeldungen sind kein Ereignis (persönliche Einstellung); gespeichert werden Art, Status und Zeitpunkt. Wirkung ab dem nächsten Lauf.

**F-41 Versandprotokoll (R-24, R-45).**
- Je Mail ein Versand-Datensatz: Organisation, Lauf, Datum, Art, Empfänger (Benutzer-ID), Status, Versuche, Anbieter-ID, Fehlercode, Anzahl Posten, Zeitpunkte. **Nicht gespeichert:** Betreff, Mailtext, E-Mail-Adresse.
- Je Posten: Schlüssel, Art, Stufe, Gerät, Prüfart, Bereich, Bezugsdatum, Rolle, Empfänger. Posten sind unveränderlich (nur INSERT). Beim Versand darf sich nur der Status vorwärts bewegen: `vorbereitet` → `versendet` | `fehler` | `vorschau`; `versendet` → `zugestellt` | `bounce` | `beschwerde`; `zugestellt` → `bounce` | `beschwerde`. Kein Löschen.
- MA-Hinweise: nach 90 Tagen entfernt ein täglicher Job den Empfänger aus Versand und Posten (wie F-27), weil sonst dauerhaft festgehalten wäre, wer welches Gerät wann hatte. Danach kann ein unveränderter Zustand einen erneuten Hinweis auslösen (gewollt).
- Ansicht `/erinnerungen/protokoll` für ADM und SIF: Filter Zeitraum (Default letzte 30 Tage), Status (einzeln oder „Probleme“ = `fehler`, `bounce`, `beschwerde`), Art, Bereich; 50 je Seite, neueste zuerst. Je Mail: Datum, Art, Empfänger (Name, Rolle), Status mit Text, Versuche, Anzahl Posten; aufklappbar die Posten (Gerät, Prüfart, Stufe, fällig am, Rolle; bei `inSumme` Kennzeichen „in Summe genannt“ – noch nicht umgesetzt, Backlog §8.0 R-I3-1). Oben „Letzter Lauf: {Datum}, {Status}“, bei `teilweise` als Warnung „Teilweise – wird fortgesetzt.“
- MA-Hinweise erscheinen nur als Zeile „Mitarbeiter/in“ ohne Posten und ohne Gerät; den Namen zeigt die Zeile nur bei einem Problem-Status (damit der ADM die Adresse korrigieren kann). Keine Filter, Sortierung, Suche oder Zählung nach Person (R-45). Kein Export in I3.
- VER, PRF, MA haben keine Protokollansicht.

**F-42 Ereignisse I3 (R-24).**

| Typ | geraetId | daten |
|---|---|---|
| `erinnerung_einstellung_gespeichert` | null | `bereichId`, `bereich`, `alt` (Einstellung oder null = Standard), `neu` |

Versand, Posten, Läufe und Abmeldungen erzeugen kein Ereignis (eigenes Protokoll bzw. persönliche Einstellung). Ergänzt in I4a (F-56) und I4b (F-65).

**F-43 Service-Zugriff ohne Benutzer (Erweiterung F-8, Q-54).** Lauf, One-Click-Abmeldung und Webhook haben keine Benutzersitzung. Sie verwenden den Service-Role-Schlüssel ausschließlich in `src/server/supabase/system.ts`, importiert nur vom System-Repository; jede Abfrage filtert ausdrücklich nach `organisation_id`; Schreiben nur in die I3-Tabellen (über RPCs, die nur `service_role` ausführen darf). Fachdaten aus Benutzeraktionen laufen weiter nur über den Benutzer-Client (RLS).

## 3d. Fachregeln Inkrement I3K – Kompakte Mitarbeiter-Ansicht

Umfang: Darstellung in „Meine Geräte“, Gerätesuche MA und öffentlicher QR-Seite; eine reine Domänenfunktion für die drei Aussagen; zwei abgeleitete Felder im Status-Kern. **Unverändert:** Rechte-Matrix, RLS, RPCs, Migrationen, Datensparsamkeit (F-27), Nutzbarkeit F-21, Übernahmeregeln F-23, Büro-Ansichten, Mails. Grundlage: Entscheidungen Max 25.11.2026, Recherche `docs/research/infobedarf-mitarbeiter.md`. Alle Regeln aus §3 bis §3c gelten weiter.

**F-44 Grundsatz und Geltung (P-11).**
- Ein Mitarbeiter braucht je Gerät genau drei Aussagen: **Hat es offene Mängel? Ist es verwendbar? Ist es aktuell geprüft?** Mehr nicht. Keine Prüfartliste, keine Frist in Monaten, keine Quelle, keine Stufe, keine Fundstelle, keine Herkunft des Prüfdatums, kein „bald fällig“ als Warnung, kein Text „Frist über GBU festlegen“.
- Gilt für: `/meine-geraete` (beide Abschnitte), `/meine-geraete/suchen` (Treffer) und `/g/[token]` (alle Betrachter: anonym, MA, andere Rollen). Zur Identifikation bleiben Bezeichnung, Inventarnummer, Prüfplakette (Erkennungszeichen, zeigt den Termin der Aussage 3), auf der QR-Seite zusätzlich Betrieb und „Stand“. Die Aktionen (Übernehmen, Zurückgeben, Mangel melden, Anmelden …, Geräteakte öffnen) bleiben nach F-23, F-24, F-26 unverändert.
- „Geprüft bis {Datum}“ ist ein Fälligkeitsdatum ohne Fristwert und braucht in diesen Ansichten keine Quelle und Stufe (§1). In Büro-Ansichten bleiben Fristwert, Quelle und Stufe Pflicht – nicht verhandelbar.
- Nicht geändert werden: welche Daten der Server liefert (`GeraetStatusKern` behält `pruefarten` mit Frist für die Büro-nahe Nutzung und den eingeklappten Nachweis), wer was sehen darf, RLS und `geraet_oeffentlich`.

**F-45 Die drei Aussagen (Domänenfunktion `kompaktAussagen`, rein und deterministisch).** Eingabe ist der Status-Kern nach F-21 (über **alle** Prüfarten und **alle** offenen Mängel, unabhängig vom Betrachter).
1. **Mängel** – offen = Status `offen` oder `in_bearbeitung`: keiner → `keine` („Keine offenen Mängel“); mindestens ein gefährlicher → `gefaehrlich` („Gefährlicher Mangel gemeldet“, bei n > 1 „· {n} Mängel offen“); sonst → `offen` („1 Mangel gemeldet“ / „{n} Mängel gemeldet“). Nie eine Beschreibung, nie ein Melder.
2. **Verwendbar** – genau die Nutzbarkeit nach F-21 (keine neue Regel): `verwendbar` → „Verwendbar“ mit dem Satz „Vor Benutzung auf sichtbare Schäden prüfen.“ (§ 4 Abs. 5 BetrSichV, Q-64); `unklar` → „Vor Nutzung Verantwortlichen fragen“; `nicht_verwenden` → „Nicht verwenden“ mit Kurzgrund (erste zutreffende Regel): Betriebsstatus ≠ `in_betrieb` → „Außer Betrieb“; gefährlicher Mangel → „Gefährlicher Mangel gemeldet“; Prüfaussage `ueberfaellig` → „Prüfung überfällig“; Prüfaussage `vor_nutzung_pruefen` mit Grund `nicht_bestanden` → „Letzte Prüfung nicht bestanden“, mit Grund `anlass` → „Muss vor der Nutzung geprüft werden“. „Nicht verwenden“ steht immer zuerst (F-21).
3. **Geprüft** – über alle Prüfarten, erste zutreffende Regel:
   a. Mindestens eine Prüfart mit `faelligAm` < heute (Status `ueberfaellig` oder `vor_nutzung_pruefen` mit Grund `ausser_betrieb`) → `ueberfaellig` mit `seit` = frühestes überschrittenes `faelligAm` („Prüfung überfällig seit {TT.MM.JJJJ}“).
   b. Mindestens eine Prüfart `vor_nutzung_pruefen` mit Grund `anlass` oder `nicht_bestanden` → `vor_nutzung_pruefen` („Prüfung vor der Nutzung nötig“ bzw. „Letzte Prüfung nicht bestanden“); `nicht_bestanden` hat Vorrang vor `anlass`.
   c. Mindestens eine Prüfart `unbekannt` → `unbekannt` („Prüfdatum unbekannt“).
   d. Mindestens eine Prüfart `gbu` oder Gerät ohne Prüfart → `nicht_festgelegt` („Prüftermin noch nicht festgelegt“).
   e. Sonst (alle `ok` oder `bald_faellig`) → `geprueft_bis` mit `datum` = `naechsteFaelligkeit` („Geprüft bis {TT.MM.JJJJ}“). `bald_faellig` erzeugt keinen Warnhinweis.
- Die Aussagen sind unabhängig voneinander: Ein gefährlicher Mangel ändert nicht die Prüfaussage; eine überfällige Prüfung nicht die Mängelaussage. Der Kurzgrund bei „Nicht verwenden“ verweist auf die Aussage, die den Ausschlag gibt.
- Zustand nie nur über Farbe: jede Aussage mit Symbol und Text (F-21, ASR A1.3, WCAG 1.4.1).

**F-46 Meine Geräte und Gerätesuche (MA).** Je Gerät eine Karte: Prüfplakette, Bezeichnung, Inventarnummer (Suche zusätzlich Bereich, wie bisher), Halter-Zeile wie bisher („Ihnen zugeordnet“, „Von Ihnen übernommen seit …“, „Wird von einer anderen Person genutzt“, „Frei“ – F-27 unverändert), die drei Aussagen in der Reihenfolge Verwendbar · Geprüft · Mängel, darunter die Aktionen. Die aufklappbare Liste „Prüfungen (n)“ entfällt. Sortierung und Sammelmeldung „{n} Geräte nicht verwenden“ bleiben.

**F-47 Öffentliche QR-Seite (ersetzt die Darstellung in F-24, Datenumfang und Kopfzeilen von F-24 bleiben).**
- Reihenfolge: „Verwendbar“-Aussage groß (bei „Nicht verwenden“ als Band vor allem anderen), Kennung (Bezeichnung, Inventarnummer, Betrieb, Prüfplakette), „Geprüft“- und „Mängel“-Aussage, Aktionen, eingeklappter Bereich, Fuß mit „Stand“.
- Mängelaussage auch für anonyme Betrachter: Anzahl offener Mängel und ob ein gefährlicher dabei ist, ohne Beschreibung (Q-61). Die Daten liefert `geraet_oeffentlich` schon heute (`offene_maengel` mit Schwere); neu ist nur die Anzeige.
- Eingeklappter Bereich „Nachweis der letzten Prüfung“ (`<details>`, standardmäßig zu; bei Kategorie `wechselnd` mit dieser Beschriftung, sonst „Prüfnachweis“): je Prüfart Bezeichnung, letzte Prüfung (Datum) und Ergebnis des neuesten Nachweises, Prüfername wie bisher (Q-63). **Ohne** Frist, Quelle, Stufe, Fundstelle, Herkunft, Status je Prüfart. Grund: § 14 Abs. 7 S. 4 BetrSichV verlangt bei wechselnden Einsatzorten einen Nachweis über die letzte Prüfung am Einsatzort (R-03, Must, Q-62).
- Hersteller und Typ stehen nur noch im eingeklappten Bereich.
- Seitentitel (Metadaten) unverändert „{Bezeichnung} – {Nutzbarkeit kurz}“.

**F-48 Übernahme bei unbekanntem Prüfdatum (bestätigt Q-30; Entscheidung Max 25.11.2026).**
- Gesamtstatus `unbekannt` oder `gbu` sperrt die Übernahme **nicht** (Nutzbarkeit `unklar`). Vor „Gerät übernehmen“ steht der Hinweis „Prüfdatum unbekannt. Vor der Nutzung beim Verantwortlichen nachfragen.“ (bei `gbu`: „Prüftermin noch nicht festgelegt. Vor der Nutzung beim Verantwortlichen nachfragen.“). Die Empfehlung der Recherche (unbekannt wie „nicht verwenden“) ist damit abgelehnt; die Sifa prüft das im Pilot (O-1, Q-65).
- „Nicht verwenden“ sperrt weiter (F-23, Q-29), in App und Datenbank.
- Code-Stand 01.12.2026 (geprüft): Die Übernahme ist bei unbekanntem Prüfdatum **nicht** gesperrt – `uebernahmeHinweis()` in `src/domain/nutzung.ts` blockiert nur `nicht_wechselnd`, `ausser_betrieb`, `nicht_verwenden`; `app.geraet_nicht_verwenden()` (Migration I3M) prüft nur Betriebsstatus, gefährliche Mängel, offene Anlässe, abgelaufene Fristen und `nicht_bestanden`, nicht `letzte_pruefung is null`. Ein Paket zum Lockern entfällt; I3K sichert den Stand mit Regressionstests (Backlog BE-29).

## 3e. Fachregeln Inkrement I4a – Excel/CSV-Import

Umfang: Upload `.xlsx`/`.csv`, Spaltenzuordnung mit Vorschlag, Vorgaben und Werte je Zeile, Vorschau mit Validierung und Dublettenprüfung, Bestätigung mit abwählbaren Zeilen, atomare Übernahme, Protokoll und Ereignisse, Demo-Beispieldatei. **Nicht in I4a:** Export (R-25), Aufbewahrungs-Nachfrist, Ausmustern, Stammdaten bearbeiten (bleiben I4), Import von Nachweisen/PDFs, Mängeln, Anlässen, Prüfer-Zuweisungen, Zuordnungen, Fristen; Import aus Prüfgeräte-Software (I6); Bearbeiten einzelner Zellen in der Vorschau; Rücknahme eines Imports (Q-76). Alle Regeln aus §3 bis §3d gelten weiter.

**F-49 Rechte und Umfang.** Neue Aktion `geraet.importieren`: ADM für alle Bereiche, VER nur für eigene Bereiche (wie `geraet.anlegen`); SIF, PRF, MA nicht (Q-73). Ein Import legt nur Geräte mit Prüfarten an – genau das, was „Gerät anlegen“ (US-03, `geraetAnlegenSchema`) kann, plus die Datumsherkunft `import`. Jede Zeile der Datei ist ein Gerät.

**F-50 Datei lesen.**
- Formate: `.xlsx` (Office Open XML) und `.csv`. `.xls`, `.ods`, `.numbers` → „Bitte als .xlsx oder .csv speichern.“ Erkennung über Endung **und** Inhalt (xlsx: ZIP-Signatur `PK\x03\x04`; csv: kein Nullbyte in den ersten 8 KB).
- Grenzen: Datei ≤ 5 MB (`IMPORT_MAX_BYTES`); xlsx entpackt ≤ 50 MB (`IMPORT_MAX_ENTPACKT_BYTES`, geprüft im ZIP-Zentralverzeichnis **vor** dem Entpacken, Schutz vor ZIP-Bomben); ≤ 500 Datenzeilen (`IMPORT_MAX_ZEILEN`, Q-70); ≤ 50 Spalten; Zelle ≤ 500 Zeichen (länger → gekürzt mit Warnung). Mehr Zeilen → Fehler „Die Datei hat {n} Zeilen. Höchstens 500 je Import – bitte aufteilen.“ (kein stilles Abschneiden).
- xlsx: Blattwahl (Default erstes sichtbares Blatt), nur zwischengespeicherte Zellwerte (keine Formelauswertung), Datumszellen → `YYYY-MM-DD`, Zahlen ohne Tausendertrennzeichen, verbundene Zellen nur im ersten Feld. Bibliothek: `read-excel-file` (Q-67).
- csv: Zeichensatz UTF-8 (mit oder ohne BOM), sonst Windows-1252 (Excel „CSV (Trennzeichen-getrennt)“); Trennzeichen automatisch `;`, `,` oder Tab (häufigstes in der Kopfzeile außerhalb von Anführungszeichen); Anführungszeichen nach RFC 4180. Eigener Parser in der Domäne, keine Bibliothek.
- Kopfzeile: Default die erste nicht leere Zeile, wählbar 1–20. Leere Kopfzellen → „Spalte {Buchstabe}“. Komplett leere Zeilen werden übersprungen; die Zeilennummer der Datei bleibt erhalten (Meldungen nennen „Zeile {n}“ wie in Excel).
- Die **Originaldatei wird nicht gespeichert** – weder in Storage noch in der Datenbank noch in Logs. Gespeichert werden nur Dateiname (≤ 200 Zeichen, ohne Pfad), Typ, Größe und SHA-256 im Import-Protokoll (F-56).
- Die gelesene Tabelle geht an den Browser (für Zuordnung und Vorschau) und mit jeder weiteren Aktion zurück. Der Server signiert sie (HMAC-SHA256, `IMPORT_SIGNATUR_SECRET`, Q-75) und prüft die Signatur bei jedem Schritt; eine veränderte Tabelle wird abgelehnt („Die Importdaten wurden verändert. Bitte Datei neu hochladen.“). Alles wird bei jedem Schritt vollständig neu validiert.

**F-51 Spaltenzuordnung.**
- Zielfelder: Bezeichnung (Pflicht), Inventarnummer, Seriennummer, Hersteller, Typ, Baujahr, Bereich, Kategorie, Gerätegruppe, Prüfart, Letzte Prüfung, Herstellerfrist (Monate), Quelle der Herstellerfrist. Je Zielfeld höchstens eine Spalte; eine Spalte höchstens einem Zielfeld; nicht zugeordnete Spalten werden ignoriert (Vorschau nennt sie).
- Automatischer Vorschlag über Spaltennamen: Kopf normalisiert (klein, Umlaute → ae/oe/ue, ß → ss, Satzzeichen und Leerraum entfernt) und mit einer festen Synonymliste je Zielfeld verglichen (exakt vor „beginnt mit“; bei Gleichstand die linke Spalte). Beispiele: „Inv.-Nr.“, „Inventar-Nr“ → Inventarnummer; „Fabriknummer“, „S/N“ → Seriennummer; „geprüft am“, „Prüfdatum“, „letzte Prüfung“ → Letzte Prüfung; „Abteilung“, „Bereich“ → Bereich. Mehrdeutige Köpfe wie „Name“, „Nr.“, „ID“ werden **nicht** vorgeschlagen.
- **Herstellerfrist wird nie automatisch zugeordnet** (F-55, Q-69). Spalten wie „Prüfintervall“ zeigt die Vorschau als „nicht übernommen“.
- Die Person kann jeden Vorschlag ändern. Ohne zugeordnete Bezeichnung keine Vorschau.

**F-52 Vorgaben und Werte je Zeile.**
- **Bereich, Kategorie, Gerätegruppe** je Zeile aus der Spalte oder als **Vorgabe für alle**; Spaltenwert vor Vorgabe. Zusätzlich je Zeile in der Vorschau überschreibbar (Auswahlfeld) – das ist die einzige Bearbeitung in der Vorschau.
- Bereich: Abgleich des Zellwerts mit den Bereichsnamen der Organisation (normalisiert, exakt). Wählbar und gültig sind nur Bereiche, in denen die Person anlegen darf (VER: eigene). Unbekannter Name → Fehler „Bereich ‚{x}‘ gibt es nicht“; fremder Bereich bei VER → Fehler „Bereich ‚{x}‘ gehört nicht zu Ihren Bereichen“.
- Kategorie: `personenbezogen` | `ortsgebunden` | `wechselnd` oder Synonyme („PSA“, „persönlich“ → personenbezogen; „fest“, „stationär“, „ortsfest“ → ortsgebunden; „mobil“, „Pool“, „wechselnd“, „ortsveränderlich“ → wechselnd). Sonst Fehler.
- Gerätegruppe: Abgleich mit Schlüssel oder Label der Katalog-Gerätegruppen (`listeGeraetegruppen`, auch Entwürfe – wie „Gerät anlegen“), normalisiert, exakt; sonst „Sonstiges (ohne Katalogeintrag)“ mit Hinweis. Kein unscharfer Abgleich in I4a (das ist Aufgabe von I4b).
- Prüfarten je Gerät: Gerätegruppe aus dem Katalog → alle Prüfarten der Gruppe (wie „Gerät anlegen“ vorausgewählt). „Sonstiges“ → eine freie Prüfart mit der Bezeichnung aus der Spalte „Prüfart“, sonst aus der Vorgabe „Bezeichnung der Prüfart“ (Default „Wiederkehrende Prüfung“); fehlt beides → Fehler.
- **Letzte Prüfung** gilt für genau eine Prüfart: bei einer Katalog-Gruppe mit mehreren Prüfarten für die erste in Katalogreihenfolge (die Vorschau zeigt „Datum gilt für: {Prüfart}“); alle übrigen Prüfarten erhalten „Prüfdatum unbekannt“ (Q-71). Erkannte Formate: Datumszelle (xlsx), `TT.MM.JJJJ`, `T.M.JJJJ`, `JJJJ-MM-TT`, Excel-Seriennummer (1900-System, 1–100 000), `TT.MM.JJ` (→ 20JJ, mit Warnung, Q-74). **Nur Monat/Jahr** (z. B. „03/2025“, „März 2025“), Freitext („ca. 2023“, „siehe Ordner“), Datum in der Zukunft oder vor 1950 → **kein Datum** (Prüfdatum unbekannt) mit Warnung bzw. Fehler – nie schätzen (§1).
- Baujahr 1950–2100, sonst Fehler; Inventarnummer ≤ 60, Seriennummer/Hersteller/Typ ≤ 120, Bezeichnung 2–120 Zeichen (Regeln aus `geraetAnlegenSchema`). Leere Zellen = nicht angegeben. Einsatzort wird nicht importiert (wie Bereich, F-1); ändern über die Geräteakte.

**F-53 Validierung und Dubletten.**
- Je Zeile Status `fehler` (nicht importierbar, nicht wählbar), `warnung` (importierbar, standardmäßig abgewählt) oder `bereit` (standardmäßig gewählt); jede Meldung nennt Zeile, Feld und Grund in einem Satz.
- Fehler: Pflichtfeld fehlt (Bezeichnung, Kategorie, Bereich, mindestens eine Prüfart), ungültiger Wert (F-52), Inventarnummer im Betrieb vorhanden, Inventarnummer doppelt in der Datei (die zweite und jede weitere Zeile; die erste bleibt gültig), Herstellerfrist ohne Quelle oder außerhalb 1–120.
- Warnungen: Seriennummer im Betrieb vorhanden oder doppelt in der Datei (Q-72), Datum zweistellig, Datum verworfen (nur Monat, Freitext), Zelle gekürzt, Gerätegruppe nicht erkannt („Sonstiges“).
- Vergleich für Dubletten: Wert getrimmt, Kleinschreibung, innerer Leerraum und Bindestriche entfernt (`normalisiereNummer`); Inventarnummer und Seriennummer jeweils über **alle** Geräte der Organisation, auch in Bereichen, die ein VER nicht sieht. Dafür liefert der Server nur, **ob** ein Wert existiert, und die Geräte-ID nur, wenn das Gerät im Geltungsbereich liegt (dann Link „Vorhandenes Gerät öffnen“); sonst „in einem anderen Bereich vorhanden“ (Supabase: RPC `import_dubletten`, F-56).
- Die Prüfung läuft beim Erstellen der Vorschau und bei der Übernahme erneut (Bestand kann sich dazwischen ändern).

**F-54 Vorschau und Bestätigung.**
- Vorschau je Zeile: Auswahl (Checkbox), Zeilennummer, Status, Bezeichnung, Inventarnummer, Bereich, Kategorie, Gerätegruppe, Prüfarten mit „Letzte Prüfung {Datum} (Import)“ bzw. „Prüfdatum unbekannt“, Meldungen. Oben Zähler „{n} bereit · {m} mit Warnung · {k} mit Fehler“ und Filter nach Status.
- **Nichts wird ohne Bestätigung gespeichert.** Knopf „{n} Geräte anlegen“ (n = gewählte Zeilen ohne Fehler, ≥ 1). Vor dem Absenden ein Satz: „Fristen werden danach wie bei ‚Gerät anlegen‘ vorgeschlagen und müssen freigegeben werden.“
- Übernahme ist **atomar**: alle gewählten Zeilen oder keine. Scheitert die Neuprüfung (z. B. Inventarnummer inzwischen angelegt), wird nichts gespeichert und die Vorschau mit den neuen Fehlern gezeigt.
- Nach Erfolg: Weiterleitung auf das Protokoll `/import/{id}` mit Liste der angelegten Geräte (Link je Gerät) und dem Hinweis, als Nächstes Fristen freizugeben.
- Je Gerät entsteht ein Token (F-24) wie beim Anlegen; Etiketten druckt man danach über `/etiketten` (Filter Bereich/Kategorie).

**F-55 Herkunft und Fristen (nicht verhandelbar).**
- Importierte letzte Prüfdaten speichern die Herkunft `import` („Import aus Datei“). Die Herkunft erscheint in der Geräteakte, im Verlauf und später im Export; für den Status zählt das Datum wie ein Prüfbericht. Kein Datum → `unbekannt`.
- **Fristen entstehen nur auf dem bestehenden Weg:** Vorschlag aus freigegebenem Katalogeintrag oder Herstellerangabe nach F-2/F-3 und Freigabe durch SIF/VER nach F-4, sonst „Frist über GBU festlegen“. Ein Import setzt nie `frist_*`.
- Eine Frist-/Intervall-Spalte der Datei wird **nur** übernommen, wenn die Person sie ausdrücklich dem Feld „Herstellerfrist (Monate)“ zuordnet, für diesen Import bestätigt „Diese Spalte enthält Angaben des Herstellers (z. B. aus der Betriebsanleitung)“ und eine Quelle angibt (Spalte „Quelle der Herstellerfrist“ oder Vorgabetext, ≥ 3 Zeichen). Gespeichert als `herstellerfristMonate` + `herstellerfristQuelle` = „{Quelle} (Import {Dateiname})“; wirksam wird sie erst über den Vorschlag `hersteller` und eine Freigabe (F-3, F-4). Eine GBU-Frist ist per Import **nicht** möglich (F-4 verlangt Freigabe mit Begründung durch SIF/VER; ADM darf nicht freigeben) – Q-69.

**F-56 Protokoll und Ereignisse (R-24).**
- Je Import ein Datensatz `geraet_import`: Organisation, Quelle (`datei`; ab I4b `ki_tabelle`, `ki_dokument`), Dateiname, Typ, Größe, SHA-256, Zeilen gesamt, angelegt, erstellt von (ID, Name), Zeitpunkt; ab I4b Modell. Unveränderlich, kein Löschen. Jedes angelegte Gerät trägt `import_id`.
- Ereignisse (Supabase per Trigger, Demo durch den Dienst):

  | Typ | geraetId | daten |
  |---|---|---|
  | `geraete_importiert` (neu) | null | `importId`, `quelle`, `dateiname`, `zeilenGesamt`, `angelegt`, `bereichIds` |
  | `geraet_angelegt` (erweitert) | ✓ | wie bisher + `importId` (nur bei Import) |

- Sicht: ADM alle Importe der Organisation; VER nur eigene Importe; Geräte-Verlauf zeigt „Gerät angelegt (Import vom {Datum})“ für alle mit `verlauf.lesen`. SIF, PRF, MA kein Import-Protokoll.

**F-57 Demo-Modus.** Import vollständig ohne Supabase: In-Memory-Repository legt Geräte, Prüfarten, Tokens, Protokoll und Ereignisse an; Dubletten gegen die Demo-Geräte. Zusätzlich Knopf „Beispieldatei verwenden“ (nur Demo): eine eingebaute CSV mit typischen Fällen (gültige Zeilen, Inventarnummer L-003 schon vorhanden, Dublette in der Datei, fehlende Bezeichnung, Datum in der Zukunft, „03/2025“, unbekannter Bereich, Kategorie-Synonyme, Gerätegruppen „Leiter“/„Feuerlöscher“, Spalte „Prüfintervall“, Spalte „Verantwortlicher“ mit fiktivem Namen für I4b). Signatur im Demo-Modus mit festem Entwicklungsschlüssel.

## 3f. Fachregeln Inkrement I4b – KI-Import (optional)

Umfang: KI-Vorschläge für Excel/CSV mit unklarer Struktur (Spaltenzuordnung), PDF mit Textebene (Inventarlisten, Prüfberichte) und Foto eines Typenschilds; alles läuft in **dieselbe** Vorschau und Bestätigung wie I4a (F-54). Admin-Schalter mit Zustimmung, Grenzen, Fake-Adapter für Demo. **Nicht in I4b:** KI für Nachweise oder Fristen, gescannte PDFs ohne Textebene, mehrere Fotos je Gerät, KI-Chat, Sammelupload für Prüfdienstleister (I6). Alle Regeln aus §3 bis §3e gelten weiter.

**F-58 Verfügbarkeit (P-12).**
- KI-Modus (`kiModus()`): Demo-Modus → `fake` (immer, ohne Schlüssel); Supabase-Modus mit `ANTHROPIC_API_KEY` → `claude`; sonst `null`.
- KI-Funktionen sind **sichtbar und nutzbar** nur, wenn `kiModus() ≠ null` **und** der Admin des Betriebs den KI-Import eingeschaltet hat (Einstellung je Organisation, **Default aus**, auch im Demo-Modus). Ist eines nicht erfüllt, sieht niemand – auch kein Admin außer der Einstellungsseite bei `kiModus() ≠ null` – KI-Knöpfe, -Hinweise oder -Seiten; Server-Actions lehnen ab. Der Excel/CSV-Import funktioniert immer.
- Einschalten (Recht `ki.einstellen`, nur ADM): Seite `/admin/ki` zeigt den Zustimmungstext (`KI_ZUSTIMMUNG_TEXT`, Version `KI_ZUSTIMMUNG_VERSION`) mit Pflicht-Checkbox „Ich habe das gelesen und schalte den KI-Import für {Betrieb} ein.“ Inhalt: welcher Anbieter (Anthropic) und welches Modell, welche Daten übertragen werden (Spaltenköpfe und bis zu 5 Beispielzeilen, PDF-Text, Typenschild-Foto – jeweils nach Namensentfernung), dass Fotos Namen nicht sicher ausschließen (F-61), Verarbeitung außerhalb der EU möglich (G-7), keine Speicherung der Datei in Readyloop, Grenzen (F-63), dass die KI nur Vorschläge macht. Ausschalten ohne Checkbox, jederzeit.
- Jede Änderung erzeugt `ki_import_eingestellt` (F-65). Nutzen dürfen den KI-Import alle mit `geraet.importieren` (ADM, VER).

**F-59 Adapter und Modell (R-43, nicht verhandelbar).**
- KI nur serverseitig hinter dem Interface `KiAdapter` (`src/server/ki/types.ts`); Implementierungen `claude` (über `@anthropic-ai/sdk`, schon installiert) und `fake` (deterministisch). Kein Import von `@anthropic-ai/sdk` außerhalb `src/server/ki/claude.ts` (statischer Test). Der Browser spricht nie mit dem Anbieter; `ANTHROPIC_API_KEY` nur serverseitig.
- Modell per `KI_MODELL`, Default `claude-sonnet-5-5` (Q-83). Je Aufruf feste Obergrenze für Ausgabe-Token (8 000) und Zeit (45 s, Route `maxDuration` 60 s); strukturierte Ausgabe über ein erzwungenes Werkzeug mit JSON-Schema, Antwort wird zusätzlich mit Zod geprüft. Systemanweisung (deutsch): nur extrahieren, was im Dokument steht; keine Fristen, Intervalle, Vorschriften oder Empfehlungen; keine Personennamen ausgeben; Gerätegruppe nur aus der mitgegebenen Liste; Datum nur mit wörtlichem Zitat.
- Fehler (Zeitüberschreitung, Anbieterfehler, Rate-Limit, ungültige Antwort) → Meldung „Der KI-Vorschlag ist gerade nicht verfügbar. Sie können die Datei ohne KI importieren.“; kein automatischer Wiederholversuch, der Aufruf zählt für das Tageslimit.

**F-60 Quellen und Ablauf.**
1. **Excel/CSV mit unklarer Struktur:** Die Datei wird wie in I4a gelesen (F-50). Knopf „Spalten mit KI zuordnen“: An die KI gehen nur Spaltenköpfe und bis zu 5 Beispielzeilen nach Namensentfernung (F-61); sie schlägt je Zielfeld eine Spalte mit Konfidenz und ggf. eine andere Kopfzeile vor. **Die Werte kommen weiter deterministisch aus der Datei** (Herkunft letzte Prüfung `import`). Herstellerfrist ist kein Zielfeld für die KI. Quelle im Protokoll `ki_tabelle`.
2. **PDF (Inventarliste, Prüfbericht):** nur PDFs mit Textebene, ≤ 10 MB, ≤ 20 Seiten. Der Server zieht den Text heraus (Bibliothek `unpdf`, Q-77), entfernt Namen (F-61) und sendet **nur den Text**, nie die PDF-Datei. Ohne verwertbare Textebene (im Mittel < 50 Zeichen je Seite) → „Dieses PDF enthält keinen lesbaren Text (Scan). Bitte als Excel importieren oder das Typenschild fotografieren.“ Die KI liefert Geräte-Vorschläge (höchstens 200). Quelle `ki_dokument`.
3. **Foto eines Typenschilds:** JPEG/PNG/WebP, im Browser vor dem Upload auf höchstens 1 568 px lange Kante verkleinert und als JPEG (Qualität 0,85) gesendet, danach ≤ 5 MB. Pflicht-Checkbox je Upload (F-61). Ergebnis: genau ein Geräte-Vorschlag. Quelle `ki_dokument`.
- Aus Vorschlägen (2, 3) baut der Server eine signierte Tabelle mit festen Spalten (= Zielfelder) und Zuordnung 1:1; danach Vorgaben, Vorschau und Bestätigung exakt wie I4a. Jede KI-Zeile zeigt in der Vorschau „KI-Vorschlag“ und ist standardmäßig **abgewählt** (Mensch wählt bewusst aus).

**F-61 Keine Personennamen an die KI (R-43, CLAUDE.md, nicht verhandelbar).**
- **Tabellen und PDF-Text** – vor jedem Aufruf, in dieser Reihenfolge: (a) Spalten entfernen, deren Kopf auf Personen deutet (Name, Mitarbeiter, Verantwortlich, Prüfer, Benutzer, Nutzer, Inhaber, Ansprechpartner, Bearbeiter, zugeordnet, ausgegeben an, Unterschrift, E-Mail, Telefon, Mobil); (b) in allen übrigen Werten bzw. im Text **bekannte Namen** der Organisation ersetzen durch „[Name]“ – Anzeigenamen aller Mitgliedschaften (auch inaktive) und alle Prüfernamen aus Nachweisen, jeweils als „Vorname Nachname“ und „Nachname, Vorname“, ohne Groß-/Kleinschreibung, an Wortgrenzen; (c) Text hinter Personen-Bezeichnern bis Zeilenende ersetzen („Prüfer:“, „Prüfer/in“, „geprüft von“, „Sachkundige(r)“, „befähigte Person“, „Name:“, „Unterschrift“, „Ansprechpartner“, „Bearbeiter“, „erstellt von“, „verantwortlich“); (d) E-Mail-Adressen und Telefonnummern ersetzen. Die Vorschau zeigt „{n} Spalten und {m} Angaben vor dem KI-Aufruf entfernt“.
- **Fotos** lassen sich nicht zuverlässig bereinigen. Regel (Q-78): nur Fotos eines **Typenschilds**; je Upload Pflicht-Checkbox „Auf dem Foto sind keine Personen und keine Namen zu sehen (nur das Typenschild).“; Hinweis vorher „Fotografieren Sie nur das Typenschild, nicht das ganze Gerät oder Papiere daneben.“; Restrisiko im Zustimmungstext (F-58) und in G-7 benannt. Fotos liefern nie ein Prüfdatum (F-62). **Scans/PDFs ohne Textebene** gehen nicht an die KI (F-60).
- Zusätzlich auf der Ausgabeseite: Enthält ein KI-Feld einen bekannten Namen oder eine E-Mail-Adresse, wird das Feld verworfen und die Zeile erhält die Warnung „Angabe entfernt (Personenbezug)“.
- Kein Logging von Eingaben oder Ausgaben der KI (nur Status, Dauer, Token-Zahlen).

**F-62 Was die KI liefert – und was nicht.**
- Vorschläge nur für Stammdaten: Bezeichnung, Hersteller, Typ, Seriennummer, Inventarnummer, Baujahr, Gerätegruppe (nur Schlüssel aus der mitgegebenen Katalogliste, mit Konfidenz 0–1), letztes Prüfdatum.
- **Keine Fristen, keine Intervalle, keine Herstellerfrist, keine Vorschriften, keine Bewertung** – das Ausgabeschema enthält keine solchen Felder, zusätzliche Felder werden verworfen (Q-82). Fristen entstehen nur nach F-55.
- **Letztes Prüfdatum nur, wenn wörtlich im Dokument:** Die KI muss das Zitat mitliefern; der Server übernimmt das Datum nur, wenn das Zitat (Leerraum normalisiert) im an die KI gesendeten Text vorkommt und sich daraus nach F-52 genau dieses Datum ergibt. Sonst „Prüfdatum unbekannt“. Fotos: nie ein Datum. Herkunft `ki_vorschlag` („KI-Vorschlag aus Dokument, bestätigt“); die Vorschau zeigt das Zitat. Bei Quelle `ki_tabelle` kommt das Datum aus der Datei → Herkunft `import`.
- Gerätegruppe: Konfidenz ≥ 0,8 (`KI_GRUPPE_SCHWELLE`, Q-81) → vorausgewählt mit Kennzeichen „KI-Vorschlag ({Konfidenz} %)“; darunter nur als Hinweis, Feld bleibt „Sonstiges“ bis zur Auswahl. Unbekannter Schlüssel → verworfen.
- Alle Werte durchlaufen dieselbe Validierung und Dublettenprüfung wie I4a (F-52, F-53).

**F-63 Grenzen und Kosten.**
- Je Organisation höchstens 20 KI-Aufrufe je Kalendertag Europe/Berlin (`KI_MAX_AUFRUFE_TAG`, Q-80), atomar reserviert vor dem Aufruf; erreicht → „Das Tageslimit für KI-Vorschläge ist erreicht. Morgen wieder verfügbar; ohne KI importieren geht weiter.“ Die Einstellungsseite zeigt „heute {n} von 20“.
- Eingaben: Spaltenvorschlag ≤ 50 Spalten × 5 Zeilen; PDF ≤ 10 MB, ≤ 20 Seiten, Text ≤ 60 000 Zeichen nach Bereinigung (mehr → Fehler „zu lang, bitte aufteilen“); Foto ≤ 5 MB nach Verkleinerung (vor Verkleinerung ≤ 20 MB, im Browser geprüft). Ausgabe ≤ 8 000 Token, ≤ 200 Geräte.
- Je Aufruf wird ein Zählerdatensatz ohne Personenbezug gespeichert (Organisation, Zeitpunkt, Quelle, Modell, Status, Token ein/aus) – für Limit und Kostenkontrolle; keine Auswertung je Person (R-45).

**F-64 Speicherung der Originaldatei.** Die hochgeladene Datei (Excel, PDF, Foto) wird **nur im Arbeitsspeicher der einen Anfrage** verarbeitet und danach verworfen: kein Storage, keine Datenbank, kein temporäres Verzeichnis, kein Log. Readyloop speichert nur Dateiname, Typ, Größe, SHA-256 und die bestätigten Stammdaten. Was der KI-Anbieter mit den übertragenen (bereinigten) Inhalten tut, regelt der Vertrag mit ihm (G-7; Zero-Data-Retention anfragen).

**F-65 Ereignisse und Protokoll I4b (R-24).**

| Typ | geraetId | daten |
|---|---|---|
| `ki_import_eingestellt` (neu) | null | `aktiv`, `zustimmungVersion`, `modell` |
| `geraete_importiert` (erweitert) | null | wie F-56 + `quelle` ∈ `ki_tabelle`, `ki_dokument`, `modell` |

KI-Aufrufe selbst erzeugen kein Ereignis (Zähler nach F-63); das Import-Protokoll nennt Quelle und Modell.

## 4. User Stories (Must und Should)

Rollen: ADM Admin · SIF Sifa · VER Verantwortlicher · PRF Prüfer · MA Mitarbeiter.

**US-01 Fälligkeitsübersicht (R-16, R-09, P-04, R-23)** – Als VER will ich alle Geräte meiner Bereiche mit Ampel sehen, damit ich keine Frist verpasse.
- G: VER für Lager. W: Geräteliste öffnen. T: nur Geräte aus Lager; je Gerät Gesamtstatus (F-6), nächste Fälligkeit, Prüfplakette.
- G: Liste. W: Filter Bereich = Produktion und Status = überfällig. T: nur passende Geräte; Filter steht in der URL.
- G: SIF oder ADM. W: Liste öffnen. T: alle Bereiche sichtbar.

**US-02 Geräteakte (R-18, R-05, R-04, R-24)** – Als VER will ich je Gerät alle Prüfarten mit Frist, Quelle, Stufe und Verlauf sehen, damit ich bei der BG Auskunft geben kann.
- G: Gerät mit zwei Prüfarten. W: Detail öffnen. T: je Prüfart Status, fällig am, Frist in Monaten, Quelle (Katalog/Hersteller/GBU), Stufe A–D mit Erläuterung, Fundstelle, Freigabe (Name, Datum) oder „nicht freigegeben“.
- G: Prüfart mit Katalogentwurf. W: Detail öffnen. T: Entwurf ist als „Entwurf – nicht fachlich freigegeben“ gekennzeichnet und erzeugt keinen Status außer `gbu`.
- G: Gerät. W: Detail öffnen. T: Verlauf zeigt Ereignisse und Nachweise absteigend nach Zeit.

**US-03 Gerät anlegen (R-18, R-19, R-05, R-22)** – Als VER will ich ein Gerät mit Prüfarten anlegen, damit seine Fristen überwacht werden.
- G: VER Lager. W: Gerät in Bereich Lager mit Gruppe „Regal“ anlegen. T: Prüfarten der Gruppe aus dem Katalog vorbelegt, abwählbar; freie Prüfart ergänzbar.
- G: Formular. W: letzte Prüfung leer. T: Herkunft wird `unbekannt`; ein Datum ohne Herkunft `pruefbericht` oder `plakette` wird abgelehnt.
- G: VER Lager. W: Bereich Produktion wählen. T: Bereich nicht auswählbar; serverseitig abgelehnt.
- G: Speichern erfolgreich. T: Ereignis `geraet_angelegt`; Weiterleitung zur Geräteakte.

**US-04 Frist freigeben (R-04, P-01–P-03, R-11)** – Als SIF oder VER will ich einen Fristvorschlag freigeben oder eine GBU-Frist festlegen, damit die Frist nachvollziehbar wirkt.
- G: Vorschlag `katalog` 12 Monate Stufe B. W: „Vorschlag freigeben“. T: Frist 12 Monate, Snapshot von Fundstelle, Stufe, Katalogversion; Freigebender und Zeitpunkt gespeichert; Ereignis `frist_freigegeben`.
- G: Vorschlag `gbu`. W: GBU-Frist 12 Monate mit Fundstelle und Begründung. T: Quelle GBU, Stufe C.
- G: Herstellerfrist 6 Monate. W: GBU-Frist 12 Monate. T: abgelehnt mit Hinweis auf Herstellerfrist.
- G: ADM oder PRF. T: keine Freigabe-Aktion sichtbar; Server lehnt ab.

**US-05 Nachweis erfassen (R-01, R-02, R-28, F-7)** – Als PRF will ich meine zugewiesenen fälligen Prüfungen sehen und einen Nachweis hochladen, damit der Betrieb den Nachweis hat.
- G: PRF mit drei zugewiesenen Prüfarten. W: Prüfer-Ansicht. T: nur diese drei; Gruppe „fällig oder ohne Termin“ (überfällig, unbekannt, gbu, bald fällig) vor „später“.
- G: Formular. W: Datum, Ergebnis, Prüfumfang, Prüfername, PDF (≤ 10 MB, application/pdf) und Bestätigung „PDF enthält Unterschrift“. T: Nachweis gespeichert mit SHA-256 des PDF; Status nach F-7 neu; Ereignis `nachweis_erfasst`.
- G: Prüfart nicht zugewiesen. W: Formular-URL direkt aufrufen. T: 404.
- G: Nachweis vorhanden. T: es gibt keine Lösch- oder Bearbeitungsfunktion.
- VER darf für seine Bereiche ebenfalls Nachweise erfassen (Altbestand, Eigenprüfung).

**US-06 Prüfdatum unbekannt (R-19)** – Als SIF will ich Geräte ohne bekanntes Prüfdatum erkennen, damit ich die Prüfung veranlasse.
- G: Frist freigegeben, letzte Prüfung unbekannt. T: Status „Prüfdatum unbekannt → Prüfung veranlassen“; kein berechnetes Fälligkeitsdatum.

**US-07 Rechte (R-23, R-24)** – Als ADM will ich, dass jede Rolle nur ihre Daten sieht.
- G: jede Tabelle mit Betriebsbezug. T: RLS aktiv; Zugriff nur für Mitglieder der Organisation, zusätzlich Bereichs- bzw. Zuweisungsfilter laut Rechte-Matrix (§ 6).
- G: Ereignis- und Nachweistabelle. T: kein UPDATE/DELETE für Clients.

**US-08 Demo (P-05, P-06)** – Als Max will ich die App ohne Datenbank vorführen.
- G: keine Supabase-Umgebungsvariablen. W: `npm run build`, `npm run dev`. T: Build grün; Login zeigt Rollenwahl (Admin, Sifa, Verantwortlicher, Prüfer, ab I3M Mitarbeiter); Banner „Demo – keine echten Daten“ auf jeder Seite.
- G: Demo. W: Rolle wählen. T: Cookie gesetzt; ADM/SIF/VER → Geräteliste, PRF → Prüfer-Ansicht, MA → Meine Geräte; ca. 20 Geräte mit allen fünf Status.

**US-09 Mehrere Prüfarten (R-05)** – Als SIF will ich je Prüfart eine eigene Frist, damit Kettenprüfung (12 Monate) und Rissprüfung (36 Monate) getrennt laufen.
- G: Gerät mit zwei Prüfarten. W: Nachweis zu Prüfart 1. T: nur Prüfart 1 ändert Status.

**US-10 Mängel (R-12, F-14, I2)** – Als VER will ich Mängel aus Prüfungen mit Schwere, Termin und Behebung verfolgen, damit kein Befund liegen bleibt.
- G: PRF erfasst Nachweis mit Ergebnis `maengel_weiterbetrieb`. W: Speichern. T: Weiterleitung zum Mängelformular mit Gerät, Prüfart und Nachweis vorbelegt; ohne Verantwortlichen-Feld.
- G: Mängelformular als VER. W: Schwere „erheblich“ wählen. T: Termin auf heute + 30 Tage vorbelegt; Termin in der Vergangenheit wird abgelehnt.
- G: Mangel offen. W: VER nimmt Kenntnis mit Verantwortlichem und Termin. T: Status „in Bearbeitung“, Name und Zeitpunkt der Kenntnisnahme gespeichert; Ereignis `mangel_kenntnis`.
- G: Mangel in Bearbeitung. W: Behebung mit Datum, „behoben durch“ und Maßnahme. T: Status „behoben“; erneutes Beheben oder Zurücksetzen nicht möglich; Ereignis `mangel_behoben`.
- G: zwei offene Mängel im Lager, einer in Produktion. W: VER Lager öffnet `/maengel`. T: nur die zwei Lager-Mängel; Termin überschrittene rot markiert; keine Auswertung je Person.
- G: offener gefährlicher Mangel. W: Geräteliste. T: Gesamtstatus „Vor Nutzung prüfen – nicht verwenden“; Spalte Mängel zeigt Anzahl.
- G: Nachweis `nicht_bestanden` ohne verknüpften Mangel. T: Prüfart zeigt „Mängel aus Nachweis vom … noch nicht erfasst“.

**US-11 Frist nach Ergebnis (R-06, F-13, I2)** – Als SIF will ich nach einer Prüfung die Frist verkürzen oder verlängern, damit die Frist zum tatsächlichen Zustand passt.
- G: Nachweis mit Empfehlung 6 Monate, Frist 12 Monate. W: Geräteakte öffnen. T: Hinweis „Prüfer empfiehlt 6 Monate“ mit Button, der das GBU-Formular mit 6 Monaten und Nachweisbezug vorbelegt.
- G: Frist 12. W: GBU-Frist 6 mit Begründung und Fundstelle. T: Frist 6, Ereignis mit `richtung = kuerzer` und `nachweisId`; Hinweis verschwindet.
- G: freigegebener Stufe-A-Eintrag 12 Monate. W: Verlängerung auf 18. T: abgelehnt; Frist unverändert.
- G: Nachweis einer anderen Prüfart. W: als `nachweisId` übergeben. T: abgelehnt.
- G: PRF. T: kann nur empfehlen, keine Frist festlegen.

**US-12 Anlassprüfung (R-07, F-10, I2)** – Als VER will ich einen Anlass erfassen, damit das Gerät vor der nächsten Nutzung geprüft wird.
- G: Gerät mit zwei Prüfarten, Status ok. W: Anlass „Unfall oder Schadensfall“ für Prüfart 1 mit Beschreibung. T: Prüfart 1 „Vor Nutzung prüfen“ (Grund Anlassprüfung), Prüfart 2 unverändert; Ereignis `anlass_erfasst`.
- G: offener Anlass vom 10.11. W: Nachweis `ohne_maengel` mit Prüfdatum 10.11. T: Anlass erledigt, Status nach F-9.
- G: offener Anlass. W: Nachweis `nicht_bestanden`. T: weiter „Vor Nutzung prüfen“.
- G: versehentlich erfasster Anlass. W: Aufheben mit Begründung ≥ 10 Zeichen. T: Anlass nicht mehr offen, Begründung und Name im Verlauf.
- G: ADM oder PRF. T: keine Anlass-Aktion; Server lehnt ab.

**US-13 Außer Betrieb (R-08, F-11, I2)** – Als VER will ich ein Gerät außer Betrieb setzen, damit eine abgelaufene Frist nicht als Versäumnis zählt.
- G: Gerät außer Betrieb, Frist seit 10 Tagen abgelaufen. T: Status „Vor Nutzung prüfen“ (Grund außer Betrieb) statt „überfällig“.
- G: dieses Gerät. W: zurück „in Betrieb“. T: Warnung vor dem Speichern; danach „Überfällig – nicht verwenden“; Ereignis `betriebsstatus_geaendert`.
- G: Formular. W: „ausgemustert“ per Request. T: abgelehnt.

**US-14 Erinnerung und Eskalation (R-16, R-17, I3)** – ersetzt durch US-34 bis US-43 (Fachregeln F-30 bis F-43).

**US-15 Export (R-25, I4)** – Als SIF will ich zum Stichtag den Prüfstatus aller Geräte, offene Mängel und Nachweise als Excel/PDF/ZIP.
- T: Export enthält je Prüfart Frist, Quelle, Stufe, Fundstelle, letzte Prüfung mit Herkunft.

**US-16 Excel-Import (R-27, I4a)** – Als VER will ich meine Excel-Liste importieren. Ausformuliert in US-47 bis US-50 (F-49–F-57).

**US-17 Meine Geräte (R-38, R-09, R-45, F-21, F-29, I3M)** – Als MA will ich am Handy und am Büro-PC sehen, welche Geräte ich habe und ob ich sie verwenden darf, damit ich kein ungeprüftes Gerät benutze. *Ab I3K gilt für die Darstellung je Gerät US-44 („je Prüfart Status, fällig am, Frist mit Quelle und Stufe“ entfällt); alle übrigen Kriterien bleiben.*
- G: Demo-MA Jonas Richter mit zugeordnetem Auffanggurt P-008 (ok), übernommener Stehleiter L-008 (überfällig) und übernommenem Elektro-Hubwagen L-002 (bald fällig). W: `/meine-geraete` öffnen. T: Abschnitt „Mir zugeordnet“ mit P-008, Abschnitt „Von mir übernommen“ mit L-008 und L-002 („seit …“); L-008 steht zuerst mit „Nicht verwenden – Überfällig“; je Gerät Prüfplakette, Bezeichnung, Inventarnummer, nächste Fälligkeit; je Prüfart Status, fällig am, Frist mit Quelle und Stufe.
- G: übernommenes Gerät wird außer Betrieb gesetzt (Frist gültig). W: Seite neu laden. T: „Nicht verwenden – Außer Betrieb“; Button „Zurückgeben“ bleibt.
- G: Gerät mit Gesamtstatus `unbekannt`. T: „Prüfstatus unklar – vor Nutzung Verantwortlichen fragen“.
- G: MA. W: `/geraete`, `/geraete/{id}`, `/maengel`, `/etiketten`, `/admin/mitglieder` aufrufen. T: jeweils 404.
- G: MA. T: keine Namen anderer Halter, keine abgeschlossenen Übernahmen, keine Zahlen je Person sichtbar.
- G: dieselbe Sitzung am Büro-PC (1280 px) und am Handy (360 px). T: gleiche Inhalte und Aktionen; kein seitenweites horizontales Scrollen; alles per Tastatur bedienbar.
- G: Mitarbeiter ohne Geräte. T: Leerzustand „Ihnen sind keine Geräte zugeordnet.“ mit Aktion „Gerät suchen“.

**US-18 Nachweis am Einsatzort (R-03, R-09, R-20, F-24, I3M)** – Als Kontrolleur, Mitarbeiter oder Prüfer vor Ort will ich per QR ohne Login den letzten Prüfstatus sehen, damit der Nachweis am Einsatzort vorliegt. *Ab I3K gilt für den sichtbaren Inhalt US-45 (Frist mit Quelle, Stufe, Fundstelle und Herkunft entfallen; Nachweis der letzten Prüfung eingeklappt); Token-, Kopfzeilen-, ID- und Aktionskriterien bleiben.*
- G: Aufkleber an L-001 (überfällig), nicht angemeldet. W: QR mit der Kamera-App scannen. T: Seite ohne Login mit „Nicht verwenden – Überfällig“, Betrieb, Gerät, Inventarnummer; je Prüfart fällig am, Frist mit Quelle, Stufe und Fundstelle, letzte Prüfung mit Herkunft, letzter Nachweis mit Prüfdatum, Ergebnis und Prüfername; „Stand“ mit Uhrzeit.
- G: dieselbe Seite. T: kein weiterer Personenname (kein Halter, kein Freigebender, kein Melder), keine Mängelbeschreibung, kein PDF-Link, kein Bereichsname.
- G: Token mit falschem Format, unbekannter Token, durch „Aufkleber erneuern“ deaktivierter Token. W: URL aufrufen. T: in allen drei Fällen dieselbe Seite „Dieser Aufkleber ist nicht gültig.“, HTTP 404.
- G: neues Gerät. T: Token hat 22 Zeichen base64url aus 16 Zufallsbytes; Antwort trägt `Cache-Control: no-store`, `Referrer-Policy: same-origin`, `noindex` (Begründung `same-origin` siehe F-24).
- G: QR-Seite, nicht angemeldet. W: Antwort (HTML und RPC-Ergebnis) untersuchen. T: keine UUID von Gerät, Organisation, Prüfart, Nachweis oder Anlass. G: angemeldetes Mitglied einer anderen Organisation. T: ebenfalls keine Geräte-ID.
- G: nicht angemeldet, Gerät `wechselnd`. W: „Anmelden und übernehmen“. T: `/login?next=/g/{token}`; nach Anmeldung als MA zurück auf der QR-Seite mit Button „Gerät übernehmen“ (noch nicht übernommen).
- G: VER Lager angemeldet. W: QR von L-003 scannen. T: zusätzlich Link „Geräteakte öffnen“. W: QR von P-001 scannen. T: nur die öffentliche Ansicht.

**US-19 Prüfdienstleister (R-28, R-29, I2/I6)** – Als PRF will ich über mehrere Betriebe ein Konto, Aufträge mit Geräteliste und Sammelupload.
- T: Betriebswechsel ohne Neuanmeldung; Zuordnung Sammelupload über Inventarnummer mit Bestätigung.

**US-20 KI-Import (R-43, I4b)** – Als VER will ich Excel/PDF/Typenschild-Foto per KI vorerfassen. Ausformuliert in US-51 bis US-54 (F-58–F-65).
- T: Aufruf nur serverseitig über Adapter; Personennamen vor Übermittlung entfernt; jeder Datensatz vom Menschen bestätigt; KI erzeugt keine Fristen.

**US-21 Prüferqualifikation (R-10, F-15, Should, I2)** – Als VER will ich gewarnt werden, wenn ich einen Prüfer ohne passende Qualifikation zuweise.
- G: Prüfer mit Typen Elektrofachkraft, Sachkundiger; Prüfart Kran (Katalog: zbp). W: Zuweisung wählen. T: Warnung „gefordert: Zur Prüfung befähigte Person; hinterlegt: Elektrofachkraft, Sachkundiger“; Speichern bleibt möglich; Warnung danach auf der Prüfart.
- G: freie Prüfart ohne Katalogeintrag. T: keine Warnung.

**US-22 GBU-Verweis (R-11, F-18, Should, I2)** – Als SIF will ich je Prüfart auf die Gefährdungsbeurteilung verweisen, damit die Grundlage der Frist auffindbar ist.
- G: Prüfart. W: Titel „GBU Lager 2025, Abschn. 3“ und Link `https://…`. T: in der Geräteakte sichtbar, Link öffnet in neuem Tab; Ereignis `gbu_dokument_gesetzt`.
- W: Link mit `http://`. T: abgelehnt. W: Titel leeren. T: Verweis entfernt, Ereignis mit `neu = null`.
- Abweichung: je Prüfart statt je Gerätegruppe (Fristen gelten je Prüfart); kein Upload in I2 (Q-21).

**US-23 Anmeldung (P-07, F-8, I2)** – Als Mitglied will ich mich mit E-Mail und Passwort anmelden.
- G: Modus supabase, aktives Mitglied. W: richtige Daten. T: Weiterleitung nach Rolle. W: falsches Passwort oder unbekannte E-Mail. T: dieselbe Meldung „E-Mail oder Passwort ist falsch.“
- G: Passwort vergessen. W: E-Mail absenden. T: immer „Wenn ein Konto existiert, ist eine E-Mail unterwegs.“; Link führt zu „Neues Passwort“ (min. 10 Zeichen, Wiederholung gleich).
- G: Benutzer ohne aktive Mitgliedschaft. W: Anmeldung. T: Seite „Kein Zugang“.
- G: `NODE_ENV=production`, keine Supabase-Variablen, kein `READYLOOP_DEMO`. W: `/login`. T: „Readyloop ist nicht konfiguriert“, keine Rollenwahl.
- W: Abmelden. T: Sitzung beendet, Cookies gelöscht, `/login`.

**US-24 Verwaltung (F-17, R-23, I2)** – Als ADM will ich Bereiche pflegen und Mitglieder einladen, damit der Betrieb ohne Plattform-Support startet.
- G: ADM. W: Bereich „Versand“ mit Einsatzort Lager/Logistik anlegen. T: Bereich auswählbar beim Gerät-Anlegen; Ereignis `bereich_gespeichert`.
- W: VER einladen ohne Bereich. T: Fehler am Feld Bereiche. W: mit Bereich Lager. T: Einladungs-Mail; nach Passwort-Setzen sieht der VER nur Lager.
- G: Prüfer existiert in anderem Betrieb. W: einladen. T: keine Mail, Meldung „hat bereits ein Konto; Zugang angelegt“; Prüfer wechselt im Header zwischen beiden Betrieben.
- G: einziger aktiver Admin. W: sich selbst auf Sifa ändern oder deaktivieren. T: abgelehnt.
- G: Mitglied deaktiviert. T: kein Zugriff mehr; Name bleibt in Verlauf und Nachweisen.
- G: SIF, VER, PRF. T: keine Verwaltungs-Navigation; `/admin/*` → 404.

**US-25 Prüfer zuweisen (R-28, F-15, I2)** – Als VER will ich Prüfarten meiner Bereiche einem Prüfer zuweisen, damit er sie in seiner Ansicht sieht.
- G: VER Lager, Prüfart an L-003. W: Prüfer wählen. T: Prüfart in dessen Prüfer-Ansicht; Ereignis `pruefer_zugewiesen` mit altem und neuem Prüfer.
- W: Zuweisung entfernen. T: Prüfart verschwindet aus der Prüfer-Ansicht; Nachweise bleiben.
- G: VER Lager. W: Prüfart in Produktion per Request zuweisen. T: abgelehnt. W: Sifa-Benutzer als Prüfer. T: abgelehnt.

**US-26 Gerät verschieben (R-22, F-16, I2)** – Als ADM will ich ein Gerät in einen anderen Bereich verschieben, ohne seine Historie zu verlieren.
- G: Feuerlöscher im Lager. W: nach Produktion verschieben. T: Bereich Produktion, Frist und Nachweise unverändert; Ereignis „Lager → Produktion“; Lager-VER sieht das Gerät nicht mehr.
- G: VER nur Lager. W: nach Produktion. T: abgelehnt.
- G: neuer Einsatzort ergibt kürzeren freigegebenen Vorschlag. T: Hinweis „Kürzere Frist für neuen Einsatzort vorgeschlagen – Frist prüfen“.

**US-27 Mitarbeiter einladen (F-20, R-23, I3M)** – Als VER will ich Mitarbeiter einladen, damit sie ihre Geräte selbst sehen und Mängel melden.
- G: VER Lager. W: `/mitarbeiter`, E-Mail und Name eingeben, „Mitarbeiter einladen“. T: Einladungs-Mail; Mitgliedschaft mit Rolle `mitarbeiter` ohne Bereiche; Ereignis `mitglied_gespeichert`; Meldung „Einladung an … versendet.“
- G: VER. W: per Request Rolle `verantwortlicher` mitschicken. T: Rolle wird ignoriert bzw. abgelehnt; angelegt wird nur `mitarbeiter`.
- W: E-Mail leer oder ungültig. T: Fehler am Feld `email`. T: Formular zeigt Hinweis „Bitte dienstliche E-Mail-Adresse verwenden.“
- G: VER. T: keine Funktion zum Deaktivieren oder Rollenändern; `/admin/mitglieder` → 404.
- G: ADM deaktiviert Jonas Richter (Zuordnung P-008, Übernahmen L-002, L-008). W: Speichern. T: P-008 ohne Zuordnung; beide Übernahmen beendet mit `austritt`; Jonas hat keinen Zugang mehr; seine gemeldeten Mängel bleiben.
- G: ADM. W: `/admin/mitglieder/neu` mit Rolle Mitarbeiter. T: möglich wie jede andere Rolle.

**US-28 Gerät übernehmen und zurückgeben (F-23, R-38, I3M)** – Als MA will ich ein wechselndes Gerät übernehmen und zurückgeben, damit klar ist, dass ich es gerade nutze.
- G: MA Jonas, L-002 frei. W: QR-Seite von L-002, „Gerät übernehmen“. T: Meldung „Gerät übernommen“; L-002 unter „Von mir übernommen“; VER Lager sieht in der Akte „Übernommen von Jonas Richter seit …“.
- G: Büro-PC. W: `/meine-geraete/suchen?q=hubwagen`, „Gerät übernehmen“. T: dasselbe Ergebnis wie per QR.
- G: P-003 von Aylin Demir übernommen. W: Jonas öffnet P-003. T: Hinweis „Wird von einer anderen Person genutzt“ ohne Namen. W: „Gerät übernehmen“. T: Jonas ist Halter; Aylins Übernahme endet mit `uebergabe`; P-003 fehlt in Aylins Liste.
- G: L-001 überfällig. T: kein Button „Gerät übernehmen“, Hinweis „Prüfung überfällig oder vor Nutzung zu prüfen – nicht verwenden. Bitte Verantwortlichen informieren.“; direkter Request → Fehler.
- G: L-003 ortsgebunden. T: kein Übernehmen; direkter Request → Fehler „Nur Geräte mit wechselndem Einsatzort werden übernommen.“
- G: eigene Übernahme. W: „Zurückgeben“. T: Gerät verschwindet aus „Meine Geräte“; VER sieht keinen Halter mehr. W: fremdes Gerät per Request zurückgeben. T: Fehler.
- G: VER Lager, L-002 von Jonas übernommen. W: „Übernahme beenden“. T: Übernahme endet mit `beendet_verwaltung`. G: VER Lager, P-003. T: keine Aktion; Request → Fehler.
- G: MA scannt einen QR-Code. T: der Scan allein übernimmt nichts.
- G: VER, SIF, ADM, PRF. T: kein „Gerät übernehmen“; Request → keine Berechtigung.

**US-29 Personenbezogene Geräte zuordnen (F-22, I3M)** – Als VER will ich personenbezogene Geräte (z. B. PSA gegen Absturz) einem Mitarbeiter zuordnen, damit er sie in „Meine Geräte“ mit Prüfstatus sieht.
- G: ADM, P-008 personenbezogen. W: in der Akte Mitarbeiter Aylin Demir wählen, „Zuordnung speichern“. T: P-008 erscheint in Aylins „Mir zugeordnet“; Ereignis `zuordnung_geaendert` mit `{ zugeordnet: true }` ohne Namen.
- W: „Zuordnung lösen“. T: P-008 fehlt in Aylins Liste; Ereignis `{ zugeordnet: false }`.
- G: L-001 `wechselnd`. W: Zuordnung per Request. T: Fehler „Nur personenbezogene Geräte werden zugeordnet.“
- G: Ziel ist VER oder ein deaktivierter MA. T: Fehler.
- G: VER Lager. W: P-008 (Produktion) zuordnen. T: keine Aktion sichtbar; Request → Fehler.

**US-30 Mangel melden (F-26, R-12, I3M)** – Als MA will ich einen Mangel an einem Gerät melden, damit der Verantwortliche ihn behebt.
- G: MA, L-008. W: „Mangel melden“, Schwere „Erheblich“, Beschreibung „Holm eingerissen“. T: Mangel `offen`, Termin heute + 30, ohne Prüfart und Verantwortlichen; Meldung „Mangel gemeldet. Er steht beim Verantwortlichen in der Mängelliste.“; VER Lager sieht ihn in `/maengel` mit „erfasst von Jonas Richter“.
- G: V-001 ok. W: Mangel „Gefährlich“ melden. T: sofort „Nicht verwenden – Gefährlicher Mangel offen“ in „Meine Geräte“, in der Suche und auf der QR-Seite.
- W: Beschreibung mit 3 Zeichen. T: Fehler am Feld `beschreibung`.
- G: MA. T: in der Kurzansicht nur „1 offener Mangel“, keine Beschreibung; `/maengel` → 404.
- G: MA. W: `mangelErfassen` direkt aufrufen. T: Fehler (nur `mangelMelden`).
- G: VER öffnet `/maengel`. T: kein Filter und keine Zählung nach Melder.

**US-31 QR-Etiketten drucken (F-25, R-20, I3M)** – Als VER will ich QR-Etiketten mit Prüfplakette drucken, damit jedes wechselnde Gerät seinen Nachweis vor Ort trägt.
- G: VER Lager. W: `/etiketten`, Bereich Lager, Kategorie „Wechselnder Einsatzort“, „Etiketten anzeigen“. T: Druckseite mit 4 Etiketten (L-001, L-002, L-006, L-008), je QR, Kurz-URL, Bezeichnung, Inventarnummer, Betrieb, Prüfplakette; Druckvorschau zeigt A4 mit 3 × 8 Feldern à 70 × 37 mm.
- G: gedrucktes Etikett. W: QR scannen. T: öffnet `/g/{token}` genau dieses Geräts.
- G: VER Lager. W: `/etiketten?geraet={P-001}`. T: P-001 nicht enthalten (Leerzustand).
- G: Akte L-002. W: „Aufkleber erneuern“ ohne Bestätigungs-Checkbox. T: Feldfehler „Bitte bestätigen, dass der alte Aufkleber ungültig wird.“ W: mit Checkbox (kein Dialog, Design E-5). T: alter QR → „Dieser Aufkleber ist nicht gültig.“; neues Etikett druckbar; Ereignis `etikett_erneuert`.
- G: MA, PRF, SIF. W: `/etiketten`. T: 404.
- G: ADM. W: `/etiketten?kategorie=alle` (oder `kategorie=` leer). T: Etiketten aller Kategorien. W: `/etiketten` ohne Parameter. T: nur `wechselnd`.
- G: mehr als 120 passende Geräte. T: 120 Etiketten und Hinweis „Es passen {n} Geräte, gedruckt werden nur die ersten 120. …“.

**US-32 Übernahmen datensparsam (F-27, R-45, I3M)** – Als Betriebsrat will ich, dass die App keine Rückschau „wer hatte was wann“ für Vorgesetzte bietet, damit sie nicht zur Verhaltenskontrolle dient.
- G: L-006 vor 20 Tagen von Aylin übernommen und zurückgegeben. W: ADM öffnet die Akte. T: Abschnitt „Übernahmen der letzten 90 Tage“ mit Name, von, bis, Ende-Art.
- G: VER Lager oder SIF. W: Akte L-006. T: nur aktueller Halter (hier keiner); keine abgeschlossenen Übernahmen. Supabase: RLS liefert keine abgeschlossenen Zeilen; `uebernahmen_verlauf` liefert für Nicht-Admins keine Zeilen.
- G: Supabase, ADM. W: direkter SELECT auf `uebernahme`. T: nur offene Zeilen; der Verlauf kommt nur über `uebernahmen_verlauf(p_geraet)` (ein Gerät, Ende ≤ 90 Tage, ohne `beendet_von`).
- G: MA. W: direkter SELECT auf `uebernahme`. T: nur eigene offene Zeilen.
- G: Übernahme vor 120 Tagen beendet. T: Datensatz ohne Person und ohne Namen; nirgends mit Namen sichtbar.
- G: beliebige Rolle. T: es gibt keine Ansicht „Übernahmen je Person“, keine Zählung, keinen Export von Übernahmen.
- G: PRF öffnet ein zugewiesenes Gerät. T: keine Angaben zu Halter oder Zuordnung.

**US-33 Zugang am Handy und am Computer (P-09, F-29, I3M)** – Als MA will ich die App am Handy und am Büro-PC gleich nutzen, damit ich nicht auf ein Diensthandy angewiesen bin.
- G: Büro-PC, 1280 px, nur Tastatur. W: Anmelden, Gerät suchen, übernehmen, Mangel melden, zurückgeben, abmelden. T: alle Schritte möglich, Fokus sichtbar.
- G: Handy, 360 px. T: dieselben Schritte; Aktionen ≥ 48 px hoch.
- T: keine Funktion verlangt Installation, Kamera-Berechtigung, Service Worker oder Push.
- G: gemeinsam genutzter PC. W: Menü „Abmelden“. T: Sitzung beendet, zurück auf `/login` mit Hinweis „An gemeinsam genutzten Computern nach der Arbeit abmelden.“

**User Stories I3 – E-Mail-Erinnerungen.** Beispiele mit „heute“ = Dienstag, 01.12.2026 (injiziert), Bereich Lager mit Standard-Einstellung (90/60/30, Eskalation 0/7/14, Sifa in Kopie), VER Lager, eine SIF, ein ADM.

**US-34 Vorlauf (R-16, F-31, F-33, Must)** – Als VER will ich 90, 60 und 30 Tage vor einer Fälligkeit erinnert werden, damit ich die Prüfung rechtzeitig beauftrage.
- G: Prüfart in Lager, freigegebene Frist, `faelligAm` 01.03.2027 (r = 90). W: Lauf. T: VER erhält eine Mail mit dem Posten in Gruppe „Vorlauf“, Rolle „Sie sind zuständig“, Frist mit Monaten, Quelle, Stufe und Fundstelle; SIF erhält denselben Posten „Zur Kenntnis“; ADM erhält nichts; Protokoll: zwei Versand-Datensätze, Posten-Stufe `v90`.
- G: derselbe Fall. W: zweiter Lauf am selben Tag (zweiter Auslöser). T: Antwort `bereits_gelaufen`, keine Mail. W: Lauf mit `erzwingen` (Vorschau). T: keine neue Mail (Idempotenz F-33).
- G: `v90` am 01.12. gesendet. W: Läufe bis r = 61. T: keine weitere Mail. W: Lauf bei r = 60. T: Stufe `v60`.
- G: neues Gerät mit r = 20, nichts gesendet. W: Lauf. T: nur Stufe `v30`, keine Mails für `v90`/`v60`.
- G: Bereich mit `sifaInKopie = false`. T: SIF erhält keinen Vorlauf-Posten.
- G: Prüfart ohne freigegebene Frist oder mit Prüfdatum unbekannt. T: kein Posten in `frist_digest`.
- G: Gerät außer Betrieb mit r = 30. T: kein Posten.

**US-35 Eskalation (R-17, F-32, Must)** – Als Geschäftsführung will ich, dass überfällige Prüfungen nach festen Tagen bis zu mir eskalieren, damit ich meiner Organisationspflicht nachkomme.
- G: `faelligAm` = 01.12.2026 (u = 0). W: Lauf. T: VER Posten `e_verantwortlicher` in Gruppe „Heute fällig“; SIF in Kopie.
- G: `faelligAm` = 24.11.2026 (u = 7), `e_verantwortlicher` bereits gesendet. W: Lauf. T: SIF zuständig (`e_sifa`, Gruppe „Überfällig“, „seit 7 Tagen überfällig“), VER in Kopie, ADM nichts.
- G: u = 14. T: ADM zuständig (`e_admin`), SIF und VER in Kopie. G: u = 15 und später. T: keine weitere Mail zu dieser Fälligkeit.
- G: Lauf-Ausfall, erster Lauf bei u = 10, nichts gesendet. T: nur `e_sifa` (keine nachgeholte Zwischenstufe).
- G: ADM-Empfänger ausgewählt = nur ADM „Geschäftsführung“. T: nur diese Person erhält `e_admin`.
- G: Bereich ohne aktiven VER, u = 0. T: SIF zuständig mit Hinweis „Bereich ohne Verantwortlichen“.
- G: Gerät außer Betrieb, Frist seit 20 Tagen abgelaufen (`vor_nutzung_pruefen`, Grund außer Betrieb). T: keine Eskalation.
- G: Nachweis erfasst, neue `faelligAm` in 12 Monaten. T: Staffel beginnt für die neue Fälligkeit von vorn.

**US-36 Sammelmail (F-30, F-38, Must)** – Als SIF will ich höchstens eine Mail am Tag, sortiert nach Dringlichkeit, damit Erinnerungen nicht untergehen.
- G: SIF hat an einem Tag 1 × `e_sifa`, 2 × Kopie `e_verantwortlicher`, 5 × Kopie Vorlauf über drei Bereiche. W: Lauf. T: genau eine Mail; Gruppen „Überfällig“, „Heute fällig“, „In den nächsten 30 Tagen fällig“, „Vorlauf“ in dieser Reihenfolge; Betreff nennt Betrieb und Zählung.
- G: Sifa ist extern und Mitglied in zwei Betrieben mit Posten. T: zwei Mails, je Betrieb eine (Q-47).
- G: beliebige Mail. T: kein Personenname im Betreff, Text oder HTML; jeder Fristwert mit Quelle und Stufe; Links zeigen auf `/geraete/{id}` der App.
- G: Mail mit einer Prüfart, deren Katalogschlüssel nur einen Entwurf hat. T: Entwurfshinweis (F-38).
- G: 130 Posten. T: 50 Posten einzeln, „… und 80 weitere Prüfungen – in Readyloop ansehen“; alle 130 als erinnert gebucht (80 mit „in Summe genannt“).
- G: Pflichtmail. T: keine Kopfzeile `List-Unsubscribe`, Fußzeile mit Begründung F-40.

**US-37 Prüfer-Wochenübersicht (F-34, Should)** – Als PRF will ich montags eine Übersicht meiner fälligen Prüfungen in diesem Betrieb, damit ich Termine planen kann.
- G: Montag 30.11.2026, PRF mit 3 zugewiesenen Prüfarten (überfällig, unbekannt, ok). W: Lauf. T: eine Mail mit 2 Posten („Überfällig“, „Ohne Termin“ mit „Frist über GBU festlegen“ bzw. „Prüfdatum unbekannt“), Link `/pruefer`, Kopfzeilen `List-Unsubscribe` und `List-Unsubscribe-Post`.
- G: Lauf am Dienstag derselben Woche. T: keine zweite Übersicht. G: Montagslauf ausgefallen. W: Lauf am Dienstag. T: Übersicht wird nachgeholt.
- G: PRF hat abbestellt oder keine fälligen Prüfarten. T: keine Mail.

**US-38 Hinweis an Mitarbeiter (F-35, R-45, Should)** – Als MA will ich erfahren, wenn ein Gerät, das ich habe, nicht mehr verwendet werden darf, damit ich es nicht ungeprüft benutze.
- G: Jonas hat L-008 übernommen; L-008 ist überfällig. W: Lauf. T: Jonas erhält eine Mail mit L-008, „Nicht verwenden – Überfällig“, Handlung „… und zurückgeben“, Link `/meine-geraete`; keine Namen, keine Mängelbeschreibung, keine Fristwerte.
- W: nächster Lauf, Zustand unverändert. T: keine Mail. G: zusätzlich wird ein gefährlicher Mangel gemeldet. W: nächster Lauf. T: Gesamtstatus bleibt `ueberfaellig` (F-9), Zustandskennung unverändert – kein zweiter Hinweis. G: L-008 wird geprüft (ok), danach gefährlicher Mangel gemeldet. T: neuer Hinweis „Gefährlicher Mangel offen“.
- G: Aylin hält P-003 (verwendbar), ein anderes Gerät der Organisation ist überfällig. T: Aylin erhält nichts.
- G: Nutzbarkeit `unklar`. T: kein Hinweis.
- G: ADM oder SIF öffnet das Protokoll. T: die Zeile zeigt „Mitarbeiter/in“, kein Gerät, kein Name (außer bei Zustellproblem).

**US-39 Einstellungen je Bereich (F-39, Must)** – Als ADM will ich Staffel, Eskalationstage und Empfänger je Bereich einstellen, damit die Kette zu unserer Organisation passt.
- G: ADM, `/admin/erinnerungen`. T: je Bereich Staffel, Eskalation, Sifa in Kopie, Empfänger und Kennzeichnung „Standard“ bzw. geändert (Name, Datum).
- W: Produktion auf Staffel 60/30/14, Eskalation 0/3/10, ADM-Auswahl „Geschäftsführung“ speichern. T: gespeichert; Ereignis `erinnerung_einstellung_gespeichert` mit alt und neu; nächster Lauf nutzt die Werte.
- W: Staffel 30/30. T: Feldfehler „Jeder Wert nur einmal.“ W: Eskalation 0/14/7. T: Feldfehler an `eskalationSifa`. W: Staffel 400. T: Feldfehler. W: Auswahl „Auswahl“ ohne Person. T: Feldfehler.
- W: „Auf Standard zurücksetzen“. T: 90/60/30, 0/7/14, Sifa in Kopie, alle.
- G: Bereich ohne aktiven VER. T: Warnung „Kein aktiver Verantwortlicher – Erinnerungen gehen an die Sifa.“
- G: SIF, VER, PRF, MA. W: `/admin/erinnerungen` oder Action per Request. T: 404 bzw. abgelehnt.

**US-40 Abmelden und Pflichtmails (F-40, Must)** – Als PRF oder MA will ich nicht-pflichtige Mails selbst abbestellen; als ADM will ich, dass Pflichtmails nicht abbestellt werden können.
- G: PRF, `/einstellungen/benachrichtigungen`. T: „Wochenübersicht für Prüfer“ mit Schalter; W: abbestellen. T: gespeichert, nächste Woche keine Mail; W: wieder bestellen. T: wieder aktiv.
- G: Link in der Mail. W: `GET /abmelden?t=…`. T: Bestätigungsseite ohne Änderung; W: „Abbestellen“. T: abgemeldet, Seite bestätigt. W: One-Click-POST des Mailprogramms. T: abgemeldet, HTTP 200.
- W: verändertes Token. T: „Dieser Link ist nicht gültig.“, keine Änderung.
- G: VER, SIF, ADM. T: Seite zeigt „Fristen-Erinnerung“ als Pflicht mit Begründung, ohne Schalter; Action mit `art=frist_digest` → abgelehnt. VER sieht die Einstellungen seiner Bereiche lesend, SIF und ADM alle.
- G: PRF versucht `art=ma_hinweis`. T: abgelehnt (nur die eigene Art).

**US-41 Versandprotokoll (F-41, R-45, Must)** – Als SIF will ich sehen, wer wann woran erinnert wurde und ob die Mail ankam, damit ich die Fristenüberwachung nachweisen kann.
- G: ADM oder SIF, `/erinnerungen/protokoll`. T: Mails der letzten 30 Tage, neueste zuerst; je Zeile Datum, Art, Empfänger, Status-Text, Versuche, Anzahl Posten; aufklappbar Posten; oben „Letzter Lauf“.
- W: Filter „Probleme“. T: nur `fehler`, `bounce`, `beschwerde`. W: Filter Bereich Lager. T: nur Mails mit Posten aus Lager. Filter stehen in der URL.
- G: Webhook meldet Bounce. T: Status „Nicht zustellbar – E-Mail-Adresse prüfen“.
- T: kein Filter, keine Sortierung und keine Zählung nach Person; keine Mailtexte, keine E-Mail-Adressen.
- G: VER, PRF, MA. W: Seite aufrufen. T: 404. Supabase: direkter SELECT auf `mail_versand`, `erinnerung_posten` liefert keine Zeilen; nur RPC `mail_protokoll` für ADM/SIF.

**US-42 Auslöser, Wiederholung und Vorschau (F-36, F-37, P-10, Must)** – Als Max will ich, dass der Lauf zuverlässig einmal je Werktag läuft und ich Mails ohne Versand prüfen kann.
- G: `CRON_SECRET` gesetzt. W: Aufruf ohne oder mit falschem Bearer. T: 401. G: kein `CRON_SECRET`. T: 503.
- G: Vercel Cron und `pg_cron` lösen beide aus. T: genau ein Lauf, der zweite antwortet `bereits_gelaufen`.
- G: Samstag. T: `kein_werktag`, keine Mail.
- G: Adapter liefert zweimal 503, dann ok. T: Status `versendet`, `versuche = 3`. G: dreimal 503. T: `fehler`; nächster Werktag: Posten in der neuen Sammelmail.
- G: Demo-Modus, ADM, `/admin/mails`. W: „Erinnerungslauf jetzt ausführen“ mit Datum 30.11.2026. T: gerenderte Mails aller Empfänger erscheinen (Betreff, Empfängeradresse, HTML in Sandbox, Textteil, `List-Unsubscribe` falls vorhanden); nichts verlässt den Server; Protokoll zeigt `vorschau`.
- G: Produktion mit Supabase ohne Resend-Variablen. T: Modus `aus`, Lauf 503 `nicht_konfiguriert`, `/admin/mails` 404, Einstellungsseiten zeigen „Mailversand ist nicht eingerichtet“.
- G: `CRON_SECRET` mit 31 Zeichen. T: 503. G: Produktion mit Supabase und Resend, ohne `NEXT_PUBLIC_SITE_URL`. W: Aufruf mit gültigem Bearer. T: 503 `nicht_konfiguriert`, nichts geschrieben.
- G: Zeitbudget (20 s) erschöpft. T: Lauf endet `teilweise` (HTTP 200), kein Versand bleibt `vorbereitet`; der Auslöser um 05:20 UTC setzt fort, kein Empfänger erhält eine zweite Mail; Protokoll zeigt „Teilweise – wird fortgesetzt.“
- G: Supabase-Modus mit Vorschau-Adapter (Entwicklung). W: „Erinnerungslauf jetzt ausführen“ zweimal. T: beide Male dieselben Mails in der Vorschau, nur für die eigene Organisation; Protokoll unverändert (Trockenlauf, F-33).

**US-43 Bugfix QR-Seite (F-24, R-09, Must)** – Als nicht angemeldete Person vor einem überfälligen Gerät will ich keinen Knopf „Anmelden und übernehmen“ sehen, damit niemand zur Übernahme eines Geräts mit „Nicht verwenden“ geführt wird.
- G: nicht angemeldet, L-001 (`wechselnd`, überfällig). W: `/g/demoL001xxxxxxxxxxxxxx`. T: kein „Anmelden und übernehmen“; „Anmelden und Mangel melden“ vorhanden.
- G: wechselndes Gerät außer Betrieb. T: kein „Anmelden und übernehmen“.
- G: L-002 (`wechselnd`, bald fällig). T: „Anmelden und übernehmen“ vorhanden. G: Gerät mit Nutzbarkeit `unklar`. T: Knopf vorhanden (Q-30).

**US-44 Kompakte Ansicht „Meine Geräte“ und Suche (P-11, F-44–F-46, R-09, Must, I3K)** – Als MA will ich je Gerät nur sehen, ob es offene Mängel hat, ob ich es verwenden darf und ob es aktuell geprüft ist, damit ich in Sekunden entscheiden kann.
- G: Demo-MA Jonas (P-008 ok, L-008 überfällig, L-002 bald fällig). W: `/meine-geraete`. T: L-008 zuerst mit „Nicht verwenden – Prüfung überfällig“, „Prüfung überfällig seit {Datum}“, „Keine offenen Mängel“; L-002 „Verwendbar“, „Vor Benutzung auf sichtbare Schäden prüfen.“, „Geprüft bis {Datum}“ ohne Warnung „bald fällig“; P-008 „Verwendbar“, „Geprüft bis {Datum}“.
- G: dieselbe Seite. T: keine Prüfartliste, kein Aufklapper „Prüfungen“, kein Text „Monate“, „Stufe“, „Quelle“, „Prüfkatalog“, „Gefährdungsbeurteilung“, „GBU“, „Prüfbericht“, „Plakette am Gerät“ im sichtbaren Text oder im HTML der Karte.
- G: Jonas meldet an L-002 einen Mangel „erheblich“. W: Seite neu laden. T: L-002 „1 Mangel gemeldet“, weiter „Verwendbar“. G: Mangel „gefährlich“. T: „Nicht verwenden – Gefährlicher Mangel gemeldet“, Mängelaussage „Gefährlicher Mangel gemeldet“, Prüfaussage unverändert „Geprüft bis …“.
- G: Suche „Kabeltrommel“ (P-005, Prüfdatum unbekannt). T: „Vor Nutzung Verantwortlichen fragen“, „Prüfdatum unbekannt“; Suche „Schweißgerät“ (P-007, eine Prüfart ohne Frist) → „Prüftermin noch nicht festgelegt“.
- G: 360 px und 1280 px. T: drei Aussagen je mit Symbol und Text, kein horizontales Scrollen, Touch-Ziele ≥ 48 px.
- G: VER Lager öffnet `/geraete/{L-001}`. T: Geräteakte unverändert mit Frist, Quelle, Stufe, Fundstelle je Prüfart.

**US-45 Kompakte QR-Seite (P-11, F-47, R-03, Must, I3K)** – Als Mitarbeiter ohne Konto vor einem Gerät will ich nach dem Scan auf einen Blick die drei Aussagen sehen; als Kontrolleur will ich den Nachweis der letzten Prüfung trotzdem finden.
- G: nicht angemeldet, `/g/demoL001xxxxxxxxxxxxxx` (L-001 überfällig, wechselnd). T: zuerst Band „Nicht verwenden – Prüfung überfällig“, dann Bezeichnung, Inventarnummer, Betrieb, Plakette, „Prüfung überfällig seit {Datum}“, Mängelaussage; „Stand“ im Fuß.
- G: dieselbe Seite. T: sichtbar weder Frist in Monaten noch Quelle, Stufe, Fundstelle, Herkunft; ein eingeklappter Bereich „Nachweis der letzten Prüfung“; aufgeklappt je Prüfart Bezeichnung, Datum und Ergebnis der letzten Prüfung und Prüfername – ohne Frist, Quelle, Stufe.
- G: Gerät mit zwei offenen Mängeln, davon einer gefährlich, nicht angemeldet. T: „Gefährlicher Mangel gemeldet · 2 Mängel offen“, keine Beschreibung, kein Melder.
- G: alle Kriterien von US-18 zu Token, 404, Kopfzeilen, IDs und US-43 zu den Knöpfen. T: unverändert erfüllt.

**US-46 Übernahme bei unbekanntem Prüfdatum (F-48, F-23, Q-30, Must, I3K)** – Als MA will ich ein Gerät mit unbekanntem Prüfdatum nach einem Hinweis übernehmen können, damit die Ersterfassungsphase den Betrieb nicht lahmlegt.
- G: MA, P-005 (wechselnd, in Betrieb, Prüfdatum unbekannt). W: QR-Seite oder Suche. T: Hinweis „Prüfdatum unbekannt. Vor der Nutzung beim Verantwortlichen nachfragen.“ und Knopf „Gerät übernehmen“. W: übernehmen. T: Gerät erscheint unter „Von mir übernommen“ mit „Vor Nutzung Verantwortlichen fragen“.
- G: MA, L-001 (überfällig). T: kein Knopf „Gerät übernehmen“; Action `uebernehmen` direkt aufgerufen → Fehler (Demo) bzw. `23514` (Supabase, `uebernahme_starten`).
- G: Testlauf. T: Regressionstests in Domäne, Demo-Dienst und statischem SQL-Test belegen beides (Backlog BE-29).

**US-47 Datei hochladen und Spalten zuordnen (R-27, F-50, F-51, Must, I4a)** – Als VER will ich meine Excel- oder CSV-Liste hochladen und die Spalten zuordnen, damit ich nicht jedes Gerät abtippe.
- G: VER Lager, `.xlsx` mit Köpfen „Inv.-Nr.“, „Bezeichnung“, „Hersteller“, „Fabriknummer“, „geprüft am“, „Prüfintervall“. W: hochladen. T: Vorschlag Inventarnummer, Bezeichnung, Hersteller, Seriennummer, Letzte Prüfung; „Prüfintervall“ nicht zugeordnet, als „nicht übernommen“ gelistet.
- G: CSV aus deutschem Excel (Windows-1252, `;`, Umlaute). T: Umlaute korrekt, Spalten richtig getrennt.
- G: Datei 6 MB, `.xls`, 501 Datenzeilen, xlsx mit entpackt > 50 MB. T: je eine verständliche Fehlermeldung, nichts gespeichert.
- G: Kopfzeile in Zeile 3, Blatt 2. W: Kopfzeile 3 und Blatt 2 wählen. T: Tabelle neu gelesen.
- G: SIF, PRF, MA. W: `/import`. T: 404.
- G: Demo-Modus. W: „Beispieldatei verwenden“. T: Tabelle mit den Fällen aus F-57.

**US-48 Vorschau mit Prüfung und Dubletten (R-27, F-52, F-53, Must, I4a)** – Als VER will ich vor dem Speichern je Zeile sehen, was angelegt wird und was nicht passt, damit keine Dubletten und keine falschen Daten entstehen.
- G: Beispieldatei, Vorgabe Bereich Lager, Kategorie leer. T: Zeile mit Inventarnummer L-003 → Fehler „Inventarnummer L-003 gibt es im Betrieb schon“ mit Link zum Gerät; zweite Zeile mit gleicher Inventarnummer in der Datei → Fehler mit Verweis auf die erste Zeile; Zeile ohne Bezeichnung → Fehler; Datum in der Zukunft → Fehler; „03/2025“ → Warnung „nur Monat angegeben – Prüfdatum unbekannt“; Zeile ohne Kategorie und ohne Vorgabe → Fehler.
- G: VER Lager, Zeile mit Bereich „Produktion“. T: Fehler „gehört nicht zu Ihren Bereichen“. G: Inventarnummer existiert in Produktion. T: Fehler „in einem anderen Bereich vorhanden“ ohne Link und ohne Gerätedaten.
- G: Seriennummer schon vorhanden. T: Warnung, Zeile abgewählt, wählbar.
- G: Gerätegruppe „Leiter“. T: Prüfart „Wiederkehrende Prüfung“ aus dem Katalog (mit Kennzeichen „Entwurf“, wenn nicht freigegeben); unbekannte Gruppe → „Sonstiges“ mit Hinweis.
- G: Gruppe Lastaufnahmemittel (zwei Prüfarten), Datum 12.03.2026. T: „Datum gilt für: Wiederkehrende Prüfung“, Rissprüfung „Prüfdatum unbekannt“.
- G: Vorschau. W: Kategorie in Zeile 4 per Auswahl ändern. T: Zeile 4 neu geprüft.

**US-49 Übernahme bestätigen und Protokoll (R-27, R-24, F-54, F-56, Must, I4a)** – Als VER will ich die geprüften Zeilen bewusst bestätigen und danach sehen, was angelegt wurde.
- G: Vorschau mit 8 bereiten Zeilen, 1 Warnung, 3 Fehlern. T: Knopf „8 Geräte anlegen“; Fehlerzeilen nicht wählbar. W: eine Zeile abwählen, bestätigen. T: genau 7 Geräte mit Prüfarten und je einem Token angelegt; Weiterleitung auf `/import/{id}` mit Liste und Hinweis „Fristen freigeben“.
- G: zwischen Vorschau und Bestätigung legt jemand eine der Inventarnummern an. W: bestätigen. T: nichts gespeichert, Vorschau zeigt den neuen Fehler.
- G: Import fertig. T: Ereignis `geraete_importiert` (Organisation) und je Gerät `geraet_angelegt` mit `importId`; Verlauf des Geräts zeigt „Gerät angelegt (Import vom …)“.
- G: ADM. T: `/import/verlauf` zeigt alle Importe; VER nur eigene. Keine Originaldatei abrufbar.
- G: veränderte Tabelle (Signatur falsch) per Hand an `importUebernehmen`. T: abgelehnt, nichts gespeichert.

**US-50 Herkunft und Fristen nach Import (R-19, R-04, F-55, Must, I4a)** – Als SIF will ich, dass importierte Daten ihre Herkunft zeigen und keine Frist aus der Datei geraten wird.
- G: importiertes Gerät mit Datum. T: Geräteakte „Letzte Prüfung {Datum} · Import aus Datei“; Prüfart ohne freigegebene Frist → „Frist über GBU festlegen“ bzw. Katalogvorschlag zur Freigabe; `frist` ist leer.
- G: Spalte „Prüfintervall“ als Herstellerfrist zugeordnet, ohne Bestätigung oder ohne Quelle. T: Fehler, keine Übernahme. Mit Bestätigung und Quelle „Betriebsanleitung“. T: Herstellerfrist 12 Monate, Quelle „Betriebsanleitung (Import inventar.xlsx)“; wirksam erst nach Freigabe des Vorschlags `hersteller`.
- G: Zelle „ca. 2023“. T: „Prüfdatum unbekannt“, Herkunft `unbekannt`, kein geschätztes Datum.

**US-51 KI-Import einschalten (P-12, F-58, R-43, Must, I4b)** – Als ADM will ich den KI-Import bewusst und nachvollziehbar ein- und ausschalten.
- G: Supabase-Modus ohne `ANTHROPIC_API_KEY`. T: keine Seite `/admin/ki` (404), kein Tab, keine KI-Knöpfe im Import; Excel-Import funktioniert.
- G: Schlüssel gesetzt, Einstellung aus. T: nur ADM sieht `/admin/ki` mit Zustimmungstext; VER sieht im Import keine KI. W: ohne Checkbox einschalten. T: Feldfehler. W: mit Checkbox. T: aktiv, Ereignis `ki_import_eingestellt` mit Version und Modell; ADM und VER sehen KI-Knöpfe.
- G: Demo-Modus. T: `/admin/ki` vorhanden, Default aus, einschaltbar; Fake-Adapter.
- G: VER ruft Action `kiImportEinstellen`. T: abgelehnt.

**US-52 KI-Spaltenvorschlag für unklare Excel-Dateien (F-60, F-61, Should, I4b)** – Als VER will ich bei einer Datei mit ungewöhnlichen Spaltenköpfen einen KI-Vorschlag für die Zuordnung, damit ich schneller zur Vorschau komme.
- G: KI aktiv, Datei mit Köpfen „Ding“, „Nr. intern“, „Wann zuletzt angeschaut“, „Verantwortlicher“. W: „Spalten mit KI zuordnen“. T: Vorschlag mit Konfidenz; die Spalte „Verantwortlicher“ wurde vor dem Aufruf entfernt (Hinweis „1 Spalte entfernt“); Werte kommen aus der Datei, Herkunft `import`.
- G: Fake-Adapter mitgeschnitten. T: Eingabe enthält keinen Demo-Personennamen, keine E-Mail-Adresse, keine Spalte „Verantwortlicher“, höchstens 5 Datenzeilen.
- G: Tageslimit erreicht. T: Meldung, Excel-Import ohne KI weiter möglich.

**US-53 KI-Vorschlag aus PDF und Typenschild-Foto (F-60–F-62, Should, I4b)** – Als VER will ich aus einer PDF-Inventarliste oder einem Typenschild-Foto Stammdaten vorschlagen lassen und sie in derselben Vorschau bestätigen.
- G: PDF mit Textebene, Zeile „Prüfer: Hans Beispiel, geprüft am 12.03.2026“. W: hochladen. T: an die KI geht der Text mit „Prüfer: [entfernt]“; Vorschlag übernimmt das Datum nur mit Zitat „geprüft am 12.03.2026“, Herkunft `ki_vorschlag`; Zeilen sind als „KI-Vorschlag“ markiert und abgewählt.
- G: KI liefert ein Datum ohne passendes Zitat oder ein Feld `frist`/`intervall`. T: Datum → „Prüfdatum unbekannt“, Fristfeld verworfen; keine Frist gesetzt.
- G: gescanntes PDF ohne Text. T: Meldung „keinen lesbaren Text“, kein KI-Aufruf, kein Zähler.
- G: Foto ohne gesetzte Pflicht-Checkbox. T: Feldfehler, kein Aufruf. Mit Checkbox. T: ein Vorschlag, nie ein Prüfdatum.
- G: Gerätegruppe mit Konfidenz 0,92 bzw. 0,55. T: 0,92 vorausgewählt mit „KI-Vorschlag (92 %)“; 0,55 nur als Hinweis, Feld „Sonstiges“.

**US-54 Speicherung und Grenzen (F-63, F-64, R-43, Must, I4b)** – Als Datenschutzbeauftragter des Pilotkunden will ich, dass Originaldateien nicht gespeichert werden und Kosten begrenzt sind.
- G: beliebiger KI- oder Datei-Import. T: kein Storage-Objekt, keine Datei-Spalte in der Datenbank, keine Inhalte in Logs; Protokoll nur mit Name, Typ, Größe, SHA-256.
- G: 21. KI-Aufruf am Tag im Betrieb. T: abgelehnt ohne Anbieter-Aufruf; anderer Betrieb nicht betroffen.
- G: Zählerdatensätze. T: ohne Benutzer-ID oder Namen.

**Pilot-Gates (kein Code):** G-1 Katalogeinträge der Pilotgeräte vom Sicherheitsingenieur freigegeben (R-40). G-2 AVV, TOM, Unterauftragsverarbeiter-Liste unterschrieben (R-42). G-3 Supabase-Projekt in EU-Region (R-43). G-4 Betriebsrat informiert, Betriebsvereinbarung oder schriftlicher Verzicht, bevor im Pilot der erste Mitarbeiter eingeladen wird (R-44; Grundlage: F-27 und Datenkatalog §6a). Ohne Betriebsrat: schriftliche Bestätigung der Geschäftsführung, dass keiner besteht. G-5 Migrationen I1+I2+I3M (inkl. `20261129000000_review_i3m.sql`) gegen echte Supabase eingespielt (I3M inkl. `pg_cron`-Job für F-27; keine WARNING „READYLOOP F-27“ beim Einspielen, `cron_pseudonymisierung.test.sql` grün), pgTAP-RLS-Tests (`supabase test db`) grün, E-Mail-Vorlagen (Einladung, Passwort) und SMTP-Absender mit EU-Anbieter eingerichtet – vor dem ersten echten Datensatz. **G-6 (vor der ersten echten Erinnerungs-Mail, I3):** Resend-Konto mit Senderegion EU, Absenderdomain mit SPF, DKIM und DMARC verifiziert, Öffnungs-/Klick-Tracking aus; Resend mit AVV in der Unterauftragsverarbeiter-Liste (G-2, Q-55); `CRON_SECRET` (≥ 32 Zeichen), `RESEND_API_KEY`, `MAIL_ABSENDER`, `MAIL_ABMELDE_SECRET` (≥ 32 Zeichen), `RESEND_WEBHOOK_SECRET` und `NEXT_PUBLIC_SITE_URL` (Produktions-URL, Pflicht) gesetzt, Webhook eingerichtet; Vercel Cron mit beiden Einträgen (05:00 und 05:20 UTC) aktiv; Migration I3 eingespielt mit `pg_cron` **und** `pg_net`, Vault-Secrets `readyloop_cron_url` und `readyloop_cron_secret` angelegt, keine WARNING „READYLOOP F-36“, `cron_erinnerungen.test.sql` grün (Jobs `readyloop_erinnerungen`, `readyloop_erinnerungen_fortsetzung`, `readyloop_mail_pseudonymisieren`); Probeaufruf der Cron-Route mit gültigem Bearer antwortet nicht 503; ein Probelauf mit Pilotdaten im Modus `vorschau` von Sifa gegengelesen; Betriebsrat über MA-Hinweis und Protokoll informiert (Datenkatalog §6a, G-4). **G-5a (vor dem ersten echten Import, I4a):** Migration `…_import.sql` eingespielt, pgTAP `rls_import.test.sql` grün, `IMPORT_SIGNATUR_SECRET` (≥ 32 Zeichen) gesetzt; ein Probeimport mit einer echten Liste des Pilotkunden im Demo-Modus durchgespielt. **G-7 (bevor `ANTHROPIC_API_KEY` in einer Umgebung mit echten Daten gesetzt wird, I4b):** AVV/DPA mit Anthropic abgeschlossen und Anthropic in der Unterauftragsverarbeiter-Liste (G-2); Datenregion und Drittlandübermittlung geklärt und dokumentiert (Verarbeitungsort, Rechtsgrundlage SCC bzw. Angemessenheitsbeschluss, Zero-Data-Retention angefragt); schriftliche Zustimmung des Pilotkunden (Geschäftsführung, DSB) zum KI-Import mit dem Zustimmungstext aus F-58 inkl. Restrisiko Fotos (Q-78); Ausgabenlimit im Anthropic-Konto gesetzt; `KI_MODELL` festgelegt; Namensentfernung mit drei echten (geschwärzten) Pilotdateien geprüft; Betriebsrat informiert, dass keine Mitarbeiterdaten an die KI gehen (G-4).

## 5. Datenmodell

Entitäten (I1 fett; übrige ab I2+):

| Entität | Kernfelder | Beziehung |
|---|---|---|
| **organisation** | name, bg | 1:n standort, bereich, mitgliedschaft, geraet |
| **standort** | name | n:1 organisation; Pilot genau einer |
| **bereich** | name, einsatzort | n:1 standort |
| **mitgliedschaft** | benutzer_id (auth.users), anzeigename, rolle; I2: email, aktiv, pruefer_typen[] | n:1 organisation; Prüfer hat je Betrieb eine Mitgliedschaft; unique (organisation, benutzer) |
| **bereich_verantwortung** | mitgliedschaft_id, bereich_id | n:m Verantwortlicher ↔ Bereich |
| **katalog_eintrag** | schluessel, version, geraetegruppe, pruefart, einsatzort?, intervall_monate?, stufe, fundstelle, quelle_url, pruefer_typen, freigabestatus, freigegeben_von/am | global, ohne Betriebsbezug; unique (schluessel, einsatzort, version) |
| **geraet** | bereich_id, bezeichnung, inventarnummer, geraetegruppe, kategorie, hersteller, typ, seriennummer, baujahr, einsatzort?, betriebsstatus; I3M: zugeordnet_an? (Benutzer-ID eines MA, nur bei kategorie `personenbezogen`, F-22) | n:1 bereich |
| **geraet_pruefart** | geraet_id, katalog_schluessel?, bezeichnung, herstellerfrist_monate?, herstellerfrist_quelle?, frist_* (Snapshot), letzte_pruefung?, letzte_pruefung_herkunft, zugewiesener_pruefer_id?; I2: gbu_dokument_titel?, gbu_dokument_url? | n:1 geraet |
| **nachweis** | geraet_pruefart_id, pruefdatum, ergebnis, pruefumfang, pruefer_name, pruefer_benutzer_id?, unterschrift_im_pdf, pdf_pfad, pdf_sha256, erfasst_von/am; I2: pdf_dateiname, frist_empfehlung_monate? | n:1 geraet_pruefart; nur INSERT |
| **ereignis** | typ, geraet_id?, akteur_id, akteur_name, zeitpunkt, daten (jsonb) | n:1 organisation; nur INSERT per Trigger |
| anlass (I2) | geraet_id, geraet_pruefart_id, art, datum, beschreibung, erfasst_von/_name/_am, aufgehoben_von/_name/_am?, aufhebungsgrund? | n:1 geraet_pruefart; INSERT + einmaliges Aufheben; „offen“ wird berechnet (F-10) |
| mangel (I2) | geraet_id, geraet_pruefart_id?, nachweis_id?, beschreibung, schwere, termin, status, verantwortlich_id?, erfasst_von/_name/_am, kenntnis_von/_name/_am?, behoben_am?, behoben_durch?, behebung?, behebung_erfasst_von/_name/_am? | n:1 geraet, n:1 geraet_pruefart?, n:1 nachweis?; nur Statusübergänge F-14 |
| erinnerung_einstellung (I3) | bereich_id (PK), staffel_tage int[], eskalation_verantwortlicher/_sifa/_admin int, sifa_in_kopie, sifa_empfaenger uuid[]?, admin_empfaenger uuid[]? (null = alle aktiven), geaendert_von/_name/_am | 1:1 bereich; fehlt → Standard; INSERT/UPDATE nur ADM; kein DELETE |
| mail_abmeldung (I3) | benutzer_id, art (`pruefer_woche` \| `ma_hinweis`), abgemeldet bool, geaendert_am | n:1 organisation; unique (organisation, benutzer, art); nur die Person selbst (RLS) bzw. Service per Token; kein DELETE |
| erinnerung_lauf (I3, ohne Betriebsbezug) | lauf_datum, ausloeser, status (`laeuft` \| `fertig` \| `teilweise` \| `fehler`; `teilweise` = Zeitbudget erschöpft, F-36), gestartet_am, beendet_am? | global; nur `service_role`; partieller Unique-Index (lauf_datum) where status = 'laeuft' |
| mail_versand (I3) | lauf_id, lauf_datum, art, empfaenger_benutzer_id?, status, versuche, anbieter_id?, fehler_code? (inkl. `abgebrochen`, F-36), posten_anzahl (inkl. Posten „in Summe“), erstellt_am, versendet_am?, status_am, pseudonymisiert_am? | n:1 organisation, n:1 erinnerung_lauf; unique (organisation, empfaenger, lauf_datum); **kein Betreff, kein Inhalt, keine Adresse**; nur Statusfortschritt (F-41) |
| erinnerung_posten (I3) | versand_id, schluessel, art, stufe, geraet_id, geraet_pruefart_id?, bereich_id, bezug_datum?, rolle, empfaenger_benutzer_id?, in_summe (Posten ab Platz 51, nur in Summe genannt, gilt als erinnert, F-33) | n:1 mail_versand; unique (versand_id, schluessel); nur INSERT; `ma_hinweis` nach 90 Tagen ohne Empfänger |
| geraet_token (I3M) | geraet_id, token (22 Zeichen base64url, unique), aktiv, erstellt_am, deaktiviert_am? | n:1 geraet; genau ein aktiver Token je Gerät (partieller Unique-Index); entsteht per Trigger beim Anlegen; NFC nutzt ab I5 denselben Token |
| uebernahme (I3M) | geraet_id, benutzer_id?, benutzer_name?, von, bis?, ende_art?, beendet_von?, pseudonymisiert_am? | n:1 geraet; höchstens eine offene je Gerät (partieller Unique-Index `bis is null`); INSERT, einmaliges Beenden, Pseudonymisierung nach 90 Tagen (F-23, F-27); kein DELETE |
| pruefer_qualifikation (später) | mitgliedschaft_id, typ, nachweis, gueltig_bis | I2 vereinfacht: `mitgliedschaft.pruefer_typen` (Q-22) |
| geraet_import (I4a) | quelle (`datei`; I4b `ki_tabelle`, `ki_dokument`), dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt, angelegt, erstellt_von/_name/_am; I4b: ki_modell? | n:1 organisation; 1:n geraet (`geraet.import_id`); nur INSERT (über RPC `geraete_importieren`); **keine Datei, kein Inhalt** (F-50, F-64) |
| geraet (Ergänzung I4a) | import_id? | n:1 geraet_import; gesetzt nur beim Import |
| geraet_pruefart (Ergänzung I4a/I4b) | letzte_pruefung_herkunft zusätzlich `import` (I4a), `ki_vorschlag` (I4b) | Check `letzte_pruefung is null ⇔ herkunft = 'unbekannt'` bleibt |
| ki_einstellung (I4b) | organisation_id (PK), aktiv, zustimmung_version?, modell?, geaendert_von/_name/_am | 1:1 organisation; fehlt → aus; INSERT/UPDATE nur ADM; kein DELETE |
| ki_aufruf (I4b) | organisation_id, zeitpunkt, datum (Europe/Berlin), quelle (`tabelle` \| `pdf` \| `bild`), modell, status (`reserviert` \| `ok` \| `fehler` \| `abgelehnt`), token_ein?, token_aus? | n:1 organisation; **ohne Benutzer** (R-45); nur über RPCs `ki_aufruf_reservieren`/`ki_aufruf_abschliessen`; Tageslimit F-63 |

Ereignisse I1: `geraet_angelegt`, `frist_freigegeben` (alte und neue Frist in `daten`), `nachweis_erfasst`. I2: siehe F-19. I3M: siehe F-28 (Übernahmen bewusst ohne Ereignis). I3: `erinnerung_einstellung_gespeichert` (F-42; Versand bewusst ohne Ereignis). I4a: `geraete_importiert`, `geraet_angelegt` + `importId` (F-56). I4b: `ki_import_eingestellt`, `geraete_importiert` mit KI-Quelle (F-65; KI-Aufrufe ohne Ereignis). Später: `export_erstellt` (I4).

RPCs I4a (Details Backlog BE-34): `geraete_importieren(p_import jsonb, p_geraete jsonb) returns uuid` – `security invoker` (RLS auf `geraet`/`geraet_pruefart` greift je Zeile), eine Transaktion, alles oder nichts; `import_dubletten(p_org uuid, p_inventarnummern text[], p_seriennummern text[]) returns jsonb` – `security definer`, nur ADM/VER der Organisation, je Array ≤ 500, liefert nur vorhandene Werte und die Geräte-ID nur im Geltungsbereich (`app.sieht_geraet`). RPCs I4b (BE-40): `ki_aufruf_reservieren(p_org uuid, p_quelle text, p_modell text) returns uuid` (null bei erreichtem Limit, atomar), `ki_aufruf_abschliessen(p_id uuid, p_status text, p_token_ein int, p_token_aus int)`, `ki_bekannte_namen(p_org uuid) returns text[]` (security definer, nur ADM/VER; Anzeigenamen aller Mitgliedschaften und Prüfernamen aus Nachweisen – nur für die Namensentfernung, F-61).

RPCs I3 (Details Backlog BE-27): `erinnerung_lauf_starten`, `erinnerung_lauf_beenden`, `erinnerung_versand_reservieren`, `erinnerung_versand_status`, `mail_abmelden_system` – nur `service_role`; `mail_protokoll(…)` – `security definer`, nur ADM/SIF der Organisation, maskiert MA-Hinweise (F-41). Jobs: `readyloop_erinnerungen` (`pg_cron` + `pg_net`, Mo–Fr 05:00 UTC → `/api/cron/erinnerungen`), `readyloop_mail_pseudonymisieren` (täglich 03:20 Europe/Berlin).

RPCs (Supabase, `security invoker`, damit RLS greift und mehrere Schreibvorgänge eine Transaktion sind): `geraet_anlegen`, `frist_setzen`, `geraet_verschieben`, `betriebsstatus_setzen`, `mitglied_speichern`; I3M: `etikett_erneuern`. Begründungen und Nachweisbezug gelangen über `set_config('readyloop.kontext', …, true)` in die Ereignis-Trigger.

RPCs I3M mit `security definer` (bewusste Ausnahme, weil MA und anonyme Aufrufer keine SELECT-Rechte auf Fachtabellen haben; jede Funktion prüft Mitgliedschaft und Regeln selbst und liefert nur Felder der öffentlichen Ansicht): 
- `geraet_oeffentlich(p_token text, p_organisation uuid default null) returns jsonb` – einzige Funktion mit `grant execute … to anon`. `null` bei falschem Format, unbekanntem oder inaktivem Token. Liefert Status-JSON ohne interne IDs (F-24) plus `organisation_name`. `p_organisation` = aktuelle Organisation der Sitzung (anon: `null`); nur wenn sie die Geräte-Organisation ist und der Aufrufer (`auth.uid()`) dort aktives Mitglied ist, zusätzlich `geraet_id` und `gleiche_organisation`. Aufruf nur mit `p_token` bleibt gültig.
- `ma_kurzansichten(p_org, p_art, p_suche, p_ids)` – nur aktives MA-Mitglied von `p_org`; Status-JSON plus `geraet_id` auf oberster Ebene, `bereich_name`, `zugeordnet_mir`, `offene_uebernahme` (`seit` nur bei eigener).
- `uebernahme_starten(p_geraet)`, `uebernahme_beenden(p_geraet)`.
- `uebernahmen_verlauf(p_geraet uuid)` – nur ADM der Geräte-Organisation, genau ein Gerät, nur abgeschlossene Übernahmen mit Person und Ende innerhalb der letzten 90 Tage, neueste zuerst; Spalten ohne `beendet_von`. Kein Parameter für Person, keine Liste über mehrere Geräte. Für Nicht-Admins leer.
- Hilfsfunktion `app.geraet_status_json(p_geraet)` (nicht ausführbar für `anon`/`public`) erzeugt das gemeinsame Status-JSON; gespiegelt in `StatusRohdaten` (Backlog §7.7).
- Job `app.uebernahmen_pseudonymisieren()` täglich per `pg_cron` (F-27).

Speicherung PDF: Supabase Storage, privater Bucket `nachweise`, Pfad `{organisation_id}/{geraet_id}/{geraet_pruefart_id}/{nachweis_id}.pdf` (Prüfart im Pfad, damit Storage-Rechte pro Prüfart greifen).

## 6. Rechte-Matrix

Rollenebene = `can(rolle, aktion)`. Geltungsbereich zusätzlich: ADM/SIF ganze Organisation · VER eigene Bereiche · PRF nur Prüfarten mit `zugewiesener_pruefer_id` = eigene Benutzer-ID · MA: keine Geräteakte; „Meine Geräte“ (zugeordnet oder offene eigene Übernahme) und Kurzansicht aller Geräte der Organisation mit den Feldern der öffentlichen Ansicht (I3M). `imGeltungsbereich` bleibt für MA `false`. Nur aktive Mitgliedschaften zählen (I2). Stand I4b (geplant); I3K ändert keine Rechte (nur Darstellung, F-44). Code: `src/domain/rechte.ts`, Vertrag `docs/backlog.md` §5.3, §7.3, §9.3, §13.3 und §15.3.

| Aktion | ADM | SIF | VER | PRF | MA |
|---|---|---|---|---|---|
| geraet.lesen (Geräteakte, Liste) | ✓ | ✓ | ✓ Bereich | ✓ zugewiesen | – |
| geraet.anlegen | ✓ | – | ✓ Bereich | – | – |
| geraet.bearbeiten (I2: verschieben, Betriebsstatus) | ✓ | – | ✓ Bereich (verschieben: Quelle und Ziel eigene Bereiche) | – | – |
| frist.freigeben (inkl. GBU-Verweis I2) | – | ✓ | ✓ Bereich | – | – |
| nachweis.lesen | ✓ | ✓ | ✓ Bereich | ✓ zugewiesen | – |
| nachweis.erfassen (inkl. Frist-Empfehlung I2) | – | – | ✓ Bereich | ✓ zugewiesen | – |
| pruefaufgaben.lesen | – | – | – | ✓ | – |
| pruefer.zuweisen (I2) | ✓ | – | ✓ Bereich | – | – |
| anlass.erfassen (I2, inkl. aufheben) | – | ✓ | ✓ Bereich | – | – |
| mangel.lesen (I2) | ✓ | ✓ | ✓ Bereich | ✓ zugewiesene Prüfart | – |
| mangel.erfassen (I2; MA ab I3M als „Mangel melden“) | – | ✓ | ✓ Bereich | ✓ zugewiesene Prüfart, ohne Verantwortlichen | ✓ jedes Gerät der Organisation, ohne Prüfart, ohne Verantwortlichen, Termin automatisch (F-26); nur Action `mangelMelden` |
| mangel.bearbeiten (I2: Kenntnis, Behebung) | ✓ | ✓ | ✓ Bereich | – | – |
| verlauf.lesen | ✓ | ✓ | ✓ Bereich | – | – |
| katalog.lesen | ✓ | ✓ | ✓ | ✓ | ✓ |
| katalog.freigeben | – | – | – | – | – |
| bereich.verwalten (I2) | ✓ | – | – | – | – |
| mitglied.verwalten (I2, inkl. Prüfer einladen) | ✓ | – | – | – | – |
| organisation.wechseln (implizit) | eigene Mitgliedschaften | ← | ← | ← | ← |
| export (I4) | ✓ | ✓ | ✓ Bereich | – | – |
| meine_geraete.lesen (I3M) | – | – | – | – | ✓ eigene (zugeordnet, offene eigene Übernahme) |
| geraet.suchen (I3M, Kurzansicht) | – | – | – | – | ✓ ganze Organisation, nur Felder der öffentlichen Ansicht + Anzahl offener Mängel |
| geraet.uebernehmen (I3M, inkl. zurückgeben) | – | – | – | – | ✓ nur `wechselnd`, `in_betrieb`, nicht „nicht verwenden“; zurückgeben nur eigene |
| geraet.zuordnen (I3M: personenbezogen zuordnen/lösen, fremde Übernahme beenden) | ✓ | – | ✓ Bereich | – | – |
| Halter und Zuordnung mit Namen sehen (I3M, Teil von geraet.lesen) | ✓ | ✓ | ✓ Bereich | – | nur eigene; sonst „andere Person“ |
| uebernahmen.lesen (I3M: abgeschlossene Übernahmen, ≤ 90 Tage nach Ende, je Gerät, ohne beendende Person; Supabase nur über RPC `uebernahmen_verlauf`) | ✓ ein Gerät | – | – | – | – |
| etikett.verwalten (I3M: drucken, erneuern) | ✓ | – | ✓ Bereich | – | – |
| mitarbeiter.einladen (I3M) | ✓ | – | ✓ nur Rolle `mitarbeiter` | – | – |
| Öffentliche QR-Seite `/g/{token}` (I3M) | jeder, auch ohne Login | ← | ← | ← | ← |
| erinnerung.einstellen (I3: Staffel, Eskalation, Empfänger je Bereich, F-39) | ✓ | – | – | – | – |
| erinnerung.protokoll (I3: Versandprotokoll, F-41; MA-Hinweise maskiert) | ✓ | ✓ | – | – | – |
| mail.vorschau (I3: `/admin/mails`, Lauf manuell; nur Mail-Modus `vorschau`) | ✓ | – | – | – | – |
| geraet.importieren (I4a: Excel/CSV-Import, Import-Protokoll; I4b: KI-Import nutzen, wenn verfügbar F-58) | ✓ alle Bereiche, alle Importe | – | ✓ nur eigene Bereiche, nur eigene Importe | – | – |
| ki.einstellen (I4b: KI-Import ein-/ausschalten, nur bei `kiModus() ≠ null`) | ✓ | – | – | – | – |
| benachrichtigung.eigene (I3: eigene Mails ansehen, F-40) | ✓ ansehen (Pflicht) + Einstellungen aller Bereiche lesend | ✓ ansehen (Pflicht) + Einstellungen aller Bereiche lesend | ✓ ansehen (Pflicht) + Einstellungen eigener Bereiche lesend | ✓ `pruefer_woche` ab-/anbestellen | ✓ `ma_hinweis` ab-/anbestellen |
| Empfang `frist_digest` (Pflicht, F-31/F-32) | `e_admin` (Auswahl oder alle) | Kopie Vorlauf/`e_verantwortlicher` (wenn `sifaInKopie`), zuständig `e_sifa`, Ersatz bei Bereich ohne VER | ✓ Bereich: Vorlauf, `e_verantwortlicher`; Kopie ab `e_sifa` | – | – |
| Empfang `pruefer_woche` (F-34) | – | – | – | ✓ zugewiesene fällige Prüfarten | – |
| Empfang `ma_hinweis` (F-35) | – | – | – | – | ✓ nur eigene Geräte |
| Abmelden per Mail-Link ohne Login (F-40) | jeder mit gültigem Token, nur die Art und Organisation aus dem Token | ← | ← | ← | ← |
| nachweis.loeschen, mangel.loeschen, anlass.loeschen, uebernahme.loeschen, mail_versand/erinnerung_posten löschen | – | – | – | – | – |

`katalog.freigeben` hat keine Rolle im Betrieb; Katalogfreigabe läuft plattformseitig (Migration/Service-Role) mit Name, Datum, Version des Sicherheitsingenieurs.

RLS-Ausnahme I2: `bereich_verantwortung` erhält als einzige Tabelle eine DELETE-Policy (nur ADM), damit Bereichszuordnungen geändert werden können; jede Änderung erzeugt `mitglied_gespeichert` mit der neuen Bereichsmenge (Q-19). Nachweis, Ereignis, Mangel, Anlass bleiben ohne DELETE.

RLS I3M (Kurzfassung, Details Backlog BE-19):
- MA haben **keine** SELECT-Policy auf `geraet`, `geraet_pruefart`, `nachweis`, `anlass`, `mangel`, `ereignis`, `geraet_token`. Sie lesen nur über `ma_kurzansichten` (security definer, nur öffentliche Felder).
- `uebernahme` SELECT: **nur offene Zeilen** (`bis is null`) – MA nur eigene offene; ADM und SIF offene der Organisation; VER offene im Bereich; PRF keine. Abgeschlossene Zeilen liest niemand direkt, auch ADM nicht; ADM erhält den Verlauf nur über `uebernahmen_verlauf(p_geraet)` (ein Gerät, ≤ 90 Tage, ohne `beendet_von`). Schreiben nur über `uebernahme_starten`/`uebernahme_beenden`, Trigger (Austritt) und den Pseudonymisierungs-Job.
- `mangel` INSERT zusätzlich für MA: `geraet_pruefart_id`, `nachweis_id`, `verantwortlich_id` null, `erfasst_von = auth.uid()`, Termin = heute + Tage nach Schwere.
- `geraet.zugeordnet_an` UPDATE: ADM oder VER (Bereich), Ziel aktives MA-Mitglied derselben Organisation, nur `personenbezogen`.
- `geraet_token` SELECT/INSERT/UPDATE: ADM, VER (Bereich); UPDATE nur `aktiv → false`.
- `mitgliedschaft` INSERT zusätzlich für VER, nur Rolle `mitarbeiter`, ohne Bereichszuordnung.
- `anon`: nur `execute` auf `geraet_oeffentlich(text, uuid)`; alle übrigen Funktionen (auch `app.geraet_status_json`, `ma_kurzansichten`, `uebernahmen_verlauf`) ausdrücklich `revoke execute … from anon, public`.

RLS I3 (Kurzfassung, Details Backlog BE-27):
- `erinnerung_einstellung`: SELECT ADM, SIF (Organisation), VER (eigene Bereiche); INSERT/UPDATE nur ADM; kein DELETE. Trigger schreibt `erinnerung_einstellung_gespeichert`.
- `mail_abmeldung`: SELECT/INSERT/UPDATE nur eigene Zeilen (`benutzer_id = auth.uid()` und aktives Mitglied der Organisation); kein DELETE.
- `mail_versand`, `erinnerung_posten`, `erinnerung_lauf`: RLS an, **keine** Policies für `authenticated`/`anon`; Lesen nur über `mail_protokoll` (ADM/SIF, maskiert), Schreiben nur über `service_role`-RPCs. Trigger erzwingen Unveränderlichkeit und Statusübergänge (F-41) auch für `service_role`.
- Alle neuen Funktionen `revoke execute … from public, anon`; System-RPCs zusätzlich `revoke … from authenticated`, `grant … to service_role`.

RLS I3K: unverändert (keine Migration).

RLS I4a (Kurzfassung, Details Backlog BE-34):
- `geraet_import`: SELECT ADM (Organisation), VER nur `erstellt_von = auth.uid()`; INSERT ADM oder VER, nur mit `erstellt_von = auth.uid()` (BEFORE-Trigger stempelt Name und Zeitpunkt); kein UPDATE, kein DELETE. Trigger AFTER INSERT schreibt `geraete_importiert`.
- `geraet`/`geraet_pruefart`: Policies unverändert; `import_id` muss auf einen Import derselben Organisation zeigen, den der Aufrufer angelegt hat (Check im RPC). `geraet_angelegt`-Trigger übernimmt `importId`.
- `import_dubletten` ist eine bewusste, eng begrenzte `security definer`-Ausnahme (wie I3M): Ein VER erfährt nur, **dass** eine Nummer im Betrieb existiert, nie Daten des fremden Geräts.

RLS I4b (Kurzfassung, Details Backlog BE-40):
- `ki_einstellung`: SELECT ADM und VER (Organisation; VER braucht nur `aktiv`), INSERT/UPDATE nur ADM; Trigger stempelt `geaendert_*` und schreibt `ki_import_eingestellt`; kein DELETE.
- `ki_aufruf`: RLS an, **keine** Policies für `authenticated`/`anon`; Schreiben und Zählen nur über `ki_aufruf_reservieren`/`ki_aufruf_abschliessen` (security definer, ADM/VER der Organisation; Limit atomar per `pg_advisory_xact_lock` je Organisation und Tag).
- `ki_bekannte_namen`: security definer, nur ADM/VER; Ergebnis verlässt den Server nie (nur Namensentfernung).
- Alle neuen Funktionen `revoke execute … from public, anon`.

## 6a. Datenkatalog Mitarbeiter (Baustein Betriebsrats-Paket R-44, G-4)

| Datum | Zweck | Wer sieht es | Speicherdauer |
|---|---|---|---|
| Name, E-Mail, Rolle, aktiv | Anmeldung, Einladung | ADM; VER (Liste `/mitarbeiter`) | bis Deaktivierung; danach Name in Ereignissen/Mängeln wie andere Rollen |
| Zuordnung personenbezogenes Gerät (aktuell) | MA sieht Prüfstatus seiner PSA/Werkzeuge | ADM, SIF, VER (Bereich), MA selbst | bis Lösen oder Austritt; keine Historie mit Person |
| Offene Übernahme (Halter, seit) | Gerät auffinden, Prüfung veranlassen | ADM, SIF, VER (Bereich), MA nur die eigene; andere MA nur „Wird von einer anderen Person genutzt“ | bis Ende der Übernahme |
| Abgeschlossene Übernahme (Person, von, bis, Ende-Art) | Unfall- und Schadensaufklärung | nur ADM, je Gerät in der Geräteakte (Supabase nur über `uebernahmen_verlauf`, kein direkter Tabellenzugriff); MA, SIF, VER, PRF nicht – auch nicht die eigenen | Anzeige höchstens 90 Tage nach Ende (unabhängig vom Job); täglicher Job entfernt danach Person und Namen |
| Beendende Person einer Übernahme (`beendet_von`, Benutzer-ID) | technische Nachvollziehbarkeit des Endes (Übergabe, Beenden durch Verwaltung) | niemand in der App | wie abgeschlossene Übernahme: nach 90 Tagen entfernt |
| Gemeldeter Mangel (Name des Melders, Zeitpunkt, Beschreibung) | Rückfragen, Sicherheitsdokumentation (R-12) | ADM, SIF, VER (Bereich) | wie Mängel (unbefristet, R-02/Q-12) |
| Login-Zeitpunkte | Betrieb der Anmeldung | nur Plattform (Supabase-Auth-Protokoll), nicht in der App | nach Supabase-Standard; in AVV/TOM benennen (G-2) |
| Hinweis-Mail „Nicht verwenden“ (I3: Empfänger, Datum, Status; im Posten Gerät und Zustandskennung) | Hinweis nur einmal je Zustand senden (Idempotenz), Zustellfehler beheben | niemand in der App mit Gerät; ADM/SIF sehen im Protokoll nur „Mitarbeiter/in“, den Namen nur bei Zustellproblem | Empfänger nach 90 Tagen entfernt (täglicher Job), Rest unbefristet |
| Abmeldung von Hinweis-Mails (Art, Status, Zeitpunkt) | Wunsch der Person umsetzen | nur die Person selbst | bis Widerruf; Austritt beendet den Empfang ohnehin |
| E-Mail-Adresse und Mailinhalt beim Versanddienst (Resend) | Zustellung | Versanddienst als Unterauftragsverarbeiter (AVV, G-2/G-6); nicht in der Readyloop-Datenbank | nach AVV des Versanddienstes; in G-6 festhalten |
| Import-Protokoll (I4a/I4b: wer hat wann welche Datei importiert) | Nachvollziehbarkeit der Ersterfassung (R-24) | ADM; VER nur eigene Importe | unbefristet wie Ereignisse |

Nicht erhoben: Standort, Gerätedaten des Handys, Nutzungsdauer, Scans ohne Aktion, Zahl der Meldungen oder Übernahmen je Person; in I3 zusätzlich keine Öffnungs- oder Klickverfolgung von Mails. I3K ändert am Datenkatalog nichts. I4b: An die KI gehen keine Mitarbeiterdaten (Namensentfernung F-61); KI-Aufrufe werden ohne Person gezählt (F-63).

## 7. Offene Fragen (mit Default)

| # | Frage | Default bis zur Klärung |
|---|---|---|
| Q-1 | Reicht für § 14 Abs. 7 (Unterschrift/elektronische Signatur) ein PDF mit Unterschrift plus Login-Bestätigung? | Ja: PDF-Upload Pflicht + Bestätigung „PDF enthält Unterschrift“. Qualifizierte E-Signatur nicht im MVP. Jurist klären |
| Q-2 | Darf die Sifa Geräte anlegen und Nachweise erfassen? | Nein (Projektstand). Matrix in `rechte.ts`, Änderung ist eine Zeile |
| Q-3 | Reihenfolge Gesamtstatus `unbekannt` vor `gbu`? | Ja wie F-6; im Pilot mit Sifa prüfen |
| Q-4 | Vorlauf „bald fällig“ | Entschieden (I3, F-30): Status-Schwelle bleibt 30 Tage; 90/60/30 je Bereich gilt nur für Mails (F-31) |
| Q-5 | Wer gibt den Katalog frei, bis wann? | Kein Pilotstart, bevor die Einträge der Pilotgeräte freigegeben sind (G-1). Bis dahin GBU-Fristen |
| Q-6 | Ergebnis `nicht_bestanden`: Frist neu starten? | Nein. Letzte Prüfung bleibt, Status „vor Nutzung prüfen“ bis bestandene Nachprüfung, Führung zur Mängelerfassung (F-12). Mit Sifa im Pilot prüfen |
| Q-7 | Prüfer-Zuweisung je Prüfart oder je Gerät? | Je Prüfart (Elektro- und Kranprüfer unterscheiden sich) |
| Q-8 | Ebene Gebäude/Halle im Pilot nötig? | Nein; Bereich reicht. Im Interview prüfen |
| Q-9 | Demo-Modus in Produktion verhindern? | Entschieden (F-8): Demo nur ohne Supabase-Variablen und in Produktion zusätzlich nur mit `READYLOOP_DEMO=1`; teilweise Konfiguration = „unkonfiguriert“ |
| Q-10 | Webfonts (Space Grotesk, IBM Plex) beim Build ohne Netz? | CSS-Font-Stack ohne Laden bleibt. `next/font/local` entfällt in I2, weil keine Fontdateien im Repo liegen; erst wieder, wenn Dateien (mit Lizenz) eingecheckt werden |
| Q-11 | Intervalle in Tagen/Wochen (Kontrollen)? | I1 nur Monate; Kontrollen (R-14) bekommen eigenes Modell |
| Q-12 | Nachfrist nach Ausmusterung (R-02) | Standard: unbegrenzt aufbewahren; Kunde stellt ab I4 ein. Jurist klären |
| Q-13 | Elektro-Verlängerung bei Fehlerquote < 2 % (bis 12/24 Monate) | Nur per GBU-Frist mit Begründung; keine Automatik |
| Q-14 | Schreibt eine bestandene Anlassprüfung die letzte Prüfung fort (Frist startet neu)? | Ja, wie jeder bestandene Nachweis (F-7); der Prüfumfang im Nachweis dokumentiert, was geprüft wurde. Mit Sicherheitsingenieur klären, ob Anlassprüfungen mit reduziertem Umfang die wiederkehrende Prüfung ersetzen dürfen |
| Q-15 | Wer darf Mängel bearbeiten (Kenntnis, Behebung)? | ADM, SIF, VER (Bereich). Prüfer nur erfassen |
| Q-16 | Termin-Vorschlag je Schwere | gefährlich: heute, erheblich: +30 Tage, gering: +90 Tage; nur Vorbelegung, frei änderbar (≥ heute) |
| Q-17 | Macht ein offener gefährlicher Mangel das ganze Gerät „vor Nutzung prüfen“? | Ja (F-9), auch wenn der Mangel an einer Prüfart hängt; Technische Sperre bleibt MVP-Ausschluss |
| Q-18 | Dürfen VER Prüfer einladen? | Nein, nur ADM (`mitglied.verwalten`); VER weisen vorhandene Prüfer zu |
| Q-19 | DELETE auf `bereich_verantwortung` trotz „keine DELETE-Policy“? | Ja, einzige Ausnahme, nur ADM, protokolliert über `mitglied_gespeichert`. Alternative (Historisierung mit gültig_bis) erst bei Bedarf |
| Q-20 | Ausmustern in I2? | Nein; `ausgemustert` kommt mit der Aufbewahrungs-Nachfrist in I4 |
| Q-21 | GBU-Dokument je Prüfart oder je Gerätegruppe (US-22 alt)? Upload? | Je Prüfart, nur Titel + https-Link, kein Upload. Upload ggf. mit Betriebsanleitung in I4 |
| Q-22 | Prüferqualifikation mit Gültigkeit und Nachweisdokument? | I2 nur Typen an der Prüfer-Mitgliedschaft, Warnung ohne Block. Gültigkeit/Dokument nach Pilotfeedback |
| Q-23 | Einladung eines Benutzers, der schon ein Konto hat (Prüfer mehrerer Betriebe) | Mitgliedschaft anlegen, keine Mail; UI-Hinweis. Benachrichtigungs-Mail nicht in I3 (Q-56); kann später über den I3-`MailAdapter` laufen |
| Q-24 | Lassen sich pgTAP-Tests im Agentenlauf ausführen? | Nein (keine lokale Supabase/Docker). Tests werden geschrieben; Ausführung ist Gate G-5 vor Pilotstart |
| Q-25 | Darf ein Anlass zurückgenommen werden? | Ja, „aufheben“ mit Begründung ≥ 10 Zeichen durch SIF/VER; bleibt im Verlauf sichtbar |
| Q-26 | Darf nach einer Prüfung über den Stufe-B-Richtwert hinaus verlängert werden? | Ja, wie F-4: GBU-Frist mit Begründung und Fundstelle; Stufe A und Herstellerfrist bleiben harte Grenzen |
| Q-27 | SMTP für Einladungs- und Passwort-Mails | Supabase-Auth-Mails über eigenen SMTP eines EU-Anbieters (Teil von G-5); Supabase-Standard-SMTP nur für Tests |
| Q-28 | Wann endet eine Übernahme? (offen im Projektstand) | Durch Rückgabe, Übergabe an anderen MA, Beenden durch ADM/VER oder Austritt (F-23). Keine zeitliche Automatik im MVP, weil Schichtlängen je Betrieb verschieden sind und ein Auto-Ende den tatsächlichen Halter verschleiert. Im Pilot beobachten, ob vergessene Rückgaben stören; dann Option „Ende nach Schichtende“ |
| Q-29 | Übernahme eines Geräts mit „Nicht verwenden“? | Nicht möglich (Hinweis + „Mangel melden“). Die App soll die Nutzung eines überfälligen Geräts weder ermöglichen noch dem MA als Datensatz anhängen. Keine technische Sperre am Gerät (MVP-Ausschluss) |
| Q-30 | Übernahme bei Prüfstatus `unklar` (unbekannt, gbu)? | Möglich mit Hinweis vor dem Klick. Sonst wären in der Ersterfassungsphase viele Geräte nicht übernehmbar. Mit Sifa im Pilot prüfen |
| Q-31 | Wer sieht „wer hatte was wann“? | Nur ADM, je Gerät, 90 Tage (F-27). VER und SIF nur den aktuellen Halter. Betriebsrat entscheidet endgültig (G-4) |
| Q-32 | Speicherdauer abgeschlossener Übernahmen | 90 Tage, fest in I3M; konfigurierbar erst nach Pilot und Betriebsvereinbarung. Jurist/Datenschutzbeauftragter des Pilotkunden bestätigt |
| Q-33 | Mitarbeiter ohne E-Mail-Adresse | Kein Login im MVP; QR-Seite ohne Login; Mängel mündlich an VER. Später (nach Betriebsrat) Option Personalnummer + Einmal-PIN, kein Sammel-Login (sonst keine Zuordnung möglich) |
| Q-34 | Private E-Mail-Adressen für MA? | Dienstliche Adresse empfohlen (Hinweis im Formular). Private nur mit Einwilligung des MA; die App prüft das nicht. Im AVV-Gespräch klären |
| Q-35 | Darf der VER Mitarbeiter einladen und deaktivieren? | Einladen ja (nur Rolle MA), deaktivieren und Rolle ändern nur ADM. Grund: MA haben keinen Bereich; ein VER würde sonst Zugänge anderer Bereiche beenden |
| Q-36 | Dürfen VER/SIF/ADM selbst Geräte übernehmen (z. B. Meister)? | Nein im MVP; je Organisation hat ein Benutzer genau eine Rolle. Nach Pilot prüfen |
| Q-37 | Name des Melders bei MA-Mängeln sichtbar? | Ja für ADM, SIF, VER (Rückfragen), ohne Auswertung je Person. Option „anonym melden“ nur, wenn der Betriebsrat es verlangt |
| Q-38 | Nachweis-PDF auf der öffentlichen Seite? | Nein. PDFs können Unterschriften und weitere Namen enthalten; die Seite zeigt die Pflichtangaben als Text. Bei Bedarf zeigt der VER das PDF aus der Akte |
| Q-39 | Etikettenformat | A4, 3 × 8 à 70 × 37 mm (gängige Bogenetiketten), Browser-Druck. Etikettendrucker und wetterfeste Etiketten nach Pilotfeedback |
| Q-40 | Gemeinsam genutzte Büro-PCs | Kein „Angemeldet bleiben“, „Abmelden“ im Menü, Hinweis auf der Login-Seite. Sitzungs-Timeout in Supabase einstellen, soweit der Tarif es erlaubt (G-5) |
| Q-41 | Mangel melden ohne Login über die QR-Seite? | Nein in I3M (Missbrauch, keine Rückfrage möglich). Nach Pilot prüfen, besonders für Beschäftigte ohne E-Mail |
| Q-42 | Zuordnung an andere Rollen als MA? | Nein; nur MA haben „Meine Geräte“ |
| Q-43 | Mehrere Personen je personenbezogenem Gerät (Pool-PSA)? | Nein, höchstens eine. Pool-Geräte werden als `wechselnd` angelegt und übernommen |
| Q-44 | Benachrichtigung des vorherigen Halters bei Übergabe? | Keine (Push ausgeschlossen, E-Mail dafür nicht nötig). Er sieht das Gerät nicht mehr in „Meine Geräte“ |
| Q-45 | Kategorie eines Geräts nachträglich ändern (z. B. personenbezogen → wechselnd)? | Nicht in I3M; kommt mit der Stammdatenbearbeitung (I4). Bis dahin neu anlegen |
| Q-46 | Ende von Zuordnung und Übernahme beim Ausmustern (I4)? | Ausmustern löst Zuordnung und beendet Übernahme (`beendet_verwaltung`); Regel wird in I4 umgesetzt |
| Q-47 | „Eine Mail je Empfänger und Tag“ – je Betrieb oder über alle Betriebe einer Person (externe Sifa, Prüfer)? | Je Betrieb. Mandantentrennung (RLS, Betrieb im Betreff, Links in die richtige Organisation); externe Personen ordnen Mails so ihrem Kunden zu. Im Pilot nachfragen, ob Prüfdienstleister eine betriebsübergreifende Übersicht wollen (dann I6 mit Aufträgen) |
| Q-48 | Nach `e_admin` weitere Erinnerungen (z. B. wöchentlich), solange überfällig? | Nein. Die Geräteliste zeigt „Überfällig – nicht verwenden“ dauerhaft; Prüfer-Wochenübersicht läuft weiter. Wiederholungsmails erzeugen Gewöhnung. Im Pilot mit Sifa prüfen, ggf. Option „alle n Tage wiederholen“ je Bereich |
| Q-49 | Geschäftsführung ohne Readyloop-Konto als Eskalationsempfänger (freie E-Mail-Adresse)? | Nein. Geschäftsführung wird als ADM eingeladen und in der ADM-Auswahl gewählt. Grund: keine Adressen ohne Konto und Abmeldeweg, keine Fehlleitung, Links funktionieren nur mit Konto |
| Q-50 | Mail an den VER bei neu gemeldetem gefährlichem Mangel, neuem Anlass oder Status „Prüfdatum unbekannt“? | Nicht in I3 (Umfang Max 23.11.). Empfehlung: als nächstes kleines Paket einen Abschnitt „Neu: nicht verwenden“ in der Tagesmail des VER (gefährliche Mängel, Anlässe), weil der Lauf diese Zustände für F-35 ohnehin berechnet. Entscheidung Max |
| Q-51 | Laufzeit und Feiertage | Mo–Fr 05:00 UTC (06:00 MEZ / 07:00 MESZ), keine Feiertagslogik; was an Feiertagen fällig wird, kommt am Feiertag selbst. Bundeslandkalender erst bei Bedarf |
| Q-52 | Wochentag der Prüfer-Übersicht einstellbar? | Nein, Montag (Nachholung im Laufe der Woche). Einstellbar erst nach Pilotfeedback |
| Q-53 | Aufbewahrung des Versandprotokolls (`frist_digest`, `pruefer_woche`) | Unbefristet wie Ereignisse: Nachweis, dass die Fristenüberwachung organisiert war (Organisationspflicht). MA-Hinweise nach 90 Tagen ohne Empfänger (F-41). Datenschutzbeauftragter des Pilotkunden bestätigt |
| Q-54 | Service-Role-Schlüssel für Lauf, One-Click-Abmeldung und Webhook (Erweiterung F-8) | Ja, eng begrenzt nach F-43: eine Datei, ein Importeur, jede Abfrage mit `organisation_id`, Schreiben nur über `service_role`-RPCs, statischer Test auf Importstellen. Alternative (alles in Postgres per `pg_net` an Resend) verworfen: Mail-Vorlagen und Tests gehören in TypeScript |
| Q-55 | Resend (US-Anbieter) trotz Q-27 „EU-Anbieter“? | Resend wie im Projektstand-Stack, Senderegion EU, AVV und Standardvertragsklauseln, Eintrag in die Unterauftragsverarbeiter-Liste (G-6). Mailinhalt ohne Personennamen (F-38) verringert das Risiko. Der Adapter erlaubt den Wechsel zu einem EU-Anbieter ohne Fachcode-Änderung. Jurist/DSB bestätigt |
| Q-56 | Benachrichtigungs-Mail bei Einladung eines bekannten Kontos (Q-23) | Nicht in I3; später über `MailAdapter` als eigene Art ohne Abmeldung (einmalig) |
| Q-57 | Sifa in Kopie schon beim Vorlauf – zu viele Mails? | Default an (Projektstand „Sifa in Kopie“), je Bereich abschaltbar; durch die Sammelmail höchstens eine Mail je Tag |
| Q-58 | Hinweis an den MA, wenn das Gerät wieder verwendbar ist? | Nein (kein Handlungsbedarf, weniger Mails). Der MA sieht den Status in „Meine Geräte“ |
| Q-59 | Zeigt die Geräteakte je Prüfart „zuletzt erinnert am … (Stufe)“? | Nicht in I3; Protokoll reicht für den Nachweis. Nach Pilotfeedback |
| Q-60 | Erneut senden per Knopf im Protokoll (z. B. nach Adresskorrektur)? | Nein in I3; nicht erfolgreich versendete Posten kommen am nächsten Werktag automatisch erneut (F-36). Bounce zählt als versendet – nach Adresskorrektur erhält die Person die nächste Stufe regulär |
| Q-61 | I3K: Mängelaussage (Anzahl, „gefährlich“) auch für **anonyme** Betrachter der QR-Seite? Die Recherche riet ab (Außenwirkung) | Ja – Max will die drei Aussagen auch auf der QR-Seite. Nur Anzahl und „gefährlich“, nie Beschreibung oder Melder. Die Daten liefert `geraet_oeffentlich` schon heute; keine Rechte-/RLS-Änderung. Im Pilot fragen, ob Fremdfirmen das stört |
| Q-62 | I3K: Nachweis der letzten Prüfung auf der QR-Seite trotz „mehr nicht“? | Ja, **eingeklappt** (Datum, Ergebnis, Prüfart, Prüfer) ohne Frist/Quelle/Stufe/Herkunft. Grund: § 14 Abs. 7 S. 4 BetrSichV (Nachweis am Einsatzort bei wechselnden Geräten), R-03 Gewicht 5. Ohne diesen Bereich müsste die Prüfplakette allein den Nachweis tragen. Max bestätigt |
| Q-63 | I3K: Prüfername im eingeklappten Nachweis (Recherche O-2)? | Bleibt wie heute (F-24), weil Max Datensparsamkeit „unverändert“ vorgegeben hat. Sifa und DSB klären im Pilot, ob die Prüffirma genügt; Änderung dann nur Anzeige |
| Q-64 | I3K: Satz „Vor Benutzung auf sichtbare Schäden prüfen.“ bei „Verwendbar“ – ist das „mehr“ als drei Aussagen? | Ja, anzeigen: ein Satz als Teil der Aussage „Verwendbar“, kein vierter Punkt. Grund: § 4 Abs. 5 S. 3 BetrSichV; Grün ersetzt die Sichtkontrolle nicht. Max kann ihn streichen (eine Konstante) |
| Q-65 | I3K: Gerät mit unbekanntem Prüfdatum für MA „nicht verwenden“ (Recherche O-1, § 4 Abs. 4 BetrSichV)? | Nein (Max 25.11.2026): übernehmbar mit Hinweis „Prüfdatum unbekannt. Vor der Nutzung beim Verantwortlichen nachfragen.“ Sifa des Pilotkunden prüft das; Änderung wäre eine Zeile in `nutzungAus` plus `app.geraet_nicht_verwenden` |
| Q-66 | I3K: CLAUDE.md-Regel „Jede Frist zeigt Quelle und Stufe“ anpassen? | Ja, durch Max (der requirements-engineer schreibt nur nach `docs/`): „Ein Fristwert erscheint nie ohne Quelle und Stufe; ein reines ‚geprüft bis‘-Datum ist in MA-Ansichten und auf der QR-Seite zulässig.“ Bis dahin gilt §1 dieser Datei |
| Q-67 | I4a: Bibliothek für `.xlsx`? | **`read-excel-file`** (MIT, aktiv gepflegt, nur Lesen, läuft in Node, wenige Abhängigkeiten, liefert Datumszellen als `Date`), exakte Version in `package.json`, `npm audit` ohne hohe Befunde vor dem Commit. CSV mit eigenem kleinem Parser (keine Abhängigkeit). Verworfen: `xlsx`/SheetJS (npm-Paket seit 0.18.5 eingefroren mit bekannten Sicherheitslücken, neuere Versionen nur über das Hersteller-CDN), ExcelJS (deutlich größer, viele Abhängigkeiten, schreibt auch – brauchen wir nicht). Freigabe Max vor BE-30 |
| Q-68 | I4a: Wie entstehen `.xlsx`-Testdateien? | `write-excel-file` (gleicher Autor) **nur als devDependency** für generierte Fixtures in Tests; zusätzlich eine echte, anonymisierte Excel-Datei des Pilotkunden für QA-6 (G-5a). Alternative ohne devDependency: Fixtures einmal von Max in Excel erstellen und einchecken |
| Q-69 | I4a: Frist-/Intervall-Spalte aus der Datei? | Nie als Frist. Nur als **Herstellerfrist**, wenn die Person die Spalte ausdrücklich zuordnet, bestätigt „Angaben des Herstellers“ und eine Quelle nennt (F-55); wirkt erst nach Freigabe des Vorschlags `hersteller`. GBU-Frist per Import nein (F-4: Freigabe mit Begründung durch SIF/VER). Firmeneigene Intervalle aus der Liste muss die SIF danach je Prüfart über „Frist über GBU festlegen“ freigeben – Pilot beobachten, ob ein Sammel-Freigabedialog nötig ist (eigenes Paket, nicht I4a) |
| Q-70 | I4a: Obergrenzen je Import | 500 Datenzeilen, 5 MB, 50 Spalten, xlsx entpackt 50 MB. Größere Bestände in mehreren Importen. Nach Pilotfeedback anheben (Konstanten) |
| Q-71 | I4a: Ein Datum, mehrere Prüfarten der Gerätegruppe – wohin? | Zur ersten Prüfart der Gruppe in Katalogreihenfolge; übrige „Prüfdatum unbekannt“ (nicht schätzen). Mehrere Datumsspalten je Prüfart erst nach Pilotfeedback |
| Q-72 | I4a: Seriennummer schon vorhanden – Fehler oder Warnung? | Warnung, Zeile abgewählt, bewusst wählbar (Seriennummern sind herstellerübergreifend nicht eindeutig). Inventarnummer bleibt Fehler (eindeutig im Betrieb, DB-Index) |
| Q-73 | I4a: Darf die SIF importieren? | Nein, wie „Gerät anlegen“ (Q-2) |
| Q-74 | I4a: Zweistellige Jahre und „nur Monat“ | `TT.MM.JJ` → 20JJ mit Warnung (in der Vorschau sichtbar, abwählbar); nur Monat/Jahr oder Freitext → Prüfdatum unbekannt mit Warnung, nie Monatsende oder Monatsanfang annehmen |
| Q-75 | I4a: Signatur der Tabelle im Browser | Eigenes Secret `IMPORT_SIGNATUR_SECRET` (≥ 32 Zeichen); fehlt es im Produktionsmodus, ist der Import aus („Import ist nicht eingerichtet“); Demo/Entwicklung fester Entwicklungsschlüssel. Alternative (Tabelle serverseitig zwischenspeichern) verworfen: widerspricht „Originaldatei nicht speichern“ |
| Q-76 | I4a: Import rückgängig machen? | Nein (kein Löschen von Geräten, Ereignisse unveränderlich). Schutz durch Vorschau und Bestätigung; Korrektur über Stammdaten-Bearbeitung und Ausmustern in I4. Im Pilot beobachten |
| Q-77 | I4b: Bibliothek für PDF-Text? | **`unpdf`** (MIT, gepflegt, serverseitige Textextraktion auf Basis von pdf.js, ohne native Abhängigkeiten), exakte Version; nur Text, kein Rendern. PDFs ohne Textebene gehen nicht an die KI. Freigabe Max vor BE-36 |
| Q-78 | I4b: Fotos – Namen lassen sich nicht sicher entfernen | Nur Typenschild-Fotos, Pflicht-Checkbox je Upload, Hinweis vor dem Fotografieren, Verkleinerung im Browser, nie ein Prüfdatum aus Fotos; Restrisiko im Zustimmungstext und in G-7. Alternative: Fotos ganz weglassen (eine Konstante `KI_QUELLEN`). Entscheidung Max + DSB Pilotkunde |
| Q-79 | I4b: Datenregion beim KI-Anbieter | Bis G-7 kein Schlüssel in Umgebungen mit echten Daten; Verarbeitungsort, Rechtsgrundlage und Zero-Data-Retention in G-7 dokumentieren. Der Adapter erlaubt den Wechsel zu einem EU-Anbieter ohne Fachcode-Änderung |
| Q-80 | I4b: Grenzen | 20 Aufrufe je Tag und Betrieb; PDF ≤ 10 MB/20 Seiten/60 000 Zeichen; Foto ≤ 5 MB nach Verkleinerung; Spaltenvorschlag 5 Beispielzeilen; Ausgabe ≤ 8 000 Token/200 Geräte; Zeitlimit 45 s (Route 60 s). Nach Pilot an Kosten anpassen |
| Q-81 | I4b: Ab welcher Konfidenz wird die Gerätegruppe vorausgewählt? | 0,8; darunter nur Hinweis. Pilot beobachten |
| Q-82 | I4b: Herstellerfrist aus Typenschild/Betriebsanleitung per KI? | Nein in I4b (KI liefert keine Fristen, auch keine Herstellerfrist). Herstellerfrist von Hand oder per Excel-Spalte nach F-55 |
| Q-83 | I4b: Modell | `KI_MODELL`, Default `claude-sonnet-5-5`; Wechsel ohne Code-Änderung |
| Q-84 | I4b: Wer darf KI nutzen? | ADM und VER (wie Import), einschalten nur ADM. KI-Zeilen standardmäßig abgewählt |
