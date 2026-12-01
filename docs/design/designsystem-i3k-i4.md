# Readyloop – Designsystem, Ergänzung I3K, I4a, I4b (Stand 01.12.2026)

Teil von `designsystem.md`, gleiche Nummerierung, gleiche Regeln (Tokens §2–§4, Plakette §5). Bei Widerspruch gilt **diese Datei** für die hier genannten Abschnitte. Was hier mit „ersetzt“ markiert ist, gilt in `designsystem.md` nicht mehr.
Grundlage: `docs/requirements.md` §3d–§3f (F-44–F-65), Backlog §10–§15. Q-61 bis Q-84 gelten mit ihrem Default. Umsetzung: `umsetzung-i3k-i4.md`.
Neue Grundwerte gibt es nicht: keine neue Farbe, keine neue Schrift, keine neue Plakettenvariante. Ein „Vorschlag an Max“ ist nicht nötig (§9 unverändert).

---

## Teil A – I3K: Kompakte Mitarbeiter-Ansicht

### Leitsatz 10 (neu, ergänzt §1)
**Drei Antworten, sonst nichts.** Mitarbeiter sehen je Gerät: Darf ich es benutzen? Ist es geprüft? Hat es Mängel? Fristwerte, Quelle, Stufe und Prüfarten gehören ins Büro (F-44). Leitsatz 3 („Quelle immer sichtbar“) gilt nur für Büro-Ansichten, denn dort steht jede Frist mit Quelle und Stufe.

### 6.34 Drei Aussagen (`KompaktAussagen`, I3K, neu)

Datei `src/components/KompaktAussagen.tsx`. Sie exportiert drei Dinge:
- `KompaktAussagen` mit den Props `{ aussagen; groesse: 'karte' | 'seite'; ohneNutzungsband?: boolean }`. Liefert eine Liste der Aussagen in der Reihenfolge Verwendbar · Geprüft · Mängel. Mit `ohneNutzungsband` fehlt die Aussage „Verwendbar“ ganz, weil die Seite oder Karte sie schon selbst oben zeigt.
- `KompaktNutzung` mit den Props `{ aussagen; groesse }`. Liefert nur die Aussage „Verwendbar“, als Band oder als Zeile (Tabelle unten).
- `kompaktPlakette(aussagen, naechsteFaelligkeit)` gibt `{ status: FristStatus; faelligAm: IsoDate | null }` für `Pruefplakette` zurück (E-11).

**Texte:** nur aus `kompaktTexte()` sowie `KOMPAKT_NUTZUNG_LABEL` und `KOMPAKT_NUTZUNG_GRUND_LABEL`, die im Band getrennt gesetzt werden. Eigene Sätze gibt es nicht.

**Symbole und Flächen.** Der Symbolkreis ist rund, weil er einen Status zeigt (§4.2). Die Glyphe ist `aria-hidden`.

| Aussage | Wert | Symbol | Kreis (Fläche / Rahmen / Glyphe) | Text (`kompaktTexte`) |
|---|---|---|---|---|
| Verwendbar | `nicht_verwenden` | ✕ | **Band** brick voll (E-4), Kreis weiß, Glyphe brick | `KOMPAKT_NUTZUNG_LABEL` groß, darunter `KOMPAKT_NUTZUNG_GRUND_LABEL[grund]` |
| | `unklar` | ? | ochre / – / ink | `nutzung` („Vor Nutzung Verantwortlichen fragen“) |
| | `verwendbar` | ✓ | moss / – / weiß | `nutzung` („Verwendbar“), darunter `nutzungZusatz` |
| Geprüft | `geprueft_bis` | ✓ | moss-50 / moss / moss-800 | „Geprüft bis 12.03.2027“ |
| | `ueberfaellig` | ✕ | brick-50 / brick / brick-800 | „Prüfung überfällig seit 01.11.2026“ |
| | `vor_nutzung_pruefen` | ! | brick-50 / brick 2 px / brick-800 | „Prüfung vor der Nutzung nötig“ bzw. „Letzte Prüfung nicht bestanden“ |
| | `unbekannt` | ? | ochre-50 / ochre-600 / ochre-dunkel | „Prüfdatum unbekannt“ |
| | `nicht_festgelegt` | ? | ochre-50 / ochre-600 **gestrichelt** / ochre-dunkel | „Prüftermin noch nicht festgelegt“ |
| Mängel | `keine` | ✓ | moss-50 / moss / moss-800 | „Keine offenen Mängel“ |
| | `offen` | ! | ochre-50 / ochre-600 / ochre-dunkel | „1 Mangel gemeldet“ bzw. „{n} Mängel gemeldet“ |
| | `gefaehrlich` | ⚠ | brick-50 / brick 2 px / brick-800 | „Gefährlicher Mangel gemeldet“ (bei n > 1 mit „· {n} Mängel offen“) |

Die Regel lautet: ✓ heißt „in Ordnung“, ✕ und ⚠ heißen „nicht benutzen bzw. Gefahr“, ! heißt „Handlung nötig“, ? heißt „unklar“. Eine Uhr verwenden wir nicht, weil „bald fällig“ keine Warnung mehr ist (F-45 e).

**Größen**

| | `karte` | `seite` (QR-Seite) |
|---|---|---|
| Symbolkreis | 24 px, Glyphe 13 px | 32 px, Glyphe 16 px |
| Aussagetext | `text` 16/24, Plex Sans **500**, ink | 20/28 Plex Sans 600, ink |
| `nutzungZusatz` | `klein` 14/20, ink | `text` 16/24, ink |
| Zeilenabstand der Liste | 8 px | 12 px |
| Band „Nicht verwenden“ | oberer Kartenrand, Innenabstand 12/16, Titel `h2` 20/28, Grund `text` 16 | volle Breite, Innenabstand 16/20, Titel `nutzung` 24/30, Grund `text` 16, Mindesthöhe 80 px |
| `unklar` / `verwendbar` | Zeile in der Liste (kein Band) | **Band** `band-unklar` bzw. `band-verwendbar`, Titel `nutzung` 24/30, Zusatz `text` 16 |

