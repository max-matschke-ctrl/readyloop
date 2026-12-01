# Umsetzung I3K, I4a, I4b – Gestaltung für frontend-dev (Stand 01.12.2026)

Ergänzt `umsetzung.md` (§0 Definition of Done und I3M-0 gelten weiter). Paketnamen, Dateien, Daten und Rechte kommen aus `docs/backlog.md` §10–§15. Hier stehen nur Gestaltung und zusätzliche Abnahme. Gestaltung: `designsystem-i3k-i4.md` (kurz „DS+“). Bei Widerspruch gilt für Aussehen und Verhalten DS+, für Daten und Vertragstexte der Backlog.
`globals.css` bleibt in allen drei Inkrementen unverändert (Backlog). Alles Neue wird mit Tailwind-Utilities und vorhandenen Klassen (`karte`, `band-*`, `btn-*`, `feld`) gebaut. Wiederholte Muster gehören in eine Komponente, nicht in eine neue CSS-Klasse.

---

## D-I3K Kompaktmuster (erledigt mit dieser Lieferung)
DS+ Teil A: Leitsatz 10, §6.34 `KompaktAussagen`/`KompaktNutzung`/`kompaktPlakette`, §6.19 ersetzt, §8.12 Aufbau ersetzt, §6.35 `PruefnachweisAufklapper`, §8.13/§8.14 Ergänzung, E-11, E-12. Texte aus F-45 und §11.1 gegengelesen. Sie bleiben unverändert und stehen nur im Vertrag.

### FE-22 `KompaktAussagen` und Übernahme-Hinweis
**DS+:** §6.34, E-11, E-12.
- Drei Exporte in `src/components/KompaktAussagen.tsx`: `KompaktAussagen`, `KompaktNutzung` und `kompaktPlakette`. Die Props-Erweiterung um `KompaktNutzung` und `kompaktPlakette` liegt in derselben Datei und braucht keine Vertragsänderung.
- Symboltabelle §6.34 vollständig (11 Zeilen), Größen `karte` und `seite`, `sr-only`-Präfixe „Nutzung: “, „Prüfung: “, „Mängel: “, Band mit `sr-only` „ – “.
- `MaAktionen`: Bei `unklar` steht vor dem Button `unklarHinweis()` als Warnung (ochre-50, „!“).

**Abnahme:**
- `textContent` des Bands bei L-008 enthält „Nicht verwenden – Prüfung überfällig“.
- Keine Ausgabe der Komponente (einschließlich `aria-label` und `title`) enthält „Frist“, „Monate“, „Stufe“, „Quelle“, „GBU“, „bald fällig“.
- `kompaktPlakette`: `nicht_festgelegt` → Status `unbekannt`, `faelligAm` null. `geprueft_bis` bei Kern-Status `bald_faellig` → `ok`.
- Graustufen: Alle 11 Zeilen sind über Symbol und Text unterscheidbar (nicht_festgelegt durch den gestrichelten Kreis **und** den Text).

### FE-23 Meine Geräte und Suche kompakt
**DS+:** §6.19 (ersetzt), §8.13/§8.14.
- Karte nach dem Bild in §6.19: Band nur bei `nicht_verwenden` über die ganze Karte, Plakette 56 über `kompaktPlakette`, Liste in der Mittelspalte, Aktionen unverändert. Ab `lg` gilt die Zeilenkarte.
- Importe von `NutzungsHinweis` und `PruefartKurzliste` werden aus `MeinGeraetKarte` entfernt (die Dateien selbst bleiben).

**Abnahme:** US-44 bei 360 und 1280 px. Bei Jonas zeigt P-008 drei ✓-Zeilen. L-002 hat eine grüne Plakette und keinen ochre-Ring, obwohl die Prüfung bald fällig ist (E-11). P-007 zeigt „?“ und „Prüftermin noch nicht festgelegt“, und das HTML enthält kein „GBU“. Touch-Ziele ≥ 48 px.

