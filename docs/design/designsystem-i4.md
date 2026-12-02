# Readyloop – Designsystem, Ergänzung I4c, I4d, I4e (Stand 01.12.2026)

Teil von `designsystem.md`, gleiche Nummerierung, gleiche Regeln (Tokens §2–§4, Plakette §5). Bei Widerspruch gilt **diese Datei** für die hier genannten Abschnitte, danach `designsystem-i3k-i4.md`, danach `designsystem.md`.
Grundlage: `docs/requirements.md` §3g–§3i (F-66–F-85), US-55–US-68, Backlog §16–§17. Q-85 bis Q-106 gelten mit ihrem Default. Mail-Gerüst: `mail-vorlagen.md`. Umsetzung und HTML der Sofortmail: `umsetzung-i4.md`.
Neue Grundwerte gibt es nicht: keine neue Farbe, keine neue Schrift, keine neue Plakettenvariante (nur weitere Größen der vorhandenen Variante „Leer“, §5.3). Ein „Vorschlag an Max“ ist nicht nötig, siehe §9 unten (nur zur Kenntnis).

---

## Leitsätze (ergänzen §1)

13. **Der Nachweis muss ohne Readyloop lesbar sein.** Export und Bericht sind für Fremde gemacht: BG-Besichtiger, Gewerbeaufsicht, Versicherer. Sie kennen keine Farben, keine Tooltips und keine App. Jede Frist steht mit Quelle und Stufe, jeder Status als Symbol und Wort, und alles muss schwarz-weiß gedruckt lesbar sein.
14. **Ausgemustert ist ein Zustand, kein Löschen.** Ein ausgemustertes Gerät verschwindet aus allen Aufgaben, aber nie aus der Akte. Die Oberfläche sagt bei jeder Gelegenheit, was bleibt („Nachweise und Verlauf bleiben erhalten“).

---

## Teil A – I4c: Export zum Stichtag

Büro-Seiten für ADM, SIF, VER. Buttons und Felder 40 px, Tabellen nach §6.7. Kein Halle-Modus.

### 6.40 Export-Formular (`ExportFormular`)

Ein einziges GET-Formular. Alle Felder heißen exakt wie in `exportAuswahlSchema` (§17.2): `stichtag`, `bereich` (mehrfach), `ausgemustert`, `nachweise`, `von`.

```
┌ Stichtag (fieldset) ─────────────────────────────────────────────┐
│ Stand am Ende dieses Tages. Bis zu 10 Jahre zurück.     (fein)    │
│ [01.12.2026]  (type=date, min=kontext.minStichtag, max=heute)     │
│ i Liegt der Stichtag in der Vergangenheit, rekonstruiert          │
│   Readyloop den Stand aus den erfassten Daten. Die Grenzen        │
│   stehen im Export.                                    (klein)    │
└───────────────────────────────────────────────────────────────────┘
┌ Bereiche (fieldset) ─────────────────────────────────────────────┐
│ Ohne Auswahl: alle Bereiche, für die Sie zuständig sind. (fein)   │
│ [ ] Lager        [ ] Produktion       (ab sm zweispaltig, 40 px)  │
│ [ ] Verwaltung                                                    │
│ [ ] Ausgemusterte Geräte einschließen                             │
│     Mit Datum der Ausmusterung und Aufbewahrungsfrist.  (fein)    │
└───────────────────────────────────────────────────────────────────┘
┌ Nachweise im ZIP (fieldset) ─────────────────────────────────────┐
│ Gilt nur für das ZIP. Excel und Bericht nennen je Prüfart den     │
│ letzten Nachweis.                                       (fein)    │
│ (•) Letzte Nachweise je Prüfart                                   │
│ ( ) Alle Nachweise ab  [01.01.2025]   (von, eingerückt 24 px)     │
└───────────────────────────────────────────────────────────────────┘
Exportieren (h2)
┌───────────────────────────────────────────────────────────────────┐
│ [Excel herunterladen] (Primär, Icon Download)                     │
│ Vier Blätter: Info, Prüfungen, Offene Mängel, Nachweise.          │
│ Bis 5 000 Prüfungen.                                    (klein)   │
├───────────────────────────────────────────────────────────────────┤
│ [Bericht öffnen (neuer Tab)] (Sekundär, Icon Printer)             │
│ Druckfertiger Prüfbericht für die Besichtigung. Als PDF über      │
│ „Drucken → Als PDF speichern“. Bis 1 000 Prüfungen.     (klein)   │
├───────────────────────────────────────────────────────────────────┤
│ [ZIP mit Nachweisen erstellen] (Sekundär, Icon FileArchive)       │
│ Excel und Nachweis-PDFs in einer Datei, mit Prüfsummen. Entsteht  │
│ in Ihrem Browser. Bis 500 PDFs und 300 MB.              (klein)   │
│ [Fortschritt §6.41]                                               │
└───────────────────────────────────────────────────────────────────┘
i Fristen erscheinen immer mit Quelle und Stufe. Jeder Export wird
  mit Stichtag und Bereichen im Verlauf protokolliert.     (Hinweis)
```