**Semantik**
- `<ul aria-label="Zustand des Geräts">` mit einem `<li>` je Aussage, darin Kreis (`aria-hidden`) und `<p>`. Vor jedem Text steht ein `sr-only`-Präfix: „Nutzung: “, „Prüfung: “, „Mängel: “. Ein `aria-label` am `<li>` wird nicht verwendet, weil der sichtbare Text dann für Screenreader verdeckt würde.
- Band: `<section aria-label="Nutzung">`. Titel und Grund sind über ein `sr-only` „ – “ verbunden, sodass `textContent` „Nicht verwenden – Prüfung überfällig“ ergibt (wie §6.17).
- Die Zeile „Was tun“ („Gerät nicht benutzen. Verantwortlichen informieren.“) entfällt in allen kompakten Ansichten (E-12). Das Band `NutzungsHinweis` auf `/mangel-melden` bleibt unverändert.
- Datum: Der Satz wird als Ganzes gesetzt (kein Mono-Ausschnitt), mit `tabular-nums` auf dem `<p>`.

**Do / Don't**
- **Do:** Immer alle drei Aussagen zeigen, auch wenn alles in Ordnung ist. Drei ✓ sind die Antwort „alles gut“.
- **Don't:** Keine Statusmarke (Pille) in der Liste, keine Plakette in der Liste, keine Aussage als Link, kein Tooltip.
- **Don't:** Keine Wörter „Frist“, „Monate“, „Stufe“, „Quelle“, „GBU“, „Prüfkatalog“, „bald fällig“ in diesen Ansichten (US-44, US-45). Das gilt auch für `aria-label` und `title`.

### 6.19 Gerätekarte Mitarbeiter – **ersetzt** (I3K)

```
┌────────────────────────────────────────────────┐
│ ✕  Nicht verwenden                      (Band) │  ← nur bei nicht_verwenden (KompaktNutzung karte)
│    Prüfung überfällig                          │
├────────────────────────────────────────────────┤
│ ◔56  Stehleiter 6 Stufen               (h3)    │
│      L-008                             (Mono)  │
│      Von Ihnen übernommen seit 18.11., 07:12   │  ← Halter-Zeile unverändert (§6.6)
│      ✕ Prüfung überfällig seit 15.03.2026      │  ← KompaktAussagen karte, ohneNutzungsband
│      ✓ Keine offenen Mängel                    │
│ [      Zurückgeben      ] 56                   │
│ [     Mangel melden     ] 48                   │
└────────────────────────────────────────────────┘
Verwendbar:                        Unklar:
│ ◔56  Akku-Schrauber             │ ◔56  Kabeltrommel 25 m
│      P-008                      │      P-005 · Lager
│      Ihnen zugeordnet           │      Frei
│      ✓ Verwendbar               │      ? Vor Nutzung Verantwortlichen fragen
│        Vor Benutzung auf …      │      ? Prüfdatum unbekannt
│      ✓ Geprüft bis 12.03.2027   │      ✓ Keine offenen Mängel
│      ✓ Keine offenen Mängel     │      ! Prüfdatum unbekannt. Vor der Nutzung …  (Warnung, MaAktionen)
│                                 │      [ Gerät übernehmen ] 56
```
- Plakette 56 mit `kompaktPlakette()` (E-11), links neben der Kennung wie bisher.
- **Entfällt:** `NutzungsHinweis`, die Zeile „Nächste Prüfung“, die eigene Mängelzeile, die Disclosure „Prüfungen (n)“ und die `PruefartKurzliste`.
- Bei `nicht_verwenden`: `KompaktNutzung` steht oben über die ganze Karte, darunter `KompaktAussagen ohneNutzungsband`. Sonst steht `KompaktAussagen` mit allen drei Aussagen in der Mittelspalte.
- Abstand zwischen Halter-Zeile und Liste 8 px, zwischen Liste und Aktionen 16 px.
- Ab `lg` gilt die Zeilenkarte unverändert (Grid `56px 1fr 16rem`). Das Band läuft über die ganze Zeile, die Liste steht in der Mittelspalte.
- Der Hinweis vor „Gerät übernehmen“ bei `unklar` kommt aus `unklarHinweis()` und erscheint als Warnung (§6.11, ochre-50, „!“). Alle anderen Zeilen der Aktionstabelle §6.19 bleiben.

### 8.12 `/g/[token]` – **Aufbau ersetzt** (I3K)
Datenumfang, Kopfzeilen, Aktionen (`TokenAktionen`, US-43), ungültiger Aufkleber und Seitentitel bleiben wie in §8.12.

```
[Kopfleiste (öffentlich oder mit Sitzung)]
┌──────────────────────────────────────────────┐
│ ✕  Nicht verwenden                  (24/30)  │  KompaktNutzung seite: Band brick /
│    Prüfung überfällig               (16)     │  band-unklar / band-verwendbar
└──────────────────────────────────────────────┘
◔96   Gabelstapler Linde H25              (h1)
      L-001                               (Mono 16)
      Elbtal Fördertechnik GmbH           (klein)
Aktueller Stand (fein)
✕  Prüfung überfällig seit 15.03.2026    (20/28)   KompaktAussagen seite, ohneNutzungsband
⚠  Gefährlicher Mangel gemeldet · 2 Mängel offen
[ Aktionen wie bisher ]                        56 / 48
┌──────────────────────────────────────────────┐
│ ▸ Nachweis der letzten Prüfung     (48 px)   │  PruefnachweisAufklapper, zu
└──────────────────────────────────────────────┘
────────────────────────────────────
Stand: 01.12.2026, 14:32 Uhr (fein, steel)
```
- Reihenfolge im DOM wie im Bild: Band, `<header>` mit h1, Aussagenliste, Aktionen, Aufklapper, Fuß.
- Plakette 96 mit `kompaktPlakette()` und der Unterzeile „Aktueller Stand“ (§5.5). Hersteller und Typ stehen nur noch im Aufklapper.
- Abstände: Band → Kennung 24 px, Kennung → Aussagen 16 px, Aussagen → Aktionen 24 px, Aktionen → Aufklapper 32 px.