### FE-24 QR-Seite kompakt
**DS+:** §8.12 (Aufbau ersetzt), §6.34 `seite`, §6.35.
- Reihenfolge im DOM: `KompaktNutzung seite` → `<header>` (Plakette 96 „Aktueller Stand“, h1, Inventarnummer, Betrieb) → `KompaktAussagen seite ohneNutzungsband` → `TokenAktionen` → `PruefnachweisAufklapper` → Fuß „Stand“.
- `PruefnachweisAufklapper` als `<details>` ohne `open`, mit `karte`-Fläche, Summary 48 px und `dl` Hersteller/Typ am Ende.

**Abnahme:** US-45 anonym und als MA. Das erste Element in `main` ist bei allen drei Nutzungswerten das Band (brick, `band-unklar`, `band-verwendbar`). Hersteller und Typ sind nur nach dem Aufklappen sichtbar. Der Aufklapper ist ohne JavaScript bedienbar (Tastatur: Tab, Enter). Abstände wie in §8.12.

---

## D-I4a Muster Import-Assistent (erledigt mit dieser Lieferung)
DS+ Teil B: Leitsatz 11, §6.27–§6.33, §8.24, §8.25, §7, E-14, E-15, §13a.

### I4-0 Gilt zusätzlich für jedes Import-Paket
1. Büro-Größen: Buttons und Felder 40 px, Checkbox-Ziele 48 px in der Tabelle und in den Karten.
2. Kein Element nutzt eine volle Statusfläche. Fehlerzeilen bekommen nur die linke Linie (§6.31).
3. Status nie nur über Farbe: Zeilenmarke mit Symbol und Text, Meldung mit Symbol und Feldname.
4. 360 und 1280 px: kein seitenweites horizontales Scrollen. Nur die Mini-Tabelle in Schritt 1 scrollt in ihrem eigenen Container.
5. Server-Texte (`meldung`, `feldfehler`, `ImportMeldung.text`) werden wörtlich übernommen. Eigene UI-Sätze nur nach DS+.

### FE-25 Schritt 1 und Einstieg
**DS+:** §6.27, §6.28, §6.33, §8.24 (inkl. „nicht eingerichtet“), Link „Importieren“ in `/geraete`.
**Abnahme:** Nach dem Lesen zeigt die Dateikarte den Dateinamen, Zeilen und Spalten sowie die Mini-Tabelle mit Kopf und 3 Zeilen. „Blatt“ erscheint nur bei mehreren Blättern. Kopfzeile 3 + „Neu lesen“ aktualisiert die Mini-Tabelle. Der Schrittwechsel setzt den Fokus auf die h2. Der Leerzustand „nicht eingerichtet“ zeigt die Leer-Plakette mit „!“.

### FE-26 Schritt 2 Zuordnung und Vorgaben
**DS+:** §6.29, §6.30.
**Abnahme:** US-47 mit „automatisch erkannt“ an 5 Feldern. „Prüfintervall“ steht unter „Nicht übernommen“ und ist nicht vorbelegt. Eine schon belegte Spalte ist in anderen Selects `disabled` mit dem Hinweis, wo sie belegt ist. Ohne Haken sind die Herstellerfrist-Selects unsichtbar. Der Fristen-Hinweis steht immer da. Ohne Bezeichnung bleibt man in Schritt 2: Feldfehler am Select, Fokus dort, Button nicht `disabled`.

### FE-27 Schritt 3 Vorschau und Bestätigung
**DS+:** §6.31 (Zählerfilter, Zeilenmarke, Kennzeichen „Entwurf“, Tabelle ab `lg` mit Meldungszeile als zweites `<tbody>`, Karten darunter, Disclosure „ändern“, Bestätigungsleiste sticky), E-14, E-15.
**Abnahme:**
- US-48: Bei L-003 steht der Link „Vorhandenes Gerät öffnen (neuer Tab)“, der Assistent bleibt erhalten. Die Dublette in der Datei verlinkt die erste Zeile per Anker.
- US-49: Bei 8/1/3 zeigt der Button „8 Geräte anlegen“. Nach dem Abwählen einer Zeile steht dort „7 Geräte anlegen“. Fehlerzeilen haben keine Checkbox. Ein Filter „Fehler“ mit 2 ausgeblendeten gewählten Zeilen ergibt „… davon 2 ausgeblendet“.
- Eine gescheiterte Übernahme zeigt oben „Nichts wurde angelegt.“ mit Fokus, und die Vorschau ist neu.
- Die Disclosure bei einem Fehler im Bereich ist offen. „Ändern und neu prüfen“ aktualisiert die Zeile, und die Zelle zeigt „(geändert)“.