- **Formatliste:** eine Fläche `karte`, drei Zeilen, getrennt durch Linien steel-200, Innenabstand 16. Je Zeile Button oben, darunter Erklärsatz und Grenze in `klein` steel. Kein Kartenraster nebeneinander (Leitsatz 2); die Zeilen bleiben auch ab `lg` untereinander, damit Button und Erklärung zusammen gelesen werden.
- **Eine Primäraktion:** „Excel herunterladen“. Bericht und ZIP sind Sekundär (Leitsatz 5).
- Die Grenzen kommen aus `kontext.grenzen` (Zahlen mit Tausenderpunkt, `tabular-nums`), nicht als Literal.
- **Bereiche:** Checkboxen aus `kontext.bereiche`, alphabetisch, Zeilenhöhe 40 px. Hat der Kontext **genau einen** Bereich (VER mit einem Bereich), entfällt die Checkboxliste; stattdessen steht die Zeile „Bereich: Lager“ (`text`) und kein `bereich`-Feld (leer = alle im Geltungsbereich).
- **„Alle Nachweise ab“:** Das Datumsfeld `von` ist ohne JavaScript immer sichtbar; mit `:has()` wird es ausgeblendet, solange „Letzte Nachweise“ gewählt ist (wie §6.25). `max` = heute, `min` = `kontext.minStichtag`.
- **Vorbelegung:** Die Seite übernimmt gültige `searchParams` als Startwerte (Rückweg aus dem Bericht, §8.29). Ohne Parameter: Stichtag heute, keine Bereiche, Ausgemusterte aus, „Letzte“.
- **Fehler:** Feldfehler am Feld (§6.10), ab zwei Fehlern Fehlerübersicht. Texte des Servers wörtlich (`feldfehler`, `meldung`).
- **Mit JavaScript (Excel):** Der Klick auf „Excel herunterladen“ lädt die Datei per `fetch` (gleiche URL wie das Formular). Währenddessen `aria-busy` und drehende Glyph-Plakette im Button, Text „Excel wird erstellt …“ daneben (`klein`, `role="status"`). 200 → Download über Blob, danach Erfolg „Excel heruntergeladen: {Dateiname}“ (Dateiname aus `Content-Disposition`, Mono). 400 → Feldfehler an den Feldern. 404/422/sonst → Fehler mit `meldung` bzw. „Der Export ist fehlgeschlagen. Bitte erneut versuchen.“ So sieht niemand rohes JSON.
- **Ohne JavaScript:** Excel und Bericht sind normale Absende-Knöpfe (`formAction`, Bericht mit `formTarget="_blank"`). Statt des ZIP-Knopfs steht die Zeile „ZIP mit Nachweisen erstellen (benötigt JavaScript)“ (`klein`, steel) mit dem Erklärsatz darunter. Der Server rendert diese Zeile; der ZIP-Knopf ersetzt sie erst nach dem Laden der Seite.
- Icons (`lucide-react`, 16 px, immer mit Text): `Download`, `Printer`, `FileArchive`.
- **Don't:** keine Plakette auf dieser Seite (kein Termin, §5.4); kein Dialog; kein `<Link>` auf den Bericht (Prefetch würde einen Export protokollieren, F-69).

### 6.41 ZIP-Fortschritt (`ExportZip`)

Steht in der dritten Zeile der Formatliste unter dem Erklärsatz. Zustände:

| Zustand | Anzeige |
|---|---|
| bereit | nur der Knopf |
| Manifest lädt | Knopf `aria-busy` mit Glyph-Plakette, Text daneben „Nachweise werden zusammengestellt …“ |
| Dateien laden | Fortschrittsleiste + Zeile „12 von 48 Nachweisen · 34 MB“ + Sekundär „Abbrechen“ (Icon `X`); der Knopf „ZIP …“ ist ausgeblendet |
| fertig, alles da | Erfolg (§6.11): „ZIP erstellt: 48 von 48 Nachweisen.“ + „Der Download wurde gestartet: {Dateiname}“ (Mono) |
| fertig, mit Abweichung | Warnung: „ZIP erstellt: 47 von 48 Nachweisen.“ + „1 Nachweis fehlt oder weicht ab. Er steht in LIESMICH.txt unter „Nicht enthalten / Abweichung“.“ Darunter die Liste (höchstens 10, dann „und {n} weitere“): Pfad (Mono `klein`, umbrechbar) · Grund („nicht geladen“ / „Prüfsumme weicht ab“) |
| abgebrochen | Hinweis: „Abgebrochen. Es wurde nichts heruntergeladen.“ |
| Fehler | Fehler mit der `meldung` des Servers wörtlich (422, 400); über 300 MB: „Die Nachweise sind größer als 300 MB. Bitte Zeitraum oder Bereiche verkleinern.“ |

- **Fortschrittsleiste:** natives `<progress max={m} value={n}>`, volle Breite bis 32 rem, Höhe 8 px, Fläche steel-100, Füllung steel, **Radius 4** (eckig wie ein Feld: Rund ist Status, §4.2). `aria-labelledby` auf die Zeile „{n} von {m} Nachweisen“. Keine Statusfarbe, auch nicht bei Abweichung.
- **Ansage:** Die Zeile ist `aria-live="polite"`, wird aber nur bei jedem 10. Nachweis und am Ende aktualisiert, damit Screenreader nicht 500-mal sprechen. Die sichtbare Zeile darf öfter aktualisieren (eigenes `sr-only`-Element für die Ansage).
- Während des Ladens ist das ganze Formular `disabled` (`<fieldset disabled>` um alle Felder und die beiden anderen Knöpfe). Abbrechen und Fertig geben es wieder frei.
- Meldungen bleiben stehen, bis der nächste Export startet. Fokus nach Fertig/Fehler auf die Meldung.
- **Don't:** Die Plakette nie als Fortschrittsanzeige verwenden (Segmente sind Monate, §5.4). Keine Prozentzahl ohne „{n} von {m}“. Kein automatisches Wiederholen fehlgeschlagener Dateien.

### 8.28 `/export`

```
Export (h1)
Prüfstand zum Stichtag für BG, Behörde oder Versicherer.      (text)
[Meldungen]
[ExportFormular §6.40]
```
- Breite max. 48 rem, einspaltig, linksbündig. Kein Pfad (Hauptnavigationspunkt).
- Navigation: Hauptpunkt „Export“ **nach „Mängel“** und vor „Etiketten“ (E-20), nur bei `can(rolle, 'export.erstellen')`.
- Leerzustand, wenn `kontext.bereiche` leer ist (VER ohne Bereich): Leer-Plakette 64 · „Kein Bereich zugeordnet.“ · „Exportieren können Sie die Geräte Ihrer Bereiche. Bitten Sie den Admin, Ihnen einen Bereich zuzuordnen.“ · keine Aktion.

### 8.29 `/export/bericht` – Prüfbericht (Druckseite)

Der Bericht ist am Bildschirm und auf Papier **schwarz-weiß** (Leitsatz 13): Was man am Bildschirm sieht, kommt aus dem Drucker. Farbig ist nur die Bildschirmleiste.