### 6.35 Prüfnachweis eingeklappt (`PruefnachweisAufklapper`, I3K, neu)
```
▸ Nachweis der letzten Prüfung            ← summary, 48 px, text 16/500, ▸ dreht 90°
  ─────────────────────────────────
  Wiederkehrende Prüfung        (h3-Stil 17/600)
  Letzte Prüfung 15.09.2025 · Bestanden
  Prüfer: Tobias Berger
  ─────────────────────────────────
  Ortsveränderliche elektrische Betriebsmittel
  Keine Prüfung in Readyloop erfasst
  ─────────────────────────────────
  Hersteller   Linde        (dl, dt klein steel, dd text ink)
  Typ          H25
```
- `<details>` ohne `open`, damit es ohne JavaScript funktioniert. Fläche `karte` (weiß, Rahmen steel-200, Radius 6), `summary` mit Innenabstand 0/16 und Hover steel-50. Fokusring sichtbar.
- Titel: „Nachweis der letzten Prüfung“ bei `wechselnd`, sonst „Prüfnachweis“ (F-47).
- Je Prüfart ein Block, getrennt durch eine Linie steel-200. Datum im Satz in Mono (`tabular-nums`). Ergebnis aus `PRUEF_ERGEBNIS_LABEL` als Text, **ohne** Marke und Farbe.
- Hersteller und Typ als `dl` am Ende. Fehlt beides, entfällt die `dl`. Fehlt ein Wert, steht „–“ (§6.13).
- **Nicht** im Aufklapper: Plakette, Statusmarke, Frist, Quelle, Stufe, Fundstelle, Herkunft, „fällig am“.

### 8.13 / 8.14 Ergänzung (I3K)
- Karten nach dem neuen §6.19. Sammelmeldung, Abschnitte, Sortierung, Leerzustände und Suche bleiben unverändert.
- Graustufen-Test: Jede der elf Zeilen aus §6.34 ist allein über Symbol und Text unterscheidbar.

---

## Teil B – I4a: Excel/CSV-Import

Büro-Seiten für ADM und VER. Der Halle-Modus gilt hier nicht. Buttons sind 40 px hoch, Felder 40 px, Tabellen nach §6.7.

### Leitsatz 11 (neu)
**Nichts landet unbemerkt im Bestand.** Der Import zeigt jede Zeile so, wie sie angelegt würde, nennt jeden Fehler an der Zeile und speichert erst nach einem ausdrücklich benannten Klick („8 Geräte anlegen“).

### 6.27 Schrittleiste (`ImportSchritte`, neu)
```
 ━━━━━━━━━━━━━━━━  ━━━━━━━━━━━━━━━━  ────────────────
 1 Datei  ✓        2 Zuordnen         3 Prüfen und anlegen
 (Link/Button)     (aktuell, fett)    (grau, kein Ziel)
```
- `<ol aria-label="Importschritte">`. Je Schritt oben eine Linie: 3 px steel bei aktuell und erledigt, 1 px steel-200 bei offen. Die Nummer steht als Text („1“), **ohne Kreis**, weil Rund Status bedeutet (§4.2).
- Aktueller Schritt: `aria-current="step"`, Text ink 600. Erledigte Schritte sind Buttons (Stil „Still“) zum Zurückgehen. Der Zustand bleibt dabei erhalten. Hinter dem Text steht ein „✓“ ohne Kreis, dazu `sr-only` „erledigt“. Offene Schritte sind reiner Text in steel.
- Unter 640 px stehen die drei Linien nebeneinander, darunter nur der aktuelle Schritt: „Schritt 2 von 3: Zuordnen“.
- I4b: Bei KI-Dokumenten heißt Schritt 2 „Vorgaben“ (E-13).

### 6.28 Datei wählen (`ImportUploadForm`)
- Ablagefläche wie §6.10 (96 px, gestrichelt steel-400). Text „Excel- oder CSV-Datei auswählen“. Hilfetext: „.xlsx oder .csv, höchstens 5 MB und 500 Zeilen. Die Datei wird nicht gespeichert.“ Drag-and-drop ist erlaubt, aber nicht nötig. Das native `<input type="file" accept=".xlsx,.csv">` bleibt fokussierbar.
- Primär „Datei lesen“. Nach dem Lesen erscheint eine **Dateikarte**:
```
inventar.xlsx  (Mono)                       [Andere Datei wählen] (still)
248 Zeilen · 7 Spalten · Blatt „Inventar“  (klein, steel)
Blatt [Inventar ▾]   Kopfzeile [ 1 ]  [Neu lesen] (Sekundär)
┌Kopf──────────┬─────────────┬────────────┬ …  (Mini-Tabelle: Kopfzeile + erste 3 Zeilen,
│ Inv.-Nr.     │ Bezeichnung │ geprüft am │      eigener overflow-x-auto, Werte Mono klein,
│ L-101        │ Stehleiter  │ 12.03.2026 │      Zelle max. 16 rem mit „…“)
└──────────────┴─────────────┴────────────┴
                                    [Weiter zur Zuordnung] (Primär)
```
- „Blatt“ erscheint nur bei mehr als einem Blatt. „Kopfzeile“ ist ein Zahlenfeld 1–20, 9 rem breit. Die Mini-Tabelle zeigt sofort, ob die Kopfzeile stimmt.
- **Demo:** Unter der Ablagefläche steht ein Hinweis (i) „Demo-Modus: Probieren Sie den Import mit einer eingebauten Beispieldatei.“ mit dem Sekundär-Button „Beispieldatei verwenden“.
- Fehler stehen am Feld `datei` (§6.10). Die Texte liefert der Server wörtlich (Tabelle §6.33).

### 6.29 Spalten zuordnen (`ImportZuordnung`)
Tabelle ab `md`, darunter Blöcke. Eine Zeile je Zielfeld in der Reihenfolge von `IMPORT_ZIELFELDER`, **ohne** die beiden Herstellerfrist-Felder (die stehen in §6.30).

