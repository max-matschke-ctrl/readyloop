# Umsetzung I4c, I4d, I4e – Gestaltung für frontend-dev und Mail-HTML für BE-48 (Stand 01.12.2026)

Ergänzt `umsetzung.md` (§0 Definition of Done gilt weiter) und `umsetzung-i3k-i4.md` (I4-0 gilt sinngemäß). Paketnamen, Dateien, Daten, Rechte und Vertragstexte kommen aus `docs/backlog.md` §16–§17. Hier stehen Gestaltung und zusätzliche Abnahme. Gestaltung: `designsystem-i4.md` (kurz „DS4“), daneben `designsystem.md` (DS) und `designsystem-i3k-i4.md` (DS+). Bei Widerspruch gilt für Aussehen und Verhalten DS4, für Daten und Vertragstexte der Backlog.

D-I4c, D-I4d und D-I4e sind mit dieser Lieferung erledigt. FE-15a liegt unverändert in `umsetzung.md` „FE-15a“.

---

## I4-R0 Gilt zusätzlich für jedes Paket FE-32 bis FE-39
1. `globals.css` bleibt unverändert (Backlog §16.0.1). Neues mit Tailwind-Utilities und vorhandenen Klassen (`karte`, `feld`, `label`, `btn-*`, `link`, `band-*`) und vorhandenen Komponenten (`Meldung`, `Leerzustand`, `Kennzeichen`, `PlaketteLeer`, `PlaketteGlyph`, `formular`-Bausteine). Ausnahme: `src/app/export/bericht/bericht.css` (FE-33).
2. Büro-Größen: Buttons und Felder 40 px, Checkbox-/Radio-Zeilen 40 px.
3. Status nie nur über Farbe. Jede Frist mit Quelle und Stufe (Büro-Ansichten und Bericht).
4. Server-Texte (`meldung`, `feldfehler`, Konstanten aus dem Vertrag) wörtlich. Eigene Sätze nur nach DS4.
5. Ohne JavaScript bedienbar, wo DS4 nichts anderes sagt (einzige Ausnahme: ZIP, FE-34).
6. 360 und 1280 px: kein seitenweites horizontales Scrollen.
7. Keine Namen von Meldern, Haltern oder Mitarbeitern in Export, Bericht und Mail.

---

## D-I4c Export (erledigt)
DS4 Leitsatz 13, §6.40, §6.41, §8.28, §8.29, §5.3 Ergänzung, §7, E-16, E-17, E-20, E-21.

### FE-32 Export-Seite und Navigation
**DS4:** §6.40, §8.28, E-16, E-20. **Dateien:** wie Backlog (`src/app/export/page.tsx`, `src/components/ExportFormular.tsx`, `src/components/AppHeader.tsx`).
- Navigationspunkt „Export“ nach „Mängel“, vor „Etiketten“ (neuer `NavSchluessel` `export`, aktiv auf `/export` und `/export/bericht`).
- Formatliste als eine `karte` mit drei Zeilen; „Excel herunterladen“ Primär, Bericht und ZIP Sekundär; Erklärsatz und Grenze je Zeile aus `kontext.grenzen`.
- Vorbelegung aus gültigen `searchParams` (Rückweg aus dem Bericht).
- Mit JavaScript lädt „Excel herunterladen“ per `fetch` (Busy-Zustand, Erfolg mit Dateiname, Feldfehler aus 400); ohne JavaScript normales Absenden.
- Platzhalterzeile für das ZIP („ZIP mit Nachweisen erstellen (benötigt JavaScript)“) serverseitig gerendert.