**Bildschirmleiste** (nur `@media screen`, `sticky top-0`, weiß, Linie steel-200 unten, Höhe 56 px):
```
Prüfbericht · Stichtag 01.12.2026        [Drucken / Als PDF speichern] (Primär, Printer)   Zurück zum Export (still)
i Zum Speichern als PDF: Drucken → Als PDF speichern. Im Druckdialog „Kopf- und Fußzeilen“ einschalten,
  dann stehen Titel und Seitenzahl auf jeder Seite.                                                    (Hinweis)
```
- „Drucken“ ruft `window.print()` (kleine Client-Komponente); ohne JavaScript bleibt der Hinweis, der Knopf fehlt.
- „Zurück zum Export“ führt auf `/export?{dieselben Parameter}`, damit das Formular vorbelegt ist (§6.40).
- Unter der Leiste liegt der Bericht am Bildschirm als Blatt: weiß, Breite 210 mm, Innenabstand 15 mm / 12 mm, auf paper, horizontal scrollbar nur im eigenen Container.

**Seite:** `@page { size: A4 portrait; margin: 15mm 12mm }`. Nutzbreite 186 mm. Farben nur `black` und `white` (§2.4 Druck-Ausnahme). Linien: Gerätegruppen 0,75 pt solid, Zeilen innerhalb eines Geräts 0,25 pt dotted, Tabellenkopf unten 0,75 pt.

**Druck-Typografie (pt, Untergrenze 8 pt):**

| Stufe | Größe / Zeile | Schrift |
|---|---|---|
| Titel „Prüfbericht“ | 18/22 | Space Grotesk 600 |
| Stichtag im Kopf | 14/18 | Space Grotesk 600, `tabular-nums` |
| Abschnitt (h2) | 12/16 | Space Grotesk 600 |
| Kopfangaben, Fließtext | 10/14 | Plex Sans 400 |
| Tabelle | 9/12 | Plex Sans 400, Bezeichnung 600 |
| Nebenzeile (Herkunft, Inventarnummer, Fundstelle) | 8/11 | Plex Sans bzw. Plex Mono |
| Zähler in der Zusammenfassung | 14/16 | Space Grotesk 600, `tabular-nums` |

**Aufbau:**
```
◔ Readyloop (Glyph schwarz 6 mm + Wortmarke 10 pt)
Prüfbericht                                                 (18 pt)
Stichtag 01.12.2026                                         (14 pt)
Betrieb        Elbtal Fördertechnik GmbH        (dl, zweispaltig, dt 32 mm)
BG             BG Holz und Metall
Bereiche       Lager, Produktion
Ausgemusterte  nicht enthalten | eingeschlossen
Erstellt       01.12.2026, 14:32 Uhr von Dr. Jens Hartmann
┌──────────────────────────────────────────────────────────────┐
│ i Rekonstruierter Stand  (fett)                               │  ← nur bei rekonstruiert
│   {EXPORT_REKONSTRUKTION_HINWEIS}                             │
└──────────────────────────────────────────────────────────────┘
┌ i Prüfkatalog im Entwurf … (exportHinweise, wörtlich) ───────┐  ← je Hinweis ein Kasten
Zusammenfassung (h2)
┌────────┬────────┬────────┬────────┬────────┬────────┬───────┐
│ 3      │ 1      │ 7      │ 2      │ 4      │ 131    │ 148   │   Geräte nach Status am Stichtag
│ ✕ Über-│ ! Vor  │ ! Bald │ ? Datum│ § Frist│ ✓ In   │ Alle  │
│ fällig │ Nutzung│ fällig │ unbek. │ GBU    │ Ordnung│       │
└────────┴────────┴────────┴────────┴────────┴────────┴───────┘
Offene Mängel 5 · davon gefährlich 1 · Ausgemustert 2 (nur mit Option)   (10 pt)
Lager (h2, „Bereich Lager · 12 Geräte“)
[Tabelle Gerät × Prüfart]
Produktion (h2) …
Offene Mängel am Stichtag (h2)
[Tabelle Mängel]
Legende (h2): Stufen A–D, Herkunft des Prüfdatums, Symbole      (8 pt, zweispaltig)
Ende des Berichts · 148 Geräte · 203 Prüfungen                   (8 pt)
```
- Kopfangaben aus `ExportStand`; BG fehlt → Zeile entfällt. Hinweise nur aus `stand.rekonstruiert`/`exportHinweise(stand)` und `EXPORT_REKONSTRUKTION_HINWEIS`, wörtlich. Hinweiskästen: Rahmen 0,75 pt schwarz, Innenabstand 3 mm, „i“ im Kreis (Rahmen schwarz, keine Fläche).
- Zusammenfassung: Zähler aus `stand.zaehler` in der Reihenfolge von §6.8 (Dringlichkeit). Felder mit 0 zeigen „0“ (nicht ausgegraut – Papier kennt kein steel). Symbol im Kreis mit schwarzem Rahmen, keine Füllung.
- Legende: nur Domänen-Labels (Stufen A–D, `DATUMSHERKUNFT_LABEL`, `FRIST_STATUS_LABEL` mit Symbol), keine eigenen Erklärsätze.

**Tabelle je Bereich** (`table-layout: fixed`, `<colgroup>` in mm):