### FE-28 Protokoll und Verlauf
**DS+:** §8.25, §6.32 (Verlaufstext mit Link nur bei Recht).
**Abnahme:** Leerzustand im Verlauf mit Leer-Plakette. Das Protokoll zeigt den Hinweis-Kasten „Als Nächstes: Fristen freigeben.“ mit beiden Links. SHA-256 bricht bei 360 px um, statt die Seite zu verbreitern.

---

## D-I4b Muster KI (erledigt mit dieser Lieferung)
DS+ Teil C: Leitsatz 12, §6.36–§6.39, §8.26, §8.27 inkl. `KI_ZUSTIMMUNG_TEXT` Fassung 1, E-13.
**An backend-dev (BE-36):** `KI_ZUSTIMMUNG_TEXT` wörtlich aus DS+ §8.27 übernehmen (Platzhalter `{betrieb}`, `{modell}`). Der Text braucht vor echten Daten die Abstimmung in G-7. Fehlertexte nach §6.39 prüfen.

### FE-29 `/admin/ki`
**DS+:** §8.27. Tab „KI-Import“ nach „Bereiche“ in `VerwaltungNav`.
- Der Zustimmungstext wird gesetzt, indem man an Leerzeilen in Absätze teilt und Zeilen mit „- “ als `<ul>` ausgibt. Kein Scrollkasten.
**Abnahme:** US-51. Ausgeschaltet: Text sichtbar, Checkbox und Primär. Eingeschaltet: Text in einer geschlossenen Disclosure, Sekundär „KI-Import ausschalten“ ohne Checkbox. Im Demo-Modus erscheint der Hinweis „simuliert“. „Heute genutzt 3 von 20“ mit `tabular-nums`. Ohne JavaScript bedienbar.

### FE-30 PDF und Typenschild-Foto
**DS+:** §6.37, §6.39, E-13 (**Abweichung zum Backlog:** nach dem KI-Ergebnis folgt Schritt 2 „Vorgaben“, nicht direkt Schritt 3).
**Abnahme:** US-53 (Fake). Die drei Radio-Kacheln stehen nur bei aktiver KI im HTML. Die Foto-Vorschau erscheint vor dem Senden. Ohne Haken: Feldfehler an der Checkbox. Während des Wartens ist der Statusblock mit `role="status"` sichtbar, und die Felder sind `disabled`. Nach einem Fehler oder Limit (Warnung) bleibt die Kachel „Excel- oder CSV-Datei“ wählbar.

### FE-31 KI-Spaltenvorschlag und Kennzeichen
**DS+:** §6.36, §6.38, Kennzeichen §6.31.
**Abnahme:** US-52: Hinweis „1 Spalte … entfernt“, Kennzeichen „KI-Vorschlag (90 %)“ bzw. bei 60 % „! unsicher – bitte prüfen“. Ändert man ein Feld, fällt das Kennzeichen weg. US-53 Vorschau: KI-Zeilen sind abgewählt und tragen das Kennzeichen „KI-Vorschlag“, das Datum hat die Zeile „Fundstelle im Dokument: „…““. Gruppe 0,92 erscheint als Label mit Kennzeichen, 0,55 als „Sonstiges“ mit dem Hinweis „KI vermutet …“ und offener Disclosure. Kein Balken, kein Funkel-Icon, keine eigene KI-Farbe.

---

## Offene Punkte
- `designsystem.md` und `umsetzung.md` verweisen noch nicht auf diese Dateien. Ein Verweis im Kopf beider Dateien wäre gut, wer sie zuletzt bearbeitet hat.
- Nach QA-5 kann `PruefartKurzliste` entfernt werden (Aufräumpaket laut Backlog). §6.20 in `designsystem.md` gilt dann nur noch historisch.