**Abnahme:**
- US-55 und US-59 (Rechte-Teil) im Demo-Modus. ADM, SIF, VER sehen „Export“ an dritter Stelle nach „Geräte“ und „Mängel“; PRF und MA nicht.
- VER Lager (ein Bereich): keine Checkboxliste, Zeile „Bereich: Lager“, Formular enthält kein `bereich`-Feld. SIF: Checkboxen für alle Bereiche, alphabetisch.
- `stichtag` hat `min` = `kontext.minStichtag` und `max` = heute. Stichtag morgen (per URL) → Feldfehler am Stichtag, keine Datei.
- „Alle Nachweise ab“ ohne JavaScript sichtbar; mit JavaScript nur bei Auswahl „Alle Nachweise ab“.
- Ohne JavaScript: Excel lädt herunter, Bericht öffnet im neuen Tab, ZIP-Zeile zeigt „(benötigt JavaScript)“ und keinen Knopf.
- Mit JavaScript: Klick auf Excel zeigt „Excel wird erstellt …“, danach Erfolg „Excel heruntergeladen: readyloop-pruefstand_Elbtal-Foerdertechnik_{heute}.xlsx“. Ein 400 mit `feldfehler.bereichIds` erscheint als Feldfehler bei „Bereiche“, nie als JSON-Seite.
- Hinweis „Fristen erscheinen immer mit Quelle und Stufe. …“ steht unter der Formatliste.
- Kein `<Link>`/`next/link` auf `/export/bericht` im HTML der Seite (Prefetch).
- Keine Plakette auf der Seite.

### FE-33 Prüfbericht (Druckseite)
**DS4:** §8.29, §5.3 Ergänzung (Druck 10 mm), Leitsatz 13, E-17. **Dateien:** wie Backlog (`src/app/export/bericht/page.tsx`, `bericht.css`, `src/components/ExportBericht.tsx`). Setzt FE-15a voraus (`Pruefplakette druck`).
- Bericht schwarz-weiß auch am Bildschirm; farbig nur die Bildschirmleiste.
- Tabelle je Bereich mit `<colgroup>` in mm (11/36/28/42/24/17/28), `thead` mit Bereichszeile und Spaltenköpfen, je Gerät ein `<tbody>`, Gerätezelle mit `rowspan`.
- Frist nur über `fristText()` bzw. `fristZellen()`; Status mit Symbol im schwarzen Kreis und `FRIST_STATUS_LABEL`.
- „Drucken / Als PDF speichern“ als kleine Client-Komponente (`window.print()`).

**Abnahme:**
- US-57 im Demo-Modus, Druckvorschau Chrome und Firefox, A4 hoch, 100 %: keine Bedienelemente, keine Kopfleiste, kein Demo-Banner im Druck; Tabellenkopf **mit Bereichszeile** wiederholt sich auf jeder Seite; keine Zeile über einen Seitenumbruch geteilt; ein Gerät mit 3 Prüfarten steht zusammen.
- Schwarzweiß-Test (Druck auf Schwarzweiß-Laser oder PDF in Graustufen): alle Status über Symbol und Text unterscheidbar; keine Grauflächen.
- Das HTML enthält zu jeder Monatszahl einer Frist im selben Tabellenfeld „Stufe“ (Test über alle Frist-Zellen); ohne Frist „Frist über GBU festlegen“ ohne Monatszahl.
- Plakettenspalte: `Pruefplakette druck` in einem 10-mm-Container; ihr `aria-label` enthält kein Statuswort; der Status steht in der Statusspalte. Ausgemustertes Gerät (Option an): Leer-Plakette, „Ausgemustert“ und „Nachweise aufzubewahren bis …“.
- `ExportBericht` verwendet keine Statusfarben-Klassen (`brick`, `moss`, `ochre` kommen im Bericht-Markup nicht vor).
- Stichtag vor heute: Kasten mit `EXPORT_REKONSTRUKTION_HINWEIS` wörtlich im Kopf. Prüfart mit Entwurf: Kasten mit dem Text aus `exportHinweise`.
- Abschnitt „Offene Mängel am Stichtag“ mit 5 Spalten; ohne Mängel der Satz „Keine offenen Mängel am Stichtag.“. Fixture mit Melder „Jonas Richter“: Name kommt im HTML nicht vor.
- > 1 000 Zeilen (Fixture): Fehler mit der Meldung wörtlich und Link „Zurück zum Export“ auf `/export?{dieselben Parameter}`; kein Druckblatt.
- `<title>` „Prüfbericht Elbtal Fördertechnik GmbH – Stichtag {TT.MM.JJJJ}“, `robots` noindex.
- Bildschirm 360 px: Blatt scrollt im eigenen Container, die Seite nicht.