| Spalte | Breite | Inhalt |
|---|---|---|
| Plakette | 11 mm | `Pruefplakette druck` in einem 10-mm-Container (FE-15a), je Prüfart-Zeile. Ausgemustert: keine Plakette mit Termin, sondern die Leer-Plakette 10 mm (gestrichelt, „–“), `aria-hidden` |
| Gerät | 36 mm | Bezeichnung (600), darunter Inventarnummer (Mono 8 pt), Gerätegruppe (8 pt); Betriebsstatus, wenn ≠ in Betrieb („Außer Betrieb“, „Ausgemustert am …“); „Bereich am Stichtag: Lager“, wenn `bereichAmStichtag` gesetzt. Steht nur in der ersten Zeile des Geräts (`rowspan`) |
| Prüfart | 28 mm | Bezeichnung; „Prüfkatalog: Entwurf“ (8 pt), wenn `katalogEntwurf` |
| Frist | 42 mm | „{n} Monate · {Quelle} · Stufe {X} · {Fundstelle}“ bzw. „Frist über GBU festlegen“ (600). Nur über `fristText()` bzw. `fristZellen()`, keine eigene Formulierung. Herstellerfrist als 8-pt-Zeile „Herstellerangabe {n} Monate · {Quelle}“. Fundstelle `overflow-wrap: anywhere` |
| Letzte Prüfung | 24 mm | Datum (Mono) bzw. „Prüfdatum unbekannt“; darunter Herkunft (`DATUMSHERKUNFT_LABEL`, 8 pt); letzter Nachweis: Ergebnis (Text) und Prüfer (8 pt); „erfasst am {Datum}“, wenn nach dem Stichtag erfasst |
| Fällig am | 17 mm | Datum (Mono) bzw. „–“ |
| Status | 28 mm | Symbol im Kreis + `FRIST_STATUS_LABEL` (Überfällig und Vor Nutzung prüfen 600); Grund (`VOR_NUTZUNG_GRUND_LABEL`, 8 pt); „Offene Anlässe: {n}“, „Offene Mängel: {n}, davon gefährlich {m}“ (nur > 0, 8 pt). Ausgemustert: „Ausgemustert“ + „Nachweise aufzubewahren bis {Datum}“ bzw. „unbegrenzt“ |

- `thead` mit **zwei** Zeilen: Zeile 1 „Bereich Lager“ (colspan, 10 pt 600), Zeile 2 Spaltenköpfe (9 pt 600). `thead { display: table-header-group }` wiederholt beides auf jeder Seite, so weiß man auch auf Seite 4, welcher Bereich das ist.
- Je Gerät ein `<tbody>` mit `break-inside: avoid`; je Zeile `break-inside: avoid`. h2 `break-after: avoid`. Keine erzwungenen Seitenumbrüche je Bereich (Papier sparen).
- Gerät ohne Prüfart: eine Zeile, Prüfart „–“, Frist „Frist über GBU festlegen“, Plakette Druck „GBU“.
- Sortierung wie `stand.geraete` (Bereich, Inventarnummer, Bezeichnung), Prüfarten nach Bezeichnung.

**Tabelle „Offene Mängel am Stichtag“** (186 mm):

| Spalte | Breite | Inhalt |
|---|---|---|
| Gerät | 45 mm | Bezeichnung (600), Inventarnummer (Mono), Bereich und Prüfart (8 pt) |
| Schwere / Status | 30 mm | Schwere als Text („Gefährlich“ 600 mit ✕ im Kreis, „Erheblich“ mit !, „Gering“ ohne Symbol), darunter Status am Stichtag („Offen“ / „In Bearbeitung“) |
| Beschreibung | 55 mm | Text, `overflow-wrap: anywhere` |
| Erfasst / Termin | 30 mm | „erfasst {Datum}“, „Termin {Datum}“; bei `terminUeberschritten` „Termin überschritten“ (600); „aus Nachweis vom {Datum}“ (8 pt) |
| Verantwortlich | 26 mm | Name bzw. „–“ (nie der Melder, F-68) |

- Keine Mängel: Zeile „Keine offenen Mängel am Stichtag.“ (10 pt), keine leere Tabelle.

**Fehler statt Bericht** (gleiche Seite, mit App-Kopfleiste, ohne Druckblatt): Fehler (§6.11) mit `meldung` wörtlich (z. B. „Der Bericht hätte 1 240 Zeilen. Bitte nach Bereichen aufteilen oder Excel verwenden.“), Feldfehler als Liste darunter, Sekundär „Zurück zum Export“ mit denselben Parametern.

**Druck-CSS (verbindlich, `src/app/export/bericht/bericht.css`):**
```css
@page { size: A4 portrait; margin: 15mm 12mm; }
@media print {
  html, body { background: white; margin: 0; }
  .bericht { width: auto; padding: 0; color: black; }
  .bericht table { width: 100%; table-layout: fixed; border-collapse: collapse; }
  .bericht thead { display: table-header-group; }
  .bericht tbody, .bericht tr { break-inside: avoid; }
  .bericht h2 { break-after: avoid; }
  .bildschirm-only { display: none !important; }   /* Leiste, Kopfleiste, Demo-Banner */
}
```
Kopfleiste und Demo-Banner blenden über die vorhandene Druckregel bzw. `print:hidden` aus (wie Etiketten).

**Semantik:** `<main>` enthält `<article aria-labelledby="bericht-titel">`. Tabellen mit `<caption class="sr-only">` „Prüfungen im Bereich Lager am 01.12.2026“. Die Plakette (`role="img"`) behält ihr `aria-label` ohne Statuswort (FE-15a); der Status steht in der Statusspalte als Text.

**Do / Don't**
- **Do:** Jede Monatszahl einer Frist steht im selben Feld mit „Stufe“ (Abnahme FE-33).
- **Don't:** keine Statusfarbe, keine Graustufenflächen, keine Zebrastreifen, keine Plakette in Statusfarbe (Q-106), keine Links im Druck (URLs nicht ausgeben), keine Namen von Meldern, Haltern oder Mitarbeitern.

### 5.3 Ergänzung Plakette (I4)

| Variante | Größe | Wo | Inhalt |
|---|---|---|---|
| **Druck** | 10 mm | Prüfbericht, Spalte „Plakette“ | wie Druck 13 mm (FE-15a): Termin der Prüfart einfarbig; den Status trägt die Statusspalte |
| **Leer** | 40 px | Geräteliste, Zeile eines ausgemusterten Geräts | gestrichelter Ring steel-400, Mitte „–“, `aria-hidden`; die Bedeutung trägt die Marke „Ausgemustert“ daneben (E-19) |
| **Leer** | 96 px | Kopf der Geräteakte und der QR-Seite bei ausgemustertem Gerät | wie oben |

Die Prüfartkarten in der Akte eines ausgemusterten Geräts bleiben unverändert (letzter Stand, nur lesend).

---

## Teil B – I4d: Sofortmeldung gefährlicher Mangel

### 12a. Sofortmail `mangel_sofort` (ergänzt §12 und `mail-vorlagen.md`)