| Zielfeld (`klein` 500) | Spalte in der Datei (Select 40 px, 16 rem) | Beispielwerte (Mono `klein`, steel) | Hinweis (`klein`) |
|---|---|---|---|
| Bezeichnung · *Pflicht* | „B · Bezeichnung“ | Stehleiter · Hubwagen · Bohrhammer | automatisch erkannt |
| Inventarnummer | „A · Inv.-Nr.“ | L-101 · L-102 · L-103 | automatisch erkannt |
| Baujahr | „– nicht übernehmen –“ | | |

- Option-Text: Spaltenbuchstabe · Kopf. Eine Spalte, die schon einem anderen Zielfeld zugeordnet ist, bleibt sichtbar, ist aber `disabled` mit dem Zusatz „(bei Hersteller)“.
- „Pflicht“ steht als Text im Label, nicht als Sternchen (§6.10).
- „automatisch erkannt“ ist reiner Text in steel ohne Symbol. Ändert die Person die Auswahl, verschwindet der Text.
- Beispielwerte: die ersten drei nicht leeren Werte, getrennt durch „ · “, je Wert höchstens 24 Zeichen mit „…“.
- Unter der Tabelle ein Hinweis (i): „Nicht übernommen: Prüfintervall, Name.“ (aus den nicht zugeordneten Köpfen). Gibt es keine, entfällt er.
- Unter 768 px wird jede Zeile zu einem Block: Label, Select in voller Breite, darunter Beispielwerte.
- „Weiter zur Vorschau“ ohne Bezeichnung: kein Übergang. Am Select „Bezeichnung“ erscheint der Feldfehler „Bitte eine Spalte für die Bezeichnung wählen.“, und der Fokus springt dorthin. Der Button wird **nicht** deaktiviert.

### 6.30 Herstellerfrist und Vorgaben (`ImportVorgaben`)
**Herstellerfrist** (`fieldset`, legend „Herstellerfrist aus der Datei (optional)“), **immer zuerst mit dem Hinweis**:
```
i  Fristen werden nicht aus der Datei übernommen. Readyloop schlägt sie nach dem
   Anlegen vor; Sifa oder Verantwortliche geben sie frei.
[ ] Diese Spalte enthält Angaben des Herstellers (z. B. aus der Betriebsanleitung).
    ↳ erst nach dem Haken sichtbar (:has(:checked)):
    Herstellerfrist (Monate)        [– nicht übernehmen – ▾]
    Quelle der Herstellerfrist      [– keine Spalte – ▾]
    Quelle (Text, ≥ 3 Zeichen)      [Betriebsanleitung____]   ← nur ohne Quell-Spalte, dann Pflicht
```
- Ohne Haken ist kein Herstellerfrist-Feld wählbar. Eine Spalte „Prüfintervall“ wird nie vorbelegt (F-51).

**Vorgaben** (`fieldset`, legend „Vorgaben für leere Zellen“). Hilfe: „Gilt für Zeilen ohne eigenen Wert. Werte aus der Datei haben Vorrang.“ Ab `md` zweispaltig:
- Bereich (Select, nur `kontext.bereiche`, erste Option „– keine Vorgabe –“). Kategorie (Select). Gerätegruppe (Select, `kontext.gruppen` + „Sonstiges (ohne Katalogeintrag)“). Bezeichnung der Prüfart (Text, vorbelegt „Wiederkehrende Prüfung“, Hilfe „Nur für Geräte ohne Katalog-Gerätegruppe.“).
- Hat ein Bereich nur eine Option (VER mit einem Bereich), ist er vorausgewählt.

Aktionen unten: Primär „Weiter zur Vorschau“, still „Zurück“.

### 6.31 Vorschau und Bestätigung (`ImportVorschauTabelle`, `ImportBestaetigung`)

**Kopf der Vorschau**
```
┌──────────────┬─────────────────┬────────────────┬────────────┐
│ 8  ✓ Bereit  │ 1  ! Mit Warnung│ 3  ✕ Mit Fehler│ 12 Alle    │   ← Filter, eine Fläche (§6.8-Optik)
└──────────────┴─────────────────┴────────────────┴────────────┘
i  Datum gilt bei mehreren Prüfarten nur für die erste.     (vorschau.hinweise, je ein Satz)
i  Nicht übernommen: Prüfintervall, Verantwortlicher.
[Alle bereiten auswählen] [Auswahl aufheben]  (Sekundär)   8 ausgewählt
```
- Die Zählerfelder sind `<button aria-pressed>` (Client-Filter). Felder mit 0 erscheinen in steel ohne Statuslinie. Bei aktivem Filter bleiben ausgeblendete, gewählte Zeilen gewählt. Der Zähler sagt dann „8 ausgewählt, davon 2 ausgeblendet“.

**Zeilenstatus-Marke** (Form der Statusmarke §6.4, nicht klickbar): bereit = moss-50/moss/✓ „Bereit“ · warnung = ochre-50/ochre-600/! „Warnung“ · fehler = brick-50/brick/✕ „Fehler“.

**Kennzeichen** (neu, eckig, **kein Status**): Radius 4, steel-50, Rahmen steel-400, `klein` 500 ink, Höhe 22 px, kein Symbol. Werte: „Entwurf“ (Katalogeintrag nicht freigegeben), „KI-Vorschlag“ (I4b). Eckig, damit es nicht mit runden Status-Marken verwechselt wird.

**Tabelle ab `lg`** (§6.7, ohne Plakettenspalte, weil importierte Geräte noch keinen Termin haben):

| ☐ (48) | Zeile | Status | Gerät | Bereich | Kategorie | Gerätegruppe | Prüfarten |
|---|---|---|---|---|---|---|---|
| Checkbox 20 px in 48-px-Zelle, Fehlerzeilen ohne Checkbox (Text „–“, `sr-only` „nicht wählbar“) | Mono, rechtsbündig | Marke | Bezeichnung 600, darunter Inventarnummer Mono, darunter `klein` steel „SN …“ und „Hersteller · Typ · Baujahr“ | Text | Text | Label, ggf. Kennzeichen „Entwurf“ | je Prüfart: Bezeichnung (+ „Entwurf“), darunter `klein`: „Letzte Prüfung 12.03.2026 · Import aus Datei“ bzw. „Prüfdatum unbekannt“; optional „Herstellerangabe 12 Monate · Quelle: Betriebsanleitung (Import inventar.xlsx) – wird nach dem Anlegen zur Freigabe vorgeschlagen“ |