### FE-34 ZIP im Browser
**DS4:** §6.41, E-21. **Dateien:** wie Backlog (`src/components/ExportZip.tsx`, `src/components/ExportFormular.tsx`).

**Abnahme:**
- US-58 im Demo-Modus (ZIP entpacken, `sha256sum -c` gegen `pruefsummen.txt`).
- Während des Ladens: `<progress>` mit `value`/`max`, Zeile „{n} von {m} Nachweisen · {x} MB“, Knopf „Abbrechen“; Formular (`fieldset`) `disabled`; die Live-Ansage aktualisiert höchstens bei jedem 10. Nachweis und am Ende.
- Fortschrittsleiste eckig (Radius 4), steel auf steel-100, keine Statusfarbe; keine Plakette als Fortschritt.
- Fertig ohne Abweichung: Erfolg „ZIP erstellt: {m} von {m} Nachweisen.“ + Dateiname (Mono). Manipuliertes Manifest (Prüfsumme falsch, Test): Warnung „ZIP erstellt: {m−1} von {m} Nachweisen.“ mit Liste (Pfad, „Prüfsumme weicht ab“) und Eintrag in `LIESMICH.txt` unter „Nicht enthalten / Abweichung“.
- Abbrechen: Hinweis „Abgebrochen. Es wurde nichts heruntergeladen.“, kein Download, Formular wieder bedienbar.
- 422 (501 Nachweise): Fehler mit „Bitte Zeitraum oder Bereiche verkleinern.“ wörtlich, kein Download. Über 300 MB: Fehlertext nach DS4 §6.41.
- Fokus nach Fertig, Abbruch oder Fehler auf der Meldung.

---

## D-I4d Sofortmeldung (erledigt)
DS4 §12a, §6.23 Ergänzung, §8.20 Ergänzung, E-18. HTML unten unter „BE-48“.

### FE-35 Versandprotokoll und Benachrichtigungen
**DS4:** §6.23 Ergänzung, §8.20 Ergänzung. **Dateien:** wie Backlog (`ProtokollTabelle.tsx`, `BenachrichtigungKarte.tsx`, `einstellungen/benachrichtigungen/page.tsx`).
- `Kennzeichen` mit `POSTEN_IN_SUMME_LABEL` hinter dem `stufeLabel` des Postens (Tabelle und Karten); Fußsatz unter der Postentabelle, wenn mindestens ein Posten `inSumme` hat.
- Posten einer Sofortmail: Spaltenkopf „Gemeldet am“ statt „Fällig am“.
- Benachrichtigungen: Karte für `benachrichtigung`, danach je Eintrag aus `weitere` eine Pflicht-Karte mit `MANGEL_SOFORT_BEGRUENDUNG`.

**Abnahme:**
- US-68 im Demo-Modus: Der 51. Posten trägt das Kennzeichen „in Summe genannt“ (eckig, steel-50), die übrigen nicht; in Tabelle **und** Kartenansicht (< `lg`); Fußsatz „In Summe genannt: …“ erscheint genau bei dieser Mail.
- Sofortmail im Protokoll: Art „Sofortmeldung gefährlicher Mangel“ vollständig (Umbruch statt Kürzung), Empfänger mit Name und Rolle, Posten mit „Gefährlicher Mangel“ als Text und Spaltenkopf „Gemeldet am“; kein Melder.
- Filter „Art“ enthält „Sofortmeldung gefährlicher Mangel“.
- US-60 (Benachrichtigungen-Teil): VER sieht zwei Karten in der Reihenfolge Fristen-Erinnerung, Sofortmeldung; beide mit `Lock`-Zeile „Pflicht – kann nicht abbestellt werden“ und ohne Button. PRF und MA sehen genau eine Karte.

### BE-48 Mail-Vorlage Sofortmeldung (HTML und Text, für backend-dev)

Gilt zusammen mit F-76, §17.5 (`renderMangelSofort`) und `mail-vorlagen.md` (§2 Farben, §3 Regeln, §4 Gerüst, §5.3 Button, §5.6 Plakette, §8 Textteil). Alle `{{…}}` mit `escapeHtml`. HTML ohne Zeilenumbrüche und Einrückung zusammensetzen (unten nur zur Lesbarkeit umbrochen).