Verbindliches HTML, Textteil, Betreff und Vorschauzeile: `umsetzung-i4.md` Abschnitt „BE-48“. Hier die Regeln.

1. **Gerüst** wie `mail-vorlagen.md` §4 (Kopf steel, Inhalt weiß, Fuß). Kopfzeile „Sofortmeldung gefährlicher Mangel vom {TT.MM.JJJJ}, {HH:MM} Uhr“ (Meldezeitpunkt, Europe/Berlin).
2. **Reihenfolge im Inhalt:** Anrede → ein Satz → **Nutzungsband** „Nicht verwenden / Gefährlicher Mangel gemeldet“ (volle brick-Fläche, E-18) → Gerätezeile mit Text-Plakette „!“ → Handlungssatz → **ein** Button „Mangel öffnen“ → Satz „Zum Öffnen ist eine Anmeldung nötig.“ → Datenschutzsatz → Fuß.
3. **Text-Plakette:** Variante Zeichen „!“ (`vor_nutzung_pruefen`, `mail-vorlagen.md` §5.6), immer gleich, weil ein offener gefährlicher Mangel die Prüfung vor der Nutzung verlangt. Keine Fälligkeit, keine Frist (F-76: keine Fristwerte).
4. **Angaben als „Label: Wert“-Zeilen** im Gerätetext, nicht als zweispaltige Tabelle: „Gemeldet am: …“, „Gemeldet von: Mitarbeiter/in“, Rolle des Empfängers. So bleibt der Text auch kopiert, weitergeleitet und im Textteil gleich.
5. **Keine Namen, keine Beschreibung.** Der Datenschutzsatz sagt warum: „Beschreibung und meldende Person stehen aus Datenschutzgründen nur in Readyloop.“ Wer die Mail bekommt, sucht dann nicht nach fehlenden Angaben.
6. **Pflichtmail:** keine Abmeldezeile, Fuß mit `MANGEL_SOFORT_BEGRUENDUNG` und Link „Ihre Benachrichtigungen“. Stand-Zeile nennt den Meldezeitpunkt, nicht den Versand (die Mail kann über die Nachholung später kommen).
7. Größe ohne Belang (≈ 6 KB). Keine Kappung, kein Entwurfshinweis (keine Fristwerte).

### 6.23 Ergänzung Versandprotokoll (FE-35, US-68)
- Art „Sofortmeldung gefährlicher Mangel“ aus `MAIL_ART_LABEL` (Zelle darf zweizeilig umbrechen; keine Kürzung).
- Posten einer Sofortmail: Spaltenkopf „Gemeldet am“ statt „Fällig am“ (Wert = Bezugsdatum); Spalte „Erinnerung“ zeigt `stufeLabel` „Gefährlicher Mangel“ als Text, **keine** Marke (§6.5).
- **„in Summe genannt“:** Kennzeichen (§6.31, eckig, steel-50) mit `POSTEN_IN_SUMME_LABEL` hinter dem `stufeLabel` des Postens, in Tabelle und Karten. Gibt es in einer Mail mindestens einen solchen Posten, steht unter der Postentabelle in `fein` steel: „In Summe genannt: Die Mail nannte diese Posten nicht einzeln, nur in der Zeile „… und {n} weitere“.“
- Empfänger einer Sofortmail mit Name und Rolle wie `frist_digest` (keine Maskierung).

### 8.20 Ergänzung `/einstellungen/benachrichtigungen` (FE-35)
- ADM, SIF, VER sehen **zwei** Pflicht-Karten untereinander (Abstand 12): zuerst `benachrichtigung` („Fristen-Erinnerung“), dann je Eintrag aus `weitere` („Sofortmeldung gefährlicher Mangel“). Aufbau je Karte wie §8.20: h2 = `MAIL_ART_LABEL`, Beschreibung = `MAIL_ART_BESCHREIBUNG`, Zeile mit `Lock` „Pflicht – kann nicht abbestellt werden“, Begründung (`MANGEL_SOFORT_BEGRUENDUNG` wörtlich, `klein`).
- PRF und MA: unverändert genau eine Karte. Die Regel „Genau eine Karte“ in §8.20 gilt nur noch für diese Rollen.

---

## Teil C – I4e: Gerätelebenszyklus

### 6.6 Ergänzung Marke „Ausgemustert“ (ergänzt E-2)
- Form der Betriebsstatus-Marke (runde Pille, steel-50, Rahmen steel-200, Text ink), **neu mit Symbol**: Kreis 18 px, Fläche weiß, Rahmen steel-400, Glyphe „–“ in ink (`aria-hidden`). Text „Ausgemustert“ (`BETRIEBSSTATUS_LABEL`). F-80 verlangt Text und Symbol; „–“ ist dasselbe Zeichen wie in der Leer-Plakette daneben und heißt „kein Termin, keine Aufgabe“.
- Neutral, nicht brick (E-2 bleibt): Im Büro verlangt ein ausgemustertes Gerät keine Handlung. **Ausnahme Mitarbeiter und QR-Seite:** Dort ist die Antwort „Nicht verwenden – Ausgemustert“ im brick-Band (F-80, `KompaktNutzung`), weil sie eine Anweisung an den Menschen vor dem Gerät ist.
- Darunter, wo Platz ist: „am {TT.MM.JJJJ}“ in `fein` steel (Mono-Datum).