- **Zweite Zeile je Gerät** (eigenes `<tbody>` wie E-10), über alle Spalten, nur wenn es Meldungen, Dubletten oder Änderungen gibt:
  - Meldungen als Liste: Symbol im Kreis (✕ brick-50 / ! ochre-50 / i steel-50), davor fett das Feld (`IMPORT_ZIELFELD_LABEL`), dann der Satz: „**Bereich:** Bereich ‚Halle 9‘ gibt es nicht.“
  - Dublette im Bestand mit `geraetId`: „Inventarnummer gibt es schon“ + Link „Vorhandenes Gerät öffnen (neuer Tab)“ mit `target="_blank" rel="noopener"` (E-15). Ohne `geraetId`: „Inventarnummer ist in einem anderen Bereich vorhanden.“ ohne Link. Dublette in der Datei: „Gleiche Inventarnummer wie Zeile 7“, wobei „Zeile 7“ ein Anker zur Zeile ist.
  - Disclosure „Bereich, Kategorie oder Gruppe ändern“ (E-14): drei Selects nebeneinander und Sekundär „Ändern und neu prüfen“. Sie ist offen, wenn eine Meldung `feld` ∈ {bereich, kategorie, geraetegruppe} hat, sonst zu. Geänderte Werte bekommen in der Zelle den Zusatz „(geändert)“ in `klein` steel.
- Fehlerzeilen: Zeilenfläche weiß (keine brick-Fläche), linke Linie 3 px brick an der ersten Zelle. Warnzeilen: Linie ochre-600. So bleibt die Tabelle ruhig und man findet die Probleme trotzdem.
- **Unter `lg`: Karten** (`<ul>`, Abstand 12, Fläche `karte`): Kopfzeile mit Checkbox (48-px-Ziel), „Zeile 12“, Marke; darunter Bezeichnung, Inventarnummer, eine `dl` mit Bereich, Kategorie, Gerätegruppe und Prüfarten, dann Meldungen und die Disclosure. Kein horizontales Scrollen.

**Bestätigungsleiste** (`ImportBestaetigung`), auf allen Breiten `sticky bottom-0`, weiß, Linie steel-200 oben, `--shadow-pop`:
```
8 von 12 Zeilen ausgewählt.                                   [8 Geräte anlegen] (Primär)
Fristen werden danach wie bei „Gerät anlegen“ vorgeschlagen und müssen freigegeben werden.
```
- Text des Buttons: „1 Gerät anlegen“ / „{n} Geräte anlegen“. Bei 0 bleibt der Button aktiv. Ein Klick zeigt den Feldfehler „Bitte mindestens eine Zeile auswählen.“ über dem Button.
- Während des Speicherns: `aria-busy`, drehende Glyph-Plakette, Text bleibt.
- Scheitert die Übernahme, steht oben über dem Zählerkopf eine Fehlermeldung (§6.11, `role="alert"`, Fokus): „Nichts wurde angelegt.“ + der Satz des Servers + „Die Vorschau ist neu geprüft.“ Die Auswahl bleibt erhalten, soweit die Zeilen noch wählbar sind.
- Keine Rückfrage per Dialog. Der benannte Button und die Vorschau sind die Bestätigung.

### 6.32 Kennzeichen „Import“ außerhalb des Assistenten
- Geräteakte: Die Herkunft steht wie bisher als Text in der `dl` („Letzte Prüfung 12.03.2026 · Import aus Datei“). Eine Marke gibt es nicht.
- Verlauf (§6.14): „Gerät angelegt (Import vom 01.12.2026)“, Punkt steel-400. „Import vom …“ ist ein Link, wenn die Person das Protokoll sehen darf.

### 6.33 Texte Import (Soll für BE, FE übernimmt die Server-Texte wörtlich)

| Situation | Art / Ort | Text |
|---|---|---|
| Keine Datei | Feldfehler `datei` | „Bitte eine Datei auswählen.“ |
| `.xls`, `.ods`, `.numbers`, Unbekanntes | Feldfehler | „Bitte als .xlsx oder .csv speichern.“ |
| > 5 MB | Feldfehler | „Die Datei ist größer als 5 MB. Bitte aufteilen.“ |
| > 500 Zeilen | Feldfehler | „Die Datei hat {n} Zeilen. Höchstens 500 je Import – bitte aufteilen.“ |
| > 50 Spalten | Feldfehler | „Die Datei hat {n} Spalten. Höchstens 50 – bitte nicht benötigte Spalten löschen.“ |
| xlsx entpackt > 50 MB | Feldfehler | „Die Datei ist zu groß zum Lesen. Bitte in Excel neu speichern oder aufteilen.“ |
| Keine Datenzeilen | Feldfehler | „Unter der Kopfzeile stehen keine Daten. Bitte Kopfzeile prüfen.“ |
| Signatur falsch | Fehler oben | „Die Importdaten wurden verändert. Bitte Datei neu hochladen.“ |
| Nicht eingerichtet | Leerzustand (§8.24) | „Import ist nicht eingerichtet.“ |
| Filter ohne Treffer | Leerzustand klein in der Tabelle | „Keine Zeilen mit Status „{Status}“.“ + still „Alle Zeilen anzeigen“ |