**Betreff:** `Readyloop · {Betrieb}: Gefährlicher Mangel – {Bezeichnung} nicht verwenden`
- `{Betrieb}` zuerst auf 60 Zeichen kürzen („…“, wie `mail-vorlagen.md` §6.1). Dann `{Bezeichnung}` so kürzen („…“), dass der Betreff ≤ 150 Zeichen bleibt. „ nicht verwenden“ steht immer am Ende. Danach CR/LF entfernen.

**Vorschauzeile** (≤ 110 Zeichen, sonst hart mit „…“ kürzen, danach Füllzeichen wie §4):
`{Bezeichnung} ({Bereich}): Gefährlicher Mangel gemeldet. Gerät nicht verwenden lassen und Mangel bearbeiten.`

**Kopfzeile** (`{{kopfzeile}}` im Gerüst §4): `Sofortmeldung gefährlicher Mangel vom {TT.MM.JJJJ}, {HH:MM} Uhr` (aus `gemeldetAm`, Europe/Berlin).

**Inhalt** (ersetzt im Gerüst §4 die Platzhalter `einleitung` bis `entwurfshinweis`; die Zeilen „Guten Tag,“ und Einleitung stehen hier vollständig):
```html
<p style="margin:0 0 12px;font-size:16px;line-height:24px">Guten Tag,</p>
<p style="margin:0 0 16px;font-size:16px;line-height:24px">an einem Gerät im Bereich {{bereich}} wurde ein gefährlicher Mangel gemeldet.</p>

<!-- BAND (E-18, Markup wie mail-vorlagen.md §7) -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#a6452f" style="background:#a6452f;border-radius:6px;padding:16px 20px;color:#ffffff"><p style="margin:0;font-size:22px;line-height:28px;font-weight:700;color:#ffffff">✕ Nicht verwenden</p><p style="margin:4px 0 0;font-size:16px;line-height:24px;color:#ffffff">Gefährlicher Mangel gemeldet</p></td></tr><tr><td height="16" style="font-size:0;line-height:0">&nbsp;</td></tr></table>

<!-- GERÄT: Text-Plakette „!“ (mail-vorlagen.md §5.6, Variante Zeichen vor_nutzung_pruefen) -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="56" valign="top" style="padding:12px 12px 12px 0;border-top:1px solid #c5ccd5;border-bottom:1px solid #c5ccd5"><div style="width:40px;height:40px;border:2px solid #a6452f;border-radius:50%;background:#f9ece8;text-align:center;font-size:20px;line-height:40px;font-weight:700;color:#a6452f">!</div></td>
<td valign="top" style="padding:12px 0;border-top:1px solid #c5ccd5;border-bottom:1px solid #c5ccd5"><b style="font-size:16px;line-height:24px">{{geraet}}</b><br><span class="m">{{inventarnummer}}</span> · {{bereich}} · {{pruefart}}<br><b>Gefährlich – Weiterbetrieb nicht zulässig</b><br>Gemeldet am: {{TT.MM.JJJJ}}, {{HH:MM}} Uhr<br>Gemeldet von: {{melderRolle}}<br>{{{rolle}}}{{hinweis}}</td>
</tr></table>

<!-- HANDLUNG -->
<p style="margin:16px 0;font-size:16px;line-height:24px">Bitte sorgen Sie dafür, dass das Gerät nicht verwendet wird, und bearbeiten Sie den Mangel in Readyloop.</p>

<!-- BUTTON: mail-vorlagen.md §5.3 mit buttontext „Mangel öffnen“, url {{siteUrl}}/maengel/{{mangelId}} -->
{{{button}}}

<p style="margin:12px 0 0;font-size:14px;line-height:20px;color:#44546a">Zum Öffnen ist eine Anmeldung nötig. Beschreibung und meldende Person stehen aus Datenschutzgründen nur in Readyloop.</p>
```
- `inventarnummer = null` → `<span class="m">…</span>` und das folgende „ · “ entfallen; die Zeile beginnt dann mit dem Bereich.
- `pruefart = null` → „ · {{pruefart}}“ entfällt.
- `melderRolle` = `MELDER_ROLLE_LABEL[kontext.melderRolle]`.
- `rolle`: `mail.rolle === 'zustaendig'` → `<b>Sie sind zuständig</b>`; sonst `Zur Kenntnis` (Text aus `POSTEN_ROLLE_LABEL`).
- `hinweis`: bei `mail.hinweis` → „ · Bereich ohne Verantwortlichen“, sonst leer.
- Kein Link auf den Gerätenamen (eine Hauptaktion, Leitsatz 5).