### 6.42 Ausmustern in der Geräteakte (`AusmusternForm`)
Disclosure im Abschnitt „Betrieb und Standort“, **unter** der Disclosure „Betriebsstatus“, getrennt durch eine Linie steel-200. Muster wie „Aufkleber erneuern“ (E-5): kein Dialog, die Pflicht-Checkbox ist die Bestätigung.
```
▸ Gerät ausmustern                                   (summary, 40 px, klein 500)
  Das Gerät verschwindet aus Geräteliste, Prüfaufgaben, Erinnerungen,
  Etiketten und „Meine Geräte“. Nachweise, Mängel und Verlauf bleiben
  erhalten.                                                       (text)
  ! Das passiert beim Ausmustern:                     (Warnung §6.11)
    – 2 offene Mängel bleiben offen
    – 1 offener Anlass bleibt bestehen
    – Übernahme durch eine Person wird beendet
    – Zuordnung zu einer Person wird gelöst
  Begründung                                          (label)
  Mindestens 10 Zeichen, z. B. „Leiter irreparabel beschädigt“. (fein)
  [__________________________________] (textarea, 3 Zeilen, maxlength 500)
  [ ] Das Gerät wird nicht mehr verwendet. Nachweise und Verlauf
      bleiben erhalten.                               (AUSMUSTERUNG_BESTAETIGUNG)
  [Gerät ausmustern] (Gefährlich)
```
- Folgenzeilen aus `detail.folgen`, nur zutreffende, ohne Namen. Wortlaut (F-79): „{n} offene Mängel bleiben offen“ / „1 offener Mangel bleibt offen“ · „{n} offene Anlässe bleiben bestehen“ / „1 offener Anlass bleibt bestehen“ · „Übernahme durch eine Person wird beendet“ · „Zuordnung zu einer Person wird gelöst“. Ohne Folgen entfällt die Warnung.
- Felder `geraetId` (hidden), `begruendung`, `bestaetigt`. Feldfehler am Feld (Schema-Texte). `noValidate` wie `EtikettErneuernForm`.
- Erfolg: Die Akte lädt neu und zeigt oben die Erfolgsmeldung „Gerät ausgemustert“ (Text der Action) über dem Kopf; der Kopf zeigt den neuen Zustand (§8.5a).
- Nur bei `detail.darfAusmustern`.

### 8.5a Geräteakte eines ausgemusterten Geräts (ergänzt §8.5)
```
Geräte / Stehleiter 6 Stufen
┌──────────────────────────────────────────────────────────────────────┐
│ ◌96  Stehleiter 6 Stufen (h1)           (– Ausgemustert)             │  Leer-Plakette 96, Marke §6.6
│      L-008 · Lager                                                    │
└──────────────────────────────────────────────────────────────────────┘
┌ i Ausgemustert am 25.11.2026 – Leiter irreparabel beschädigt (fett) ─┐  Hinweis §6.11 (steel-50)
│   Nachweise aufzubewahren bis 25.11.2036.     bzw. „unbegrenzt.“     │
│   Fristen und Status werden nicht mehr überwacht. Nachweise,          │
│   Mängel und Verlauf bleiben erhalten.                               │
│   ▸ Ausmusterung zurücknehmen                       ← nur ADM         │
└──────────────────────────────────────────────────────────────────────┘
```
- Bei `ausmusterung.nachfristAbgelaufen` ersetzt der Satz aus F-82 die Zeile „aufzubewahren bis“: „Nachfrist abgelaufen – Löschung nach Ihrem Löschkonzept (Funktion folgt nach rechtlicher Klärung)“. Weiter Hinweis, **keine** Warnung und kein Löschknopf.
- Kopf: keine Statusmarke der Frist, keine „Nächste Prüfung“-Zeile; stattdessen die Marke „Ausgemustert“ (immer sichtbar).
- Prüfartkarten, Mängel, Nachweise, Betriebsanleitung und Verlauf bleiben sichtbar und lesbar. Alle gesperrten Formulare (F-80) erscheinen nicht; offene Mängel behalten „Kenntnis nehmen“ und „Beheben“. Keine ausgegrauten Knöpfe, sondern weglassen.
- **Ausmusterung zurücknehmen** (`ReaktivierenForm`, nur `detail.darfReaktivieren`): Disclosure im Hinweis-Kasten. Inhalt: „Das Gerät wird wieder geführt, zunächst als „Außer Betrieb“. Zuordnung und Übernahme werden nicht wiederhergestellt.“ · Begründung (wie oben, mind. 10 Zeichen) · Primär „Ausmusterung zurücknehmen“. Keine Checkbox (umkehrbar). Erfolg: Text der Action.

### 8.4a Geräteliste mit Ausgemusterten (ergänzt §8.4, §6.9)
- Unter der Filterleiste rechts neben der Ergebniszeile ein stiller Link „Ausgemusterte anzeigen“ (`?ausgemustert=1`, übrige Parameter bleiben). Aktiv: Chip „Mit ausgemusterten ✕“ in der Chip-Zeile (§6.9), der ✕-Teil entfernt den Parameter (`aria-label` „Filter Ausgemusterte entfernen“). Kein Checkbox-Feld, kein JavaScript.
- Zeile eines ausgemusterten Geräts: Plakettenspalte Leer-Plakette 40 (§5.3), Statusspalte Marke „Ausgemustert“ (§6.6) mit „am {Datum}“, Fälligkeitsspalte „–“ (`aria-label` „kein Termin“). Name bleibt der Zeilenlink zur Akte. Unter 640 px gleich, in der Listenform.
- Zählerleiste unverändert (zählt ohne Ausgemusterte, F-80). Kein eigenes Zählerfeld „Ausgemustert“.