### 8.24 `/import` (Assistent)
```
Geräte / Importieren (Pfad)
Geräte importieren (h1)                          Frühere Importe (Link, still)
Legen Sie viele Geräte auf einmal an. Nichts wird ohne Ihre Bestätigung gespeichert.
[Schrittleiste §6.27]
[Schritt-Inhalt §6.28 | §6.29 + §6.30 | §6.31]
```
- Breite max. 72 rem. Formularteile (Upload, Vorgaben) max. 48 rem, die Vorschau nutzt die volle Breite.
- Beim Wechsel des Schritts geht der Fokus auf die Überschrift des Schritts (h2: „Datei“, „Spalten zuordnen“, „Prüfen und anlegen“), und die Seite scrollt nach oben.
- **Nicht eingerichtet:** Statt des Assistenten ein Leerzustand mit Leer-Plakette 64 und Mitte „!“: „Import ist nicht eingerichtet.“ · „Die Administration muss den Import zuerst einrichten. Einzelne Geräte können Sie weiter anlegen.“ · Sekundär „Gerät anlegen“.
- Geräteliste `/geraete`: Sekundär-Button „Importieren“ links neben dem Primär „Gerät anlegen“, nur mit Recht.

### 8.25 `/import/verlauf` und `/import/[id]`
- Verlauf: Tabelle §6.7 ohne Plakette. Spalten: Datum (Mono), Datei (Mono, Link zum Protokoll), Quelle (Text §8.27), Zeilen, Angelegt (rechtsbündig, `tabular-nums`), Von. Leerzustand mit Leer-Plakette 64: „Noch keine Importe.“ · „Importieren Sie Ihre Excel-Liste, statt jedes Gerät einzeln anzulegen.“ · Primär „Geräte importieren“ (nur mit Recht).
- Protokoll: Pfad „Geräte / Importe / {Dateiname}“. h1 „Import vom {TT.MM.JJJJ}“, darunter eine `dl` mit Datei, Typ und Größe, SHA-256 (Mono, `fein`, umbrechbar), von, Zeitpunkt, Zeilen gesamt und angelegt. Danach ein Hinweis-Kasten (i) „Als Nächstes: Fristen freigeben.“ mit den Links „Geräte ohne Frist anzeigen“ (`/geraete?status=gbu`) und „Etiketten drucken“ (`/etiketten`). Darunter die Geräteliste als Tabelle (Bezeichnung als Link, Inventarnummer Mono, Bereich).
- Nach dem Speichern landet man hier. Eine Erfolgsmeldung gibt es nicht, der Kopf mit „{n} angelegt“ genügt.

---

## Teil C – I4b: KI-Import (optional)

### Leitsatz 12 (neu)
**KI schlägt vor, der Mensch entscheidet, sichtbar.** Jeder KI-Wert trägt das Kennzeichen „KI-Vorschlag“, jede Sicherheit steht als Zahl in Text, jede KI-Zeile ist abgewählt. KI bekommt keine eigene Farbe, kein Funkel-Symbol und keinen Verlauf. Sie ist ein Werkzeug, keine Attraktion.

### 6.36 Kennzeichen und Konfidenz
- „KI-Vorschlag“ = Kennzeichen §6.31 (eckig, steel-50). Gleiche Optik in Zuordnung, Vorschau und Protokoll.
- Konfidenz immer als Text in Prozent, ganzzahlig, abgerundet: „KI-Vorschlag (92 %)“. Unter 80 % folgt ein Warnsymbol „!“ (ochre-50) mit dem Text „unsicher – bitte prüfen“. **Keine** Balken, Ampeln oder Sterne.
- Datum mit Zitat (nur `ki_dokument`): unter „Letzte Prüfung 12.03.2026 · KI-Vorschlag aus Dokument“ steht eine Zeile `klein` steel: „Fundstelle im Dokument: „geprüft am 12.03.2026““ (`<q>`, Plex Sans). Ohne Zitat steht „Prüfdatum unbekannt“.
- Gerätegruppe ≥ 0,8: Label + „KI-Vorschlag (92 %)“. Unter 0,8: Zelle „Sonstiges (ohne Katalogeintrag)“, darunter Hinweis (i) „KI vermutet: Leiter (55 %). Bitte selbst wählen.“ Die Disclosure „ändern“ ist dann offen.
- Entfernte Felder: Warnung aus den Meldungen („Angabe entfernt (Personenbezug)“) wörtlich.

### 6.37 Zweite Quelle in Schritt 1 (`KiDokumentForm`)
Nur bei `kontext.ki?.verfuegbar`. Sonst gibt es im HTML nichts davon (F-58).
```
Was möchten Sie importieren? (legend)
( ) Excel- oder CSV-Datei                         ← Radio-Kachel 56 px, vorausgewählt
( ) PDF-Liste mit KI lesen        [KI-Vorschlag]
( ) Foto eines Typenschilds mit KI lesen  [KI-Vorschlag]
Heute noch 17 KI-Vorschläge verfügbar. (klein, steel)
```
- Radio-Kacheln wie §8.8 (56 px, Rahmen steel-400, gewählt 2 px steel und steel-50). Darunter erscheint das Formular der gewählten Quelle. Der Excel-Weg bleibt immer wählbar, auch nach einem KI-Fehler.
- **PDF:** Hinweis (i) „Nur PDFs mit Text, keine Scans. Höchstens 10 MB und 20 Seiten. Namen werden vor dem Senden entfernt.“ Ablagefläche „PDF auswählen“ (`accept="application/pdf"`). Primär „PDF mit KI lesen“.
- **Foto:** zuerst die Warnung (!) „Fotografieren Sie nur das Typenschild, nicht das ganze Gerät oder Papiere daneben.“ Dann die Ablagefläche „Foto auswählen oder aufnehmen“ (`accept="image/jpeg,image/png,image/webp"`). Nach der Wahl eine **Vorschau des verkleinerten Fotos** (max. 16 rem breit, Rahmen steel-200, `alt="Gewähltes Foto"`), damit die Person prüfen kann, was gesendet wird. Danach die Pflicht-Checkbox mit `KI_FOTO_BESTAETIGUNG` und Primär „Foto mit KI lesen“.
- Die Verkleinerung läuft im Browser mit dem Status „Foto wird verkleinert …“ (`klein`, `aria-live`). Bei mehr als 20 MB erscheint vorher der Feldfehler „Das Foto ist größer als 20 MB. Bitte ein kleineres Foto wählen.“
- **Warten** (bis 60 s): Der Button bekommt `aria-busy` und eine drehende Glyph-Plakette. Darunter steht ein Statusblock (`role="status"`) „KI liest das Dokument … Das kann bis zu einer Minute dauern.“ Kein Fortschrittsbalken, weil die Dauer unbekannt ist. Alle Felder sind währenddessen `disabled`.
- Ergebnis: Weiter zu Schritt 2 „Vorgaben“ (E-13), dann zu Schritt 3.