**Fuß** (`{{{fuss}}}` im Gerüst §4):
```html
<p style="margin:0 0 8px">Sie erhalten diese Mail als {{rolleEmpfaenger}} bei {{betrieb}}.</p>
<p style="margin:0 0 8px">{{MANGEL_SOFORT_BEGRUENDUNG}} <a href="{{siteUrl}}/einstellungen/benachrichtigungen" style="color:#44546a">Ihre Benachrichtigungen</a></p>
<p style="margin:0">Readyloop – Prüffristen für Arbeitsmittel. Stand: Meldung vom {{TT.MM.JJJJ}}, {{HH:MM}} Uhr. Den aktuellen Stand zeigt Readyloop.</p>
```
- `rolleEmpfaenger` = `ROLLE_LABEL[mail.empfaenger.rolle]`. Keine Abmeldezeile, kein `List-Unsubscribe`.

**Textteil** (Regeln `mail-vorlagen.md` §8; Beispiel Demo, Jonas meldet an L-002, Mail an Marco Lindner):
```
Readyloop · Elbtal Fördertechnik GmbH
Sofortmeldung gefährlicher Mangel vom 01.12.2026, 09:14 Uhr

Guten Tag,

an einem Gerät im Bereich Lager wurde ein gefährlicher Mangel gemeldet.

✕ NICHT VERWENDEN – Gefährlicher Mangel gemeldet

[!] Elektro-Hubwagen · L-002 · Lager
  Schwere:       Gefährlich – Weiterbetrieb nicht zulässig
  Gemeldet am:   01.12.2026, 09:14 Uhr
  Gemeldet von:  Mitarbeiter/in
  Rolle:         Sie sind zuständig

Bitte sorgen Sie dafür, dass das Gerät nicht verwendet wird, und
bearbeiten Sie den Mangel in Readyloop.

Mangel öffnen (Anmeldung nötig):
https://app.readyloop.de/maengel/…

Beschreibung und meldende Person stehen aus Datenschutzgründen nur in
Readyloop.

------------------------------------------------------------------------
Sie erhalten diese Mail als Verantwortlicher bei Elbtal Fördertechnik
GmbH.
Diese Sofortmeldung gehört zur Organisation des Arbeitsschutzes Ihres
Betriebs (§ 16 ArbSchG) und kann nicht abbestellt werden. Empfänger legt
der Admin je Bereich fest.
Ihre Benachrichtigungen:
https://app.readyloop.de/einstellungen/benachrichtigungen

Readyloop – Prüffristen für Arbeitsmittel. Stand: Meldung vom
01.12.2026, 09:14 Uhr. Den aktuellen Stand zeigt Readyloop.
```
- Mit Prüfart: Zeile `  Prüfung:      {Prüfart}` vor „Schwere“. Kopie: `  Rolle:         Zur Kenntnis`; Hinweis angehängt: `Zur Kenntnis · Bereich ohne Verantwortlichen`.
- „NICHT VERWENDEN“ in Versalien wie `mail-vorlagen.md` §8.3 (ersetzt die Fläche).