### 6.43 Stammdaten bearbeiten (`StammdatenForm`)
Seite `/geraete/[id]/bearbeiten`, Muster `/geraete/neu` (§8.6), ohne Prüfarten und ohne Bereich.
```
Geräte / Stehleiter 6 Stufen / Stammdaten bearbeiten     (Pfad)
Stammdaten bearbeiten (h1)
Stehleiter 6 Stufen · L-003 · Lager                       (klein, steel; Nummer Mono)
i Nicht hier änderbar: Bereich (über „Verschieben“ in der Akte), Betriebsstatus,
  Gerätegruppe und Prüfarten.                                   (Hinweis)
┌ Gerät (fieldset) ──────────────────────────────────────────────┐
│ Bezeichnung [__________]                                       │
│ Kategorie   (•) Ortsgebunden ( ) Wechselnder Einsatzort ( ) …  │  wie /geraete/neu
│ ! Die Übernahme durch eine Person wird beendet.   ← nur bei Folge (Warnung)
│ [ ] Folgen bestätigt                                           │
│ Einsatzort  [Wie Bereich (Lagerhalle) ▾]                        │
│ Ein anderer Einsatzort kann eine kürzere Frist vorschlagen.    │
│ Die Frist ändert sich nie von selbst.                  (fein)  │
└────────────────────────────────────────────────────────────────┘
┌ Kennung (fieldset) ─────────────────────────────────────────────┐
│ Inventarnummer (optional) [L-003]  Muss im Betrieb eindeutig sein.
│ Seriennummer (optional) · Hersteller (optional) · Typ (optional)│
│ Baujahr (optional) [2019] (9 rem, inputmode numeric)           │
└────────────────────────────────────────────────────────────────┘
[Stammdaten speichern] (Primär)   Abbrechen (still → Akte)
```
- Felder exakt nach `stammdatenSchema`; Vorbelegung aus `holeGeraetDetail`. Labels und Gruppen wie `GeraetAnlegenForm` (gleiche Wörter, gleiche Reihenfolge).
- **Folgen bei Kategoriewechsel:** Warnung (§6.11) direkt unter der Kategorie mit den Sätzen „Die Zuordnung zu einer Person wird gelöst.“ bzw. „Die Übernahme durch eine Person wird beendet.“, darunter die Checkbox `folgenBestaetigt` mit dem Label „Folgen bestätigt“. Mit JavaScript erscheint beides sofort bei der Auswahl (Client-Aufruf `lebenszyklusFolgen`). Ohne JavaScript liefert der Server beim ersten Absenden den Feldfehler, und Warnung plus Checkbox erscheinen dann. Ohne Folge: nichts.
- „Keine Änderung.“ erscheint als Meldung über den Aktionen (Text der Action).
- **Erfolg** (Akte mit `?gespeichert=1`): Erfolg „Stammdaten gespeichert.“ oben in der Akte. Mit `&etikett=1` zweiter Satz: „Aufkleber zeigen die alten Angaben, bis Sie sie neu drucken.“ und Link „Etikett drucken“ → `/etiketten?geraet={id}`.
- Akte: Sekundär-Link „Stammdaten bearbeiten“ (Icon `Pencil`) rechts neben der Überschrift „Stammdaten“, nur bei `detail.darfBearbeiten` und nicht ausgemustert.

### 6.44 Betriebsanleitung in der Akte (`DokumenteAbschnitt`, `DokumentHochladenForm`)
Eigener Abschnitt in der Inhaltsspalte **nach „Nachweise“, vor „Verlauf“**; Anker in der Abschnittsleiste „Betriebsanleitung {n}“.
```
Betriebsanleitung (h2)
Prüffristen aus der Anleitung wirken nur, wenn sie an der Prüfart als
Herstellerfrist eingetragen und freigegeben sind.        (klein, steel)
┌Titel────────────────────────┬Größe──┬Hochgeladen──────────────┬──────────────┐
│ Betriebsanleitung H25 2019  │ 2,1 MB│ 01.12.2026 (Mono)       │ PDF öffnen   │
│ linde_h25_ba.pdf (Mono fein)│       │ Marco Lindner           │ (FileText)   │
└─────────────────────────────┴───────┴─────────────────────────┴──────────────┘
▸ Betriebsanleitung hochladen                       ← nur darfDokumentHochladen
   [ PDF auswählen ] (Ablagefläche §6.10)
   PDF, höchstens 10 MB. Bis zu 10 Dokumente je Gerät. Eine neue Fassung
   laden Sie als weiteres Dokument hoch.                         (fein)
   Titel (optional) [________]  Leer = Dateiname ohne Endung.
   [Betriebsanleitung hochladen] (Primär)
```
- Tabelle wie `NachweisListe` (§6.7 ohne Plakette, `karte`, Caption „Betriebsanleitungen, neueste zuerst“). Größe deutsch mit Komma („2,1 MB“, „850 KB“), rechtsbündig, `tabular-nums`. Link „PDF öffnen“ mit `FileText`, neuer Tab und `sr-only` „: {Dateiname} (öffnet in neuem Fenster)“ wie bei Nachweisen.
- Unter 640 px: Spalten Größe und Hochgeladen wandern als `fein`-Zeile unter den Titel („2,1 MB · 01.12.2026 · Marco Lindner“).
- Erfolg nach dem Upload (über der Tabelle, Fokus): „Betriebsanleitung gespeichert“ (Text der Action) + zweiter Satz aus F-84: „Enthält die Anleitung eine Prüffrist des Herstellers? Diese wirkt nur, wenn sie an der Prüfart als Herstellerfrist eingetragen und freigegeben ist.“ mit Link „Zu den Prüfarten“ (`#pruefarten`).
- 10 Dokumente erreicht: statt der Disclosure die Zeile „Höchstens 10 Dokumente je Gerät. Die Grenze ist erreicht.“ (`klein`, steel).
- Leer: Leerzustand klein (h3, wie `NachweisListe`): „Noch keine Betriebsanleitung.“ · mit Recht „Laden Sie die Anleitung des Herstellers als PDF hoch.“, sonst „Die Anleitung lädt der Verantwortliche des Bereichs hoch.“
- PRF und ausgemusterte Geräte: Liste ja, Upload nein. MA: Abschnitt fehlt.
- **Don't:** kein Löschen, kein „ersetzt“-Kennzeichen (Q-102), keine Vorschau im iframe.

### 8.30 `/admin/aufbewahrung` (FE-39)
```
Verwaltung (h1)
Mitglieder · Bereiche · Aufbewahrung · KI-Import (Tabs, VerwaltungNav)
Aufbewahrung von Nachweisen (h2)
Standard  bzw.  Eingestellt am 01.12.2026 von Katrin Vogel   (klein, steel)
i {AUFBEWAHRUNG_HINWEIS}                                      (Hinweis, max-w-prose)
┌ Nachweise ausgemusterter Geräte mindestens aufbewahren (fieldset) ┐
│ (•) Unbegrenzt aufbewahren                                         │
│ ( ) Für eine feste Zahl von Jahren                                 │
│     Anzahl Jahre [ 10 ] Jahre nach der Ausmusterung  (9 rem, 1–30) │
└────────────────────────────────────────────────────────────────────┘
Für Geräte im Bestand bleiben Nachweise, solange das Gerät geführt wird,
mindestens bis zur nächsten Prüfung (§ 14 Abs. 7 BetrSichV).   (klein, steel)
[Aufbewahrung speichern] (Primär)
```
- Felder `modus` (Radio `unbegrenzt` / `jahre`) und `jahre` (`type="number"`, `min=1`, `max=30`, Einheit „Jahre nach der Ausmusterung“ rechts). Das Zahlenfeld ist ohne JavaScript immer sichtbar, eingerückt 24 px unter seinem Radio; mit `:has()` ausgeblendet bei „Unbegrenzt“. Feldfehler `jahre` unter dem Feld.
- Tab „Aufbewahrung“ steht **vor** „KI-Import“, weil er immer da ist und der KI-Tab nur bedingt (feste Position).
- Erfolg über dem Formular mit dem Text der Action, Fokus darauf; Stand-Zeile aktualisiert.
- Breite max. 48 rem. Keine Plakette, kein Dialog (umkehrbar).