### 6.38 KI-Spaltenvorschlag (`KiSpaltenVorschlag`)
Über der Zuordnungstabelle (§6.29), nur bei aktiver KI und `tabelle.quelle === 'datei'`:
```
i  Spalten unklar? Readyloop kann die Zuordnung mit KI vorschlagen.
   Übertragen werden nur Spaltenköpfe und bis zu 5 Zeilen, ohne Namen.
   [Spalten mit KI zuordnen] (Sekundär)
```
- Warten wie §6.37 mit dem Text „KI ordnet die Spalten zu …“.
- Danach ein Hinweis (i) „KI-Vorschlag übernommen. {n} Spalten und {m} Angaben vor dem KI-Aufruf entfernt. Bitte jede Zuordnung prüfen.“ Der Button verschwindet, und die Spalte „Hinweis“ der Zuordnungstabelle zeigt je Zielfeld „KI-Vorschlag ({k} %)“ (§6.36). Ändert die Person ein Feld, fällt das Kennzeichen weg.

### 6.39 Texte KI (Soll, Server-Texte gelten wörtlich)

| Situation | Art | Text |
|---|---|---|
| Anbieterfehler, Zeit, ungültige Antwort | Warnung | „Der KI-Vorschlag ist gerade nicht verfügbar. Sie können die Datei ohne KI importieren.“ |
| Tageslimit | Warnung | „Das Tageslimit für KI-Vorschläge ist erreicht. Morgen wieder verfügbar; ohne KI importieren geht weiter.“ |
| PDF ohne Text | Warnung | „Dieses PDF enthält keinen lesbaren Text (Scan). Bitte als Excel importieren oder das Typenschild fotografieren.“ |
| PDF > 10 MB / > 20 Seiten | Feldfehler | „Das PDF ist größer als 10 MB.“ bzw. „Das PDF hat mehr als 20 Seiten.“ + „Bitte aufteilen.“ |
| Text zu lang | Feldfehler | „Der Text des PDFs ist zu lang. Bitte aufteilen.“ |
| Foto ohne Haken | Feldfehler an der Checkbox | „Bitte bestätigen Sie, dass nur das Typenschild zu sehen ist.“ |
| Falscher Dateityp | Feldfehler | „Bitte ein PDF oder ein Foto (JPEG, PNG, WebP) wählen.“ |
| Vorschau mit KI-Zeilen | Hinweis über der Tabelle | „Alle KI-Vorschläge sind abgewählt. Prüfen Sie jede Zeile, bevor Sie sie auswählen.“ |

Warnung statt Fehler, weil es einen Weg ohne KI gibt (§6.11: Fehler heißt „so geht es nicht weiter“).

### 8.26 Quelle im Protokoll
„Datei“ (`datei`) · „Datei, Spalten per KI zugeordnet“ (`ki_tabelle`) · „KI-Vorschlag aus Dokument“ (`ki_dokument`). Bei KI-Quellen steht dazu eine `dl`-Zeile „Modell“ mit dem Wert in Mono. Das Kennzeichen „KI-Vorschlag“ steht neben der Quelle.

### 8.27 `/admin/ki`
```
Verwaltung (h1)
Mitglieder · Bereiche · KI-Import (Tabs, VerwaltungNav)
KI-Import (h2)
  KI-Import      Ausgeschaltet                       (dl)
                 bzw. Eingeschaltet seit 01.12.2026 von Katrin Vogel
  Anbieter       Anthropic
  Modell         claude-sonnet-5-5                   (Mono)
  Heute genutzt  3 von 20 KI-Vorschlägen             (tabular-nums)
i  Demo-Modus: Die KI ist simuliert. Es werden keine Daten gesendet.   ← nur modus fake
┌ Was der KI-Import tut (h3) ─────────────── Fassung 1 (fein) ┐
│ Zustimmungstext, Absätze und Liste, max-w-prose, text 16    │   ← weiß, Rahmen steel-200, kein Scrollkasten
└─────────────────────────────────────────────────────────────┘
[ ] Ich habe das gelesen und schalte den KI-Import für {Betrieb} ein.
[KI-Import einschalten] (Primär)
```
- Eingeschaltet: Der Text steht in einer Disclosure „Zustimmungstext (Fassung 1)“, die zu ist. Darunter Sekundär „KI-Import ausschalten“, ohne Checkbox und ohne Dialog (umkehrbar, wie E-9).
- Limit erreicht: Warnung über dem Text (§6.39). Ohne Sitzung oder ohne `kiModus()` ist die Seite 404, und der Tab fehlt.
- Breite max. 48 rem. Eine Plakette gibt es nicht (kein Termin, §5.4).
- Die Meldung nach der Aktion („KI-Import eingeschaltet“ / „… ausgeschaltet“) erscheint als Erfolg über der `dl`.

**`KI_ZUSTIMMUNG_TEXT`, Fassung 1** (Formulierung Design, rechtlich mit G-7 abstimmen). Absätze mit Leerzeile getrennt, Zeilen mit „- “ als Liste setzen:
```
Mit dem KI-Import schlägt Readyloop Gerätedaten aus Ihren Dateien vor. Dafür sendet Readyloop Inhalte an den KI-Anbieter Anthropic (Modell {modell}).

Übertragen werden:
- bei Excel- oder CSV-Dateien nur die Spaltenköpfe und höchstens 5 Beispielzeilen,
- bei PDF-Dateien nur der Text, nicht die Datei,
- bei Fotos das Foto des Typenschilds.

Vorher entfernt Readyloop Spalten mit Personenbezug, die Namen der Personen in {betrieb}, E-Mail-Adressen und Telefonnummern. Auf Fotos lassen sich Namen nicht sicher entfernen. Fotografieren Sie deshalb nur das Typenschild.

Die Verarbeitung beim Anbieter kann außerhalb der EU stattfinden. Readyloop speichert die hochgeladene Datei nicht, nur Dateiname, Größe, Prüfsumme und die Gerätedaten, die Sie bestätigen.

Für {betrieb} sind höchstens 20 KI-Vorschläge je Tag möglich.

Die KI macht nur Vorschläge. Sie legt keine Fristen fest. Jede Zeile prüfen und bestätigen Sie selbst.

Sie können den KI-Import jederzeit ausschalten.
```
Ohne `bild` in `KI_QUELLEN` (Q-78) entfallen der dritte Listenpunkt und die Sätze zu Fotos. Das erzeugt eine neue Fassung (Version + 1).