**Abnahme BE-48 (zusätzlich zum Backlog):**
1. Snapshot HTML enthält in dieser Reihenfolge: Kopf `#44546a` mit Kopfzeile, „Guten Tag,“, Band (`bgcolor="#a6452f"`, „Nicht verwenden“, „Gefährlicher Mangel gemeldet“), Plakette (`border-radius:50%`, Inhalt „!“), Handlungssatz, Button „Mangel öffnen“, Datenschutzsatz, Fuß mit `MANGEL_SOFORT_BEGRUENDUNG`.
2. Genau zwei `<a`: Button (`href` = `{siteUrl}/maengel/{mangelId}`) und „Ihre Benachrichtigungen“.
3. HTML und Text enthalten `/gemeldet von:\s+Mitarbeiter\/in/i` (ohne Groß-/Kleinschreibung prüfen; die Vorlage schreibt „Gemeldet von:“).
4. Kein „Frist“, „Monate“, „Stufe“ und kein „Diese Mails abbestellen“ in HTML und Text.
5. `inventarnummer = null` und `pruefart = null`: Die Gerätezeile unter dem Namen lautet genau „Lager“ (kein „·“ davor oder danach, kein „ ·  · “).
6. Kopie: „Zur Kenntnis“ ohne `<b>`; mit Hinweis „Zur Kenntnis · Bereich ohne Verantwortlichen“.
7. Betrieb mit 80 Zeichen und Bezeichnung mit 120 Zeichen: Betreff ≤ 150, endet auf „ nicht verwenden“, enthält zweimal „…“.
8. HTML ohne `\n`, ohne `#c8902e`, ohne `<img`, `<script`, `<link`, `<svg`, `http://`; `<style>` nur `.m` (+ MSO-Block); HTML < 15 000 Byte.
9. Textteil: keine Zeile über 72 Zeichen außer URL-Zeilen; enthält „✕ NICHT VERWENDEN – Gefährlicher Mangel gemeldet“ und „[!] “.
10. Vorschauzeile ≤ 110 Zeichen, vor der ersten Tabelle.
11. Gate G-5b/G-6 manuell: Classic Outlook (Plakette eckig, Band rechteckig, Button klickbar), Gmail-App mit GMX-Konto, Apple Mail iOS hell und dunkel – Band, „!“ und Text lesbar.

---

## D-I4e Lebenszyklus (erledigt)
DS4 Leitsatz 14, §6.6 Ergänzung, §6.42, §8.5a, §8.4a, §6.43, §6.44, §8.30, §5.3 Ergänzung, E-19.

### FE-36 Ausmustern und Anzeige „Ausgemustert“
**DS4:** §6.6 Ergänzung, §6.42, §8.5a, §8.4a, §5.3 Ergänzung, E-19. **Dateien:** wie Backlog, **zusätzlich** `src/components/PlaketteGlyph.tsx` (nur Typ von `PlaketteLeer.groesse` auf `40 | 64 | 96` erweitern) und, falls die Datei frei ist, `src/app/g/[token]/page.tsx` (Kopf-Plakette 96 bei ausgemustert als `PlaketteLeer`). Beide überschneiden sich mit keinem anderen I4-Paket; siehe „Abweichungen“.
- `BetriebsstatusBadge`: `ausgemustert` neutral mit Kreis „–“ (weiß, Rahmen steel-400); `ausser_betrieb` unverändert.
- Akte: `AusmusternForm` als Disclosure unter „Betriebsstatus“; ausgemustert: Kopf mit `PlaketteLeer` 96 und Marke, Hinweis-Kasten mit Datum, Grund, Aufbewahrung bzw. Nachfrist-Satz, Satz „Fristen und Status werden nicht mehr überwacht. …“, für ADM Disclosure `ReaktivierenForm`; gesperrte Formulare werden weggelassen.
- Liste: stiller Link „Ausgemusterte anzeigen“, Chip „Mit ausgemusterten ✕“; Zeile mit `PlaketteLeer` 40, Marke, „–“ als Fälligkeit.
- `TokenAktionen`: bei `ausgemustert` gar nichts rendern.
- `VerlaufListe`: „Ausgemustert: {Begründung}“, darunter `fein` „Zuordnung gelöst“ bzw. „Übernahme beendet“, nur wenn `true`; Punkt steel-400.