---

## 7. Layout-Raster – Ergänzung

| Seitentyp | Breite | Raster |
|---|---|---|
| `/export` | max. 48 rem | einspaltig |
| `/export/bericht` | Bildschirm: Blatt 210 mm im eigenen Scrollcontainer; Druck: A4, 186 mm Nutzbreite | einspaltig, Tabellen `table-layout: fixed` |
| `/geraete/[id]/bearbeiten` | max. 40 rem | einspaltig |
| `/admin/aufbewahrung` | max. 48 rem | einspaltig |

---

## 9. Vorschlag an Max – nur zur Kenntnis

Kein neuer Grundwert. Zur Kenntnis, Einwand bis zur Abnahme von BE-48 bzw. FE-36:
- **E-18:** Die volle brick-Fläche (Nutzungsband) erscheint zum ersten Mal in einer Mail an Büro-Rollen. Es ist dasselbe Band mit derselben Aussage, keine neue Fläche.
- **E-19:** Die Leer-Plakette bekommt die Größen 40 und 96 als Ersatz der Plakette bei ausgemusterten Geräten.

---

## 10. Entscheidungen – Ergänzung

### E-16 Bericht öffnet in einem neuen Tab (01.12.2026, I4c)
`formTarget="_blank"` (Backlog FE-32). Die Druckseite hat keine App-Navigation und soll das ausgefüllte Formular nicht ersetzen. Der Knopf sagt es sichtbar: „Bericht öffnen (neuer Tab)“. E-15 („einzige Stelle mit `target="_blank"`“) gilt damit für Formulare nicht mehr; PDF-Links öffnen ohnehin einen neuen Tab.

### E-17 Seitenkopf und Seitenzahl des Berichts über den Browser (01.12.2026, I4c)
F-69 verlangt einen Fuß je Seite „soweit der Browser das unterstützt“. Feste Fußelemente (`position: fixed`) überdecken am Seitenende Tabelleninhalt, und `@page`-Randfelder mit Seitenzahl werden nicht von allen Browsern unterstützt. **Entscheidung:** Der Bericht setzt einen sprechenden `<title>` („Prüfbericht {Betrieb} – Stichtag {TT.MM.JJJJ}“), lässt 15 mm Rand und bittet in der Bildschirmleiste, im Druckdialog „Kopf- und Fußzeilen“ einzuschalten. Dann druckt der Browser Titel, Datum und Seitenzahl. Zusätzlich wiederholt jeder Tabellenkopf den Bereich (§8.29). Kein eigenes CSS für Seitenfüße. In QA-8a mit Chrome und Firefox bestätigen.

### E-18 Nutzungsband in der Sofortmail an Büro-Rollen (01.12.2026, I4d)
Backlog-Default: „Kopf mit Band ‚Nicht verwenden‘“. §2.4 erlaubt die volle brick-Fläche nur im Nutzungsband. **Entscheidung:** Die Sofortmail nutzt genau dieses Band (Markup wie `mail-vorlagen.md` §7), denn ihre Aussage ist dieselbe: Das Gerät darf nicht verwendet werden. Die zweite Zeile ist der Zustand („Gefährlicher Mangel gemeldet“), nicht die MA-Handlung („Verantwortlichen informieren“), weil der Empfänger selbst verantwortlich ist. Die Handlung für Verantwortliche steht unter dem Band als eigener Satz. Der Kopf bleibt steel wie in allen Mails. Die Ausnahme bleibt an eine Aussage gebunden, nicht an eine Zielgruppe.

### E-19 Ausgemustert in Listen: Leer-Plakette und neutrale Marke mit „–“ (01.12.2026, I4e)
F-80: „statt Ampel das Kennzeichen ‚Ausgemustert‘ (Text + Symbol); keine Prüfplakette mit Termin“. Eine leere Plakettenspalte würde die Tabelle aus dem Takt bringen und wie ein Ladefehler wirken. **Entscheidung:** In der Plakettenspalte steht die Leer-Plakette 40 (gestrichelt, „–“ = kein Termin), daneben die neutrale Marke „Ausgemustert“ mit „–“ im Kreis. Neutral, weil keine Handlung nötig ist (E-2). Das Kennzeichen §6.31 (eckig) passt nicht, denn es ist ausdrücklich kein Status; „Ausgemustert“ ist ein Betriebsstatus.

### E-20 Navigationspunkt „Export“ nach „Mängel“ (01.12.2026, I4c)
Export ist der Kaufgrund (R-25) und gehört zu den Kernaufgaben der Sifa. Er steht nach „Mängel“ und vor „Etiketten“. ADM sieht damit sechs Hauptpunkte (Geräte, Mängel, Export, Etiketten, Erinnerungen, Verwaltung); am Handy bleiben die ersten drei ohne Scrollen sichtbar. Die Mitarbeiter- und Prüfernavigation ändert sich nicht.

### E-21 ZIP-Fortschritt als Leiste, nicht als Plakette (01.12.2026, I4c)
Eine sich füllende Plakette wäre naheliegend, verstößt aber gegen §5.4 (Segmente sind Monate, nie Prozent). Deshalb eine eckige Leiste in steel mit „{n} von {m}“. Die Glyph-Plakette dreht nur, solange die Dauer unbekannt ist (Manifest lädt), wie in jedem Button.