---

## 7. Layout-Raster – Ergänzung

| Seitentyp | Breite | Raster |
|---|---|---|
| `/import` | max. 72 rem; Formularteile max. 48 rem | einspaltig; Vorschau Tabelle ab `lg`, sonst Karten |
| `/import/verlauf`, `/import/[id]` | max. 72 rem | einspaltig |
| `/admin/ki` | max. 48 rem | einspaltig |
| QR-Seite, Meine Geräte, Suche (I3K) | unverändert | unverändert |

## 10. Entscheidungen – Ergänzung

### E-11 Plakette in Mitarbeiter-Ansichten zeigt die Prüfaussage (01.12.2026, I3K)
`gesamtStatus` färbt die Plakette bei `bald_faellig` ochre und bei einem gefährlichen Mangel „!“. Daneben stünde „Geprüft bis …“ mit ✓, und genau diese Warnung soll laut F-44 nicht mehr erscheinen. Außerdem würde `gbu` „GBU“ in die Mitte und ins `aria-label` schreiben (verboten nach US-44). **Entscheidung:** `kompaktPlakette()` bildet die Prüfaussage ab: `geprueft_bis` → `ok` mit `datum` · `ueberfaellig` → `ueberfaellig` mit `seit` · `vor_nutzung_pruefen` → `vor_nutzung_pruefen` mit `naechsteFaelligkeit` · `unbekannt` und `nicht_festgelegt` → `unbekannt`, ohne Datum („?“). Die Plakette zeigt damit den Termin der Aussage 3 (F-44). `Pruefplakette.tsx` bleibt unverändert.

### E-12 Kompaktes Band ohne „Was tun“-Zeile, „unklar“ in der Karte als Zeile (01.12.2026, I3K)
Das Band trägt nur Titel und Kurzgrund aus dem Vertrag. „Nicht verwenden“ ist selbst die Anweisung. In der Karte bekommt nur „Nicht verwenden“ eine Fläche. „Unklar“ steht als Zeile mit „?“, und der Hinweis vor dem Übernehmen-Button (F-48) trägt die Handlung. So bleibt die volle Fläche dem einen Zustand vorbehalten (E-4). Auf der QR-Seite bleibt die Antwort oben bei allen drei Werten eine große Fläche, weil sie dort die ganze Seite trägt.

### E-13 KI-Dokument: Schritt 2 wird „Vorgaben“ statt übersprungen (01.12.2026, I4b)
FE-30 sieht vor, vom KI-Ergebnis direkt zu Schritt 3 zu gehen. KI-Tabellen haben aber keine Spalten für Bereich, Kategorie und Prüfart (BE-37). Ohne Vorgaben wäre jede Zeile ein Fehler. **Entscheidung:** Schritt 2 zeigt bei `quelle === 'ki_dokument'` nur §6.30 Vorgaben (ohne Herstellerfrist, Q-82) und den Satz „Die Spalten sind durch den KI-Vorschlag festgelegt.“ Die Schrittleiste heißt dann „2 Vorgaben“. Keine Vertragsänderung: Es wird nur `importPruefen` mit Vorgaben aufgerufen.

### E-14 Überschreiben je Zeile in einer Disclosure statt in Selects in jeder Zelle (01.12.2026, I4a)
Bei bis zu 500 Zeilen mit je drei Selects wird die Tabelle unlesbar, und jede Änderung braucht ohnehin eine Neuprüfung auf dem Server. Deshalb gibt es eine Disclosure in der Meldungszeile mit einem Button „Ändern und neu prüfen“. Sie ist offen, wenn die Zeile einen passenden Fehler hat.

### E-15 Links aus der Vorschau öffnen einen neuen Tab (01.12.2026, I4a)
Der Assistent hält Zuordnung, Vorgaben und Auswahl nur im Browser. Ein Link auf ein vorhandenes Gerät im selben Tab würde das alles verwerfen. Deshalb öffnen die Links einen neuen Tab, mit dem sichtbaren Text „(neuer Tab)“. Das ist die einzige Stelle mit `target="_blank"`.

## 13a. Recherche Import (Kurzfassung, 01.12.2026)

| Muster | Quelle | Übernommen | Nicht übernommen |
|---|---|---|---|
| Ablauf Upload → Zuordnung → Prüfung, Zuordnung mit Beispielwerten, automatische Erkennung mit Korrekturmöglichkeit | https://www.saasui.design/blog/saas-data-import-mapping-ux-patterns | drei Schritte, Beispielwerte je Spalte, Text „automatisch erkannt“ | unscharfe Erkennung in I4a (erst KI in I4b), Speichern von Zuordnungsvorlagen |
| Fehler je Zeile mit Grund statt Abbruch der ganzen Datei, gültige Zeilen trotzdem übernehmbar, Zählung oben | https://blog.csvbox.io/row-level-errors-csv/ | Status je Zeile, Zähler als Filter, Meldung mit Feld und Grund | Zellen in der Vorschau bearbeiten (nicht in I4a), Fehlerexport als CSV |
| Importer soll Grenzen und Format vorher nennen, Kopfzeile wählbar, Vorschau vor dem Schreiben | https://mfyz.com/designing-scalable-csv-importers-what-a-good-importer-should-do/ | Grenzen im Hilfetext, Kopfzeile 1–20 mit Mini-Vorschau, Speichern nur nach Bestätigung | Hintergrund-Import mit Benachrichtigung (500 Zeilen gehen synchron) |