**Abnahme:**
- US-62 (Anzeige): VER Lager, Gerät mit Übernahme und zwei Mängeln → Warnung „Das passiert beim Ausmustern:“ mit „2 offene Mängel bleiben offen“ und „Übernahme durch eine Person wird beendet“, ohne Namen. Ein Mangel → „1 offener Mangel bleibt offen“. Ohne Folgen keine Warnung.
- Ohne Checkbox oder mit Begründung < 10 Zeichen → Feldfehler am Feld, Fehlerübersicht ab zwei Fehlern (§6.10). Checkbox-Label = `AUSMUSTERUNG_BESTAETIGUNG` wörtlich. Button „Gerät ausmustern“ im Stil Gefährlich, kein `<dialog>`.
- Nach dem Ausmustern: Erfolg „Gerät ausgemustert“; Kopf mit Leer-Plakette 96 und Marke „Ausgemustert“; Kasten „Ausgemustert am {Datum} – Leiter irreparabel beschädigt“, „Nachweise aufzubewahren bis …“ bzw. „unbegrenzt.“; keine Formulare für Nachweis, Anlass, Frist, Prüfer, Verschieben, Betriebsstatus, Zuordnung, Etikett erneuern, Stammdaten, Upload; Mängel behalten „Kenntnis nehmen“/„Beheben“.
- Nachfrist abgelaufen (Fixture): Satz aus F-82 statt „aufzubewahren bis“, als Hinweis, kein Löschknopf.
- ADM sieht „Ausmusterung zurücknehmen“, VER nicht. Nach Rücknahme: Marke „Außer Betrieb“ (brick-50, ✕), Meldung der Action wörtlich.
- US-63 (Anzeige): `/geraete` ohne L-008; nach „Ausgemusterte anzeigen“ L-008 mit Leer-Plakette, Marke „Ausgemustert“, „am {Datum}“ und „–“ als Fälligkeit; Chip entfernt den Filter. QR-Seite von L-008: Band „Nicht verwenden – Ausgemustert“, keine Aktionen.
- Graustufen: Marke „Ausgemustert“ und „Außer Betrieb“ sind über Symbol („–“ / „✕“) und Text unterscheidbar.
- Ohne JavaScript bedienbar; 360/1280 px.

### FE-37 Stammdaten bearbeiten
**DS4:** §6.43. **Dateien:** wie Backlog.

**Abnahme:**
- US-64 im Demo-Modus. P-005 (`wechselnd`, übernommen), Kategorie → Ortsgebunden: Mit JavaScript erscheinen sofort Warnung „Die Übernahme durch eine Person wird beendet.“ und Checkbox „Folgen bestätigt“; ohne JavaScript nach dem ersten Absenden als Feldfehler an `folgenBestaetigt`, danach Checkbox sichtbar.
- Kategorie → Wechselnder Einsatzort: keine Warnung, keine Checkbox.
- „l 003“ → Feldfehler „Diese Inventarnummer gibt es schon.“ an der Inventarnummer, ohne Angaben zum anderen Gerät.
- Einsatzort-Select: erste Option „Wie Bereich ({Einsatzort})“; Hilfetext „… Die Frist ändert sich nie von selbst.“
- Hinweis „Nicht hier änderbar: Bereich …“ über dem Formular.
- Bezeichnung geändert → Akte mit Erfolg „Stammdaten gespeichert.“, Satz „Aufkleber zeigen die alten Angaben, bis Sie sie neu drucken.“ und Link „Etikett drucken“ auf `/etiketten?geraet={id}`.
- Ohne Änderung: Meldung „Keine Änderung.“ über den Aktionen.
- Link „Stammdaten bearbeiten“ nur bei `darfBearbeiten` und nicht ausgemustert; SIF/PRF sehen ihn nicht; ausgemustert oder SIF/PRF per URL → 404.
- Labels und Reihenfolge der Felder gleich wie in „Gerät anlegen“; 360/1280 px.

### FE-38 Betriebsanleitung in der Akte
**DS4:** §6.44. **Dateien:** wie Backlog.

**Abnahme:**
- US-66 im Demo-Modus: VER Lager lädt ein PDF mit 2 097 152 Byte und Titel → Erfolg „Betriebsanleitung gespeichert“ mit dem F-84-Satz und Link „Zu den Prüfarten“; Tabelle zeigt Titel, Dateiname (Mono), „2,0 MB“, Datum (Mono), Name, „PDF öffnen“ (neuer Tab, `sr-only`-Zusatz).
- Feste Zeile unter der Überschrift: „Prüffristen aus der Anleitung wirken nur, wenn …“.
- `.docx` oder > 10 MB → Feldfehler an der Datei, Server-Text wörtlich. Bei 10 Dokumenten: keine Disclosure, Satz „Höchstens 10 Dokumente je Gerät. Die Grenze ist erreicht.“
- PRF mit Zuweisung: Liste und „PDF öffnen“, keine Upload-Disclosure. Ausgemustertes Gerät: Liste ja, Upload nein.
- Leerzustand mit Recht: „Noch keine Betriebsanleitung.“ + „Laden Sie die Anleitung des Herstellers als PDF hoch.“; ohne Recht zweiter Satz „Die Anleitung lädt der Verantwortliche des Bereichs hoch.“
- Abschnittsleiste mit Anker „Betriebsanleitung {n}“ zwischen Nachweise und Verlauf. Verlauf: „Betriebsanleitung hochgeladen: {Titel}“.
- 360 px: Größe und Datum als `fein`-Zeile unter dem Titel, kein horizontales Scrollen.

### FE-39 Aufbewahrungs-Nachfrist
**DS4:** §8.30. **Dateien:** wie Backlog.

**Abnahme:**
- US-65 im Demo-Modus: Default „Unbegrenzt aufbewahren“ ausgewählt, Stand „Standard“, Hinweis mit `AUFBEWAHRUNG_HINWEIS` wörtlich.
- 10 Jahre speichern → Erfolg (Text der Action), Stand „Eingestellt am {Datum} von {Name}“; Radio „Für eine feste Zahl von Jahren“ und Feld mit 10 bleiben gewählt.
- 0 oder 31 → Feldfehler unter „Anzahl Jahre“ (Server-Text).
- Zahlenfeld ohne JavaScript sichtbar; mit JavaScript nur bei „Für eine feste Zahl von Jahren“.
- Tabs: Mitglieder · Bereiche · Aufbewahrung · KI-Import (KI nur wenn eingerichtet); „Aufbewahrung“ mit `aria-current="page"`.
- SIF/VER/PRF/MA → 404, Tab fehlt. Ohne JavaScript bedienbar.

---

## Abweichungen und Ergänzungen zum Backlog (bitte im Backlog nachziehen)

| Punkt | Backlog | DS4 | Grund |
|---|---|---|---|
| Ort der Lieferung | `designsystem.md` §8.x, `umsetzung.md`, `mail-vorlagen.md` | neue Dateien `designsystem-i4.md`, `umsetzung-i4.md`; Mail-HTML hier unter „BE-48“ | Auftrag; vorhandene Dateien bleiben unverändert |
| FE-32 Excel ohne JSON-Fehlerseite | Absende-Knopf mit `formAction` | zusätzlich `fetch` mit JavaScript (Feldfehler am Feld), ohne JavaScript unverändert | 400-Antworten der Route sind JSON |
| FE-36 Dateien | Liste §16.0.1 | + `src/components/PlaketteGlyph.tsx` (Typ `groesse` 40), + `src/app/g/[token]/page.tsx` (Leer-Plakette 96, optional) | E-19; keine Überschneidung mit anderen I4-Paketen |
| E-15 | „einzige Stelle mit `target="_blank"`“ | Bericht-Formular ebenfalls neuer Tab | E-16 |
| Mail-Band | „Kopf mit Band ‚Nicht verwenden‘“ | Band unter Anrede und Einleitung, zweite Zeile „Gefährlicher Mangel gemeldet“ | E-18; Kopf bleibt steel wie alle Mails |
| BE-48 Test „gemeldet von“ | `„gemeldet von: Mitarbeiter/in“` | Vorlage schreibt „Gemeldet von:“; Test ohne Groß-/Kleinschreibung | Satzanfang im Label |

## Offene Punkte
- `designsystem.md` und `umsetzung.md` verweisen noch nicht auf `designsystem-i4.md`/`umsetzung-i4.md`. Ein Verweis im Kopf wäre gut, wer sie zuletzt bearbeitet.
- E-17 (Seitenzahl über die Kopf- und Fußzeilen des Browsers) in QA-8a mit Chrome und Firefox bestätigen; wenn ein Browser den Titel abschneidet, genügt die Bereichszeile im Tabellenkopf.
