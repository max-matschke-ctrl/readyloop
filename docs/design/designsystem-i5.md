# Readyloop – Designsystem, Ergänzung I5: PWA/Offline, Foto zum Mangel, NFC (Stand 02.12.2026)

Teil von `designsystem.md` mit gleicher Nummerierung und gleichen Regeln (Tokens §2–§4, Plakette §5). Bei Widerspruch gilt für die hier genannten Abschnitte **diese Datei**, danach `designsystem-i4.md`, dann `designsystem-i3k-i4.md`, dann `designsystem.md`.
Grundlage sind `docs/requirements.md` §3j (F-86–F-97), US-69–US-78 und Backlog §19/§20. Q-107 bis Q-124 gelten mit ihrem Default. Die Umsetzung steht in `umsetzung-i5.md`.
Es gibt **keine neuen Grundwerte**: keine neue Farbe, keine neue Schrift und keine neue Plakettenvariante. Neu sind zwei Einsatzorte vorhandener Varianten: die Glyph-Plakette als App-Icon (§5.6) und die Druckvariante „nur Termin“ am Bildschirm, wenn keine Verbindung besteht (§5.7). „Vorschlag an Max“ nur zur Kenntnis, siehe §9.

Kurzzeichen: DS = `designsystem.md`, DS+ = `designsystem-i3k-i4.md`, DS4 = `designsystem-i4.md`.

---

## Leitsätze (ergänzen §1)

15. **Ohne Netz lieber „unklar“ als falsch.** Offline zeigt Readyloop nur, was sicher noch stimmt. Die Zeit allein macht ein Gerät überfällig, aber nie wieder verwendbar. Jede Offline-Aussage nennt ihren Stand, und die Plakette trägt offline nur den Termin wie auf dem Aufkleber.
16. **Was das Handy speichert, sagt die App.** Offline-Speicher, Fotos und NFC passieren nie heimlich. Der Hinweis steht dort, wo es passiert, in einem kurzen Satz und ohne Banner oder Pop-up.

---

## Teil A – D-I5a: PWA und Offline

### 5.6 App-Icon (Glyph-Plakette auf steel)

Das App-Icon ist die **Glyph-Plakette** aus `src/app/icon.svg`, unverändert: weiße Scheibe, Ring mit 12 Segmenten in steel, Segment 1 voll, die Segmente 2–12 mit 38 % Deckkraft. Sie steht mittig auf einer **steel-Fläche**. Das Icon zeigt keinen Text, kein Jahr, keine Statusfarbe und keinen Schatten.

| Variante | Route | Canvas | Hintergrund | Ecken | Plakette Ø | Lage |
|---|---|---|---|---|---|---|
| `any` 192 | `/pwa-icon/192` | 192 × 192 | steel `#44546a` | Radius 36 px (18,75 %), Ecken transparent | 144 px (75 %) | mittig (24 px Rand) |
| `any` 512 | `/pwa-icon/512` | 512 × 512 | steel | Radius 96 px, Ecken transparent | 384 px (75 %) | mittig (64 px Rand) |
| `maskable` 512 | `/pwa-icon/512-maskable` | 512 × 512 | steel **vollflächig bis an den Rand** | 0 | **300 px** (≈ 58,6 %) | mittig (106 px Rand) |
| Apple 180 | `/apple-icon` (`apple-icon.tsx`) | 180 × 180 | steel vollflächig, **ohne Alphakanal** | 0 (iOS rundet selbst) | 124 px (≈ 69 %) | mittig (28 px Rand) |
| Favicon | `src/app/icon.svg` | unverändert | – | – | – | – |

**Sicherheitszone maskable:** Android schneidet das Icon in Kreis, Squircle oder Tropfen. Sicher sichtbar ist nur ein Kreis mit **40 % der Kantenlänge als Radius** um die Mitte, bei 512 px also Ø 409,6 px (80 %). Die Plakette mit Ø 300 px liegt darin, mit gut 54 px Luft je Seite. Alles außerhalb dieses Kreises ist reine steel-Fläche, deshalb sieht das Icon unter jeder Maske gleich aus. Nicht größer als Ø 400 px setzen, und nie Ecken mit Radius in der maskable-Variante verwenden (sonst erscheinen helle Ecken unter der Maske).

**Bauanleitung ohne Grafikprogramm** (`next/og` `ImageResponse`, keine Binärdatei, keine Abhängigkeit):
1. Den SVG-Text von `src/app/icon.svg` als String-Konstante `GLYPH_SVG` in die Icon-Route übernehmen, zeichengleich (viewBox `0 0 64 64`, Scheibe `r=32` weiß, Ring außen r 31, innen r 22).
2. Äußeres `<div>`: `width`/`height` = Canvas, `display: 'flex'`, `alignItems`/`justifyContent: 'center'`, `background: '#44546a'`, `borderRadius` laut Tabelle.
3. Darin `<img src={'data:image/svg+xml;base64,' + Buffer.from(GLYPH_SVG).toString('base64')} width={Ø} height={Ø} />` (alternativ dasselbe SVG inline als JSX, beides rendert Satori).
4. `ImageResponse(…, { width, height })`. Die Antwort ist PNG, mit `Cache-Control: public, max-age=86400` (Backlog FE-40).
5. Apple 180: kein `borderRadius`. iOS füllt transparente Pixel schwarz, deshalb muss die Fläche vollständig deckend sein.

**Kontrast:** weiße Scheibe auf steel 7,7:1, steel-Segmente auf Weiß 7,7:1. Auch die 38-%-Segmente heben sich mit ≈ 1,9:1 von Weiß ab. Das reicht, weil sie Schmuck sind; die Aussage trägt das volle Segment.

**Manifest-Farben (F-89):**
| Feld | Wert | Grund |
|---|---|---|
| `theme_color` | `#44546a` (steel) | wie `viewport.themeColor` in `layout.tsx` und die Kopfleiste. Die Statusleiste der App geht damit nahtlos in die Kopfleiste über |
| `background_color` | `#f5f3ee` (paper) | Startbildschirm (Splash) und erster Frame haben dieselbe Farbe wie der Seitenhintergrund, es blitzt nichts auf |
| `name` / `short_name` | „Readyloop“ / „Readyloop“ | 9 Zeichen, unter jedem Icon ungekürzt |
| `description` | „Prüffristen für Arbeitsmittel. Nachweise griffbereit.“ | Claim vom Login (§8.1) |
| `lang` / `dir` | `de` / `ltr` | |
| `orientation` | nicht setzen | Büro-Tablets quer, Handys hoch |

`appleWebApp.statusBarStyle` bleibt `'default'` (dunkler Text auf hellem Grund). `black-translucent` würde die Kopfleiste unter die Statusleiste schieben. Kein dunkles Theme, also kein zweites `themeColor` mit `media`.

**Hex-Ausnahme (ergänzt §2.4):** `manifest.ts`, `apple-icon.tsx` und `pwa-icon/[variante]/route.tsx` dürfen die Hex-Werte `#44546a`, `#ffffff` und `#f5f3ee` enthalten, weil Manifest und `ImageResponse` keine CSS-Variablen lesen können. Sonst gilt §2.4.

**Don't:** keine Statusfarbe im Icon (das Icon ist Marke, nicht Status, §2.4). Kein Jahr in der Mitte, denn es wäre nach dem Jahreswechsel falsch und bei 48 px ohnehin unlesbar. Keine Wortmarke im Icon, kein Verlauf, kein Schatten, kein weißer Rand um die steel-Fläche.

### 5.7 Plakette ohne Verbindung (nur Termin)

Offline zeigt die Plakette **nur den Termin**, wie auf dem Aufkleber (§5.5). Dafür wird die vorhandene Variante `Pruefplakette druck` in einem Container mit fester Größe verwendet (56 px in der Karte, 96 px auf der QR-Seite), mit `status` und `faelligAm` aus dem Schnappschuss.
- Grund: Die Statusfarbe käme aus einem alten Stand. Eine grüne Plakette neben „Aktueller Stand unbekannt“ widerspricht sich. Den Status tragen offline allein die Aussagen (§6.46) mit Symbol und Text.
- Das `aria-label` enthält kein Statuswort (FE-15a). Unter der 96-px-Plakette steht „Termin laut Stand“ (`fein`, steel) statt „Aktueller Stand“.
- Ohne Fälligkeit (`naechsteFaelligkeit = null`) zeigt die Druckvariante wie gewohnt „?“ bzw. „GBU“.

### 6.45 Offline-Band (`OfflineAnsicht`)

Steht auf `/offline` **immer zuerst** im `<main>`, über allem anderen (F-92). Es ist ein Zustand der Verbindung und kein Gerätestatus, deshalb ist es **neutral in steel** gehalten und nicht in einer Statusfarbe (E-23).

```
┌────────────────────────────────────────────────────────────┐  steel-50, Rahmen 2 px steel, Radius 6
│ [WifiOff 24]  Offline – Stand von 02.12.2026, 08:00 Uhr     │  20/28 Space Grotesk 600, ink
│               Übernehmen, Zurückgeben und Mangel melden     │  text 16/24, ink
│               brauchen eine Verbindung.                     │
│               [↻ Erneut laden]  (Sekundär 48)               │
└────────────────────────────────────────────────────────────┘
```
- Titel: `OFFLINE_TEXTE.band` + „ – “ + `offlineStandText(stand)`. Satz: `OFFLINE_TEXTE.keineAktionen`. Beides wörtlich.
- Ohne Schnappschuss (Leerzustand §6.47) lautet der Titel nur „Offline“, ohne Stand.
- Icon `WifiOff` (lucide, 24 px, Strich 1,75, steel, `aria-hidden`). Das Wort „Offline“ steht immer im Text, die Aussage hängt also nicht am Icon.
- Innenabstand 16 px, Icon-Spalte 24 px + 12 px Abstand. Unter 640 px steht der Button in voller Breite unter dem Satz, ab `sm` in natürlicher Breite (mindestens 12 rem).
- „Erneut laden“: `btn btn-sekundaer btn-halle` mit Icon `RefreshCw` (20 px) vor dem Text und `location.reload()`. Es ist der einzige Knopf der Seite (F-92).
- **Verbindung wieder da** (Ereignis `online`, nur mit JavaScript): Das Band wechselt zur Hinweis-Optik (gleiche Fläche) mit dem Titel „Verbindung wieder da“, dem Satz „Seite neu laden, um den aktuellen Stand zu sehen.“ und dem Button „Neu laden“ als **Primär**. Dazu `role="status"`. Die Seite lädt **nicht** von selbst neu, denn das würde beim Lesen stören.
- Semantik: `<section aria-label="Verbindung">`. Der Titel ist ein `<p>` (das h1 kommt danach). Beim ersten Anzeigen gibt es kein `role="status"` und keinen Fokus, das Band ist ohnehin das Erste auf der Seite.
- **Don't:** keine ochre- oder brick-Fläche (E-23), kein Wegklicken, kein Sticky-Verhalten, keine Prozent- oder Zeit-bis-Ablauf-Anzeige.

### 6.46 Gerät offline (Karte und QR-Ansicht)

Gleiche Form und gleiche Symbole wie DS+ §6.34 und §6.19 (I3K), mit fünf Änderungen:
1. **Texte** wörtlich aus `anzeige.texte` (`offlineAnzeige`), nie aus `kompaktTexte(eintrag.aussagen)`. Der Nutzungstext enthält bei „verwendbar“ bereits „laut Stand HH:MM Uhr“.
2. **Symbole:** Nutzung nach `anzeige.nutzung` (bei Grund `veraltet` gilt `unklar` mit „?“). Prüfung nach `eintrag.aussagen.pruefung`, aber mit **✕ wie `ueberfaellig`**, wenn `anzeige.zeitlichUeberfaellig`. Mängel nach `eintrag.aussagen.maengel`. Flächen, Rahmen und Größen bleiben wie in der Tabelle in DS+ §6.34.
3. **Zusatzzeile** `anzeige.zusatz` („Seitdem gemeldete Mängel sind nicht berücksichtigt.“) steht direkt unter `nutzungZusatz` in derselben Aussage, im Format von `nutzungZusatz` (Karte `klein` 14 ink, Seite `text` 16 ink).
4. **Plakette** nur mit Termin (§5.7).
5. **Keine Aktionen**, keine Halter-Zeile mit Uhrzeit. Bei „Meine Geräte“ steht stattdessen die Bezugszeile: „Von Ihnen übernommen“ (`bezug = uebernommen`) bzw. „Ihnen zugeordnet“ (`zugeordnet`), in `klein` ink.

`KompaktAussagen.tsx` wird in I5 nicht geändert. Nimmt die Komponente keine fertigen Texte an, baut `OfflineAnsicht` die Liste mit **denselben** Klassen und derselben Semantik nach (`<ul aria-label="Zustand des Geräts">`, `sr-only`-Präfixe „Nutzung: “, „Prüfung: “, „Mängel: “).

**Karte (Meine Geräte offline):**
```
┌────────────────────────────────────────────────┐
│ ✕  Nicht verwenden                      (Band) │  nur bei nicht_verwenden, wie DS+ §6.19
│    Prüfung überfällig                          │  (Titel/Grund: anzeige.texte.nutzung an „ – “ geteilt)
├────────────────────────────────────────────────┤
│ ◔56  Stehleiter 6 Stufen               (h3)    │  ◔ = Pruefplakette druck (nur Termin)
│ Termin                                         │
│      L-008                             (Mono)  │
│      Von Ihnen übernommen              (klein) │
│      ✕ Prüfung überfällig seit 03.12.2026      │
│      ✓ Keine offenen Mängel (Stand …)          │
│ ▸ Nachweis der letzten Prüfung   (48 px, zu)   │  §6.35 offline, siehe unten
└────────────────────────────────────────────────┘
Verwendbar, frisch:                    Veraltet (> 12 h):
│ ✓ Verwendbar laut Stand 08:00 Uhr   │ ? Aktueller Stand unbekannt – vor Nutzung
│   Vor Benutzung auf sichtbare …     │   Verantwortlichen fragen
│   Seitdem gemeldete Mängel sind …   │ ✓ Geprüft bis 12.03.2027
│ ✓ Geprüft bis 12.03.2027            │ ✓ Keine offenen Mängel (Stand …)
│ ✓ Keine offenen Mängel (Stand …)    │
```
- Fläche, Rahmen, Abstände, Liste (`<ul>`, 12 px) wie DS+ §6.19. Ab `lg` keine Zeilenkarte, weil die Aktionsspalte fehlt. Die Seite bleibt bei 40 rem (§7).
- Veraltet bekommt **kein** eigenes Band. Die Aussage „?“ steht in der Karte als erste Zeile, wie `unklar` online (E-12). So bleibt „Nicht verwenden“ die einzige Fläche, die in der Liste heraussticht.

**Prüfnachweis offline** (`PruefnachweisAufklapper`-Optik, DS+ §6.35, eigener Code in `OfflineAnsicht`): `<details>` zu, Summary „Nachweis der letzten Prüfung“ (48 px). Je `nachweise[]` ein Block: Prüfart (h3-Stil 17/600), darunter „Letzte Prüfung {TT.MM.JJJJ} · {PRUEF_ERGEBNIS_LABEL}“ (Datum Mono, `tabular-nums`) bzw. „Keine Prüfung in Readyloop erfasst“, wenn `pruefdatum` null ist. Am Ende `OFFLINE_TEXTE.ohneName` in `klein` steel. Kein Prüfername, keine Hersteller-/Typ-Zeile (beides fehlt im Schnappschuss).

### 6.47 Offline-Leerzustände

| Fall | Anzeige |
|---|---|
| `/meine-geraete` offline, kein oder abgelaufener Schnappschuss | Band „Offline“ (ohne Stand) · `Leerzustand art="leer"` (Leer-Plakette 64), Titel = `OFFLINE_TEXTE.keineDatenMeine` wörtlich, kein Satz, keine Aktion (der Knopf steht im Band) |
| `/meine-geraete` offline, Schnappschuss mit 0 Geräten | Band mit Stand · Leerzustand wie online (§8.13): „Ihnen sind keine Geräte zugeordnet.“ · „Geräte, die Sie übernehmen oder die Ihnen zugeordnet werden, erscheinen hier.“, **ohne** Aktion „Gerät suchen“ (braucht Netz) |
| `/g/{token}` offline, kein Eintrag für diesen Token (auch anonym, abgelaufen, verdrängt) | Band „Offline“ (ohne Stand) · darunter **`band-unklar`** in Seitengröße (DS+ §6.34): Kreis „?“ 32 px, Text `OFFLINE_TEXTE.keineDatenQr` wörtlich. Der erste Satz (bis einschließlich zum ersten „. “) in 20/28 Plex Sans 600, der Rest in `text` 16. **Keine Plakette** (ohne Daten gibt es keinen Termin, §5.4), kein h1 mit Gerätenamen. `<h1 class="sr-only">Gerät ohne gespeicherte Daten</h1>` |
| anderer Pfad (sollte nicht vorkommen) | Band „Offline“ · Leerzustand `fehler`: „Diese Seite ist ohne Verbindung nicht verfügbar.“ |

Für Tests gilt: Der `textContent` des Bands bzw. Leerzustands enthält die Konstante zeichengleich.

### 8.31 `/offline` (statisch, `noindex`)

**Kopfleiste offline:** gleiche Fläche und Höhe wie DS §6.1, nur Glyph und Wortmarke, **kein Link**, kein „Anmelden“, kein Menü. Sie wird **nicht** über `OeffentlicheKopfleiste` gebaut, denn dort sitzt ab FE-41 `OfflineAbgleich` mit `schluessel = null`, und das würde genau die Schnappschüsse löschen, die diese Seite anzeigt (E-25). Ein kleiner Kopf direkt in `offline/page.tsx` oder `OfflineAnsicht.tsx` genügt.

`<title>`: „Offline – Readyloop“. Breite max. 40 rem auf jeder Breite, Seitenrand wie §4.1.

**Meine Geräte offline:**
```
[Kopfleiste offline]
[Offline-Band §6.45]
Meine Geräte (h1)
bei Elbtal Fördertechnik GmbH                          (organisationName, klein steel)
┌ Fehler-Meldung (nur wenn ≥ 1 nicht_verwenden) ─┐    wie §8.13, ohne Ankerlinks-Pflicht
│ ✕ 1 Gerät nicht verwenden.                      │    (Anker dürfen bleiben, IDs aus Index)
└─────────────────────────────────────────────────┘
Von mir übernommen (2) (h2)
  Karte §6.46 …
Mir zugeordnet (1) (h2)
  Karte §6.46 …
────────────────────────────────
Stand von 02.12.2026, 08:00 Uhr (fein, steel)
```
- Gruppierung nach `bezug` in derselben Reihenfolge wie online. Die Reihenfolge innerhalb einer Gruppe übernimmt `eintraege` unverändert.
- Die Sammelmeldung zählt nach `anzeige.nutzung`, also mit Regel 3 (zeitlich überfällig).

**QR-Seite offline:**
```
[Kopfleiste offline]
[Offline-Band §6.45]
┌──────────────────────────────────────────────┐
│ ✓  Verwendbar laut Stand 08:00 Uhr   (24/30) │  Nutzung in Seitengröße (DS+ §6.34):
│    Vor Benutzung auf sichtbare …     (16)    │  brick-Band / band-unklar / band-verwendbar
│    Seitdem gemeldete Mängel sind …   (16)    │  anzeige.zusatz
└──────────────────────────────────────────────┘
◔96   Gabelstapler Linde H25              (h1)     Plakette nur Termin (§5.7)
Termin laut Stand (fein)
      L-001                               (Mono 16)
      Elbtal Fördertechnik GmbH           (klein)
✓  Geprüft bis 12.03.2027                (20/28)   Prüfung, Mängel (ohne Nutzung)
✓  Keine offenen Mängel (Stand …)
▸ Nachweis der letzten Prüfung (48 px, zu)           §6.46 Prüfnachweis offline
────────────────────────────────────
Stand von 02.12.2026, 08:00 Uhr (fein, steel)
```
- Abstände wie DS+ §8.12 (Band → Kennung 24, Kennung → Aussagen 16). Statt der Aktionen folgt nach den Aussagen 32 px Abstand und dann der Aufklapper.
- DOM-Reihenfolge = Bildreihenfolge: Offline-Band, Nutzung, `<header>` mit h1, Aussagen, Aufklapper, Fuß.

### 6.48 Install-Hinweis (`AppInstallHinweis`, FE-41)

Auf `/meine-geraete` **unter** den Gerätelisten bzw. unter dem Leerzustand, vor der Fußzeile. Eingeklappt, ohne Banner und ohne `beforeinstallprompt` (Q-123).
```
┌──────────────────────────────────────────────────────────┐ karte
│ [Smartphone 20] Als App auf dem Startbildschirm      ⌄   │ summary 48 px, text 16/500
├──────────────────────────────────────────────────────────┤
│ Readyloop lässt sich wie eine App öffnen. Im Browser     │ text 16
│ funktioniert alles genauso.                              │
│ Android (Chrome)                          (h3 17/600)    │
│ 1. Menü ⋮ oben rechts öffnen.                            │ <ol>, text 16
│ 2. „App installieren“ oder „Zum Startbildschirm          │
│    hinzufügen“ tippen.                                   │
│ iPhone (Safari)                           (h3 17/600)    │
│ 1. Teilen-Symbol unten tippen.                           │
│ 2. „Zum Home-Bildschirm“ wählen.                         │
│ Auf dem iPhone melden Sie sich in der App einmal neu an. │ klein steel
└──────────────────────────────────────────────────────────┘
```
- Eigenes `<details>` in `AppInstallHinweis.tsx` in der Optik von DS+ §6.35 (48 px Summary, Halle). `Unteraufklapper` hat nur 44 px und wird nicht geändert.
- Mit JavaScript **ausblenden**, wenn die Seite bereits als App läuft (`matchMedia('(display-mode: standalone)').matches` oder `navigator.standalone === true`). Ohne JavaScript bleibt der Hinweis sichtbar.
- **Speicher-Hinweis (Q-110, Leitsatz 16)**, immer sichtbar als Fußzeile von `/meine-geraete` über der Stand-Zeile, `fein` steel: „Diese Liste wird auf diesem Handy gespeichert, damit Sie sie ohne Netz lesen können. Abmelden löscht sie.“
- **Don't:** kein Pop-up, keine Wiederholung auf anderen Seiten, keine Icons der Browser nachbauen (die Zeichen „⋮“ und das Wort „Teilen-Symbol“ genügen).

### 6.49 Keine Verbindung beim Absenden (alle Formulare, FE-41)

- Art **Fehler** (DS §6.11, `role="alert"`), Satz `OFFLINE_TEXTE.keineVerbindung` wörtlich als fetter Satz. Auf „Mangel melden“ steht zusätzlich `OFFLINE_TEXTE.gefahr` als zweiter Satz (`text`).
- Ort: dort, wo `ActionMeldung` steht (über den Aktionen). Die Eingaben bleiben stehen, auch Fotos im Feld.
- Der Fokus bleibt im Formular (die Rolle `alert` sagt die Meldung an). Mit fester Aktionsleiste (Halle, mobil) wird die Meldung mit `scrollIntoView({ block: 'center' })` sichtbar gemacht, damit die Leiste sie nicht verdeckt.
- Halle-Formulare (`MangelMeldenForm`, `MaAktionen`, QR-Aktionen) zeigen die Meldung in `text` 16 (`className="text-base!"` wie die Erfolgsmeldung).
- Kein eigenes Offline-Symbol in der Meldung: ✕ im Symbolkreis wie jeder Fehler, das Wort „Keine Verbindung“ trägt die Aussage.

---

## Teil B – D-I5b: Foto zum Mangel

### 6.50 Fotoauswahl (`FotoAuswahl`)

Eine Komponente für „Mangel melden“ (Halle), „Mangel erfassen“ (Büro) und „Foto nachreichen“. Prop `groesse: 'halle' | 'buero'`.

```
Fotos (optional, bis 3)                                  Label (Halle text 16/500, Büro klein 500)
Nur den Schaden fotografieren – keine Personen,          MANGEL_FOTO_HINWEIS, Hilfe: Halle klein ink,
Gesichter, Namensschilder oder Kennzeichen.              Büro fein ink (nicht steel, ist eine Regel)
JPEG, PNG oder WebP, zusammen höchstens 4 MB.            fein steel
[ 📷 Foto hinzufügen ]                                   Sekundär, Halle 48 / Büro 40, mobil volle Breite
┌──────┐ ┌──────┐ ┌ ─ ─ ─┐
│ img  │ │ img  │ │ ◌ ⟳  │                                Miniaturen 72 × 72, Abstand 12
└──────┘ └──────┘ └ ─ ─ ─┘                                (dritte: wird vorbereitet)
[Entfernen] [Entfernen]                                   je 72 breit, Halle 48 / Büro 40 hoch
2 von 3 · Foto wird vorbereitet …                        klein steel, aria-live="polite"
✕ IMG_4711.HEIC: Dieses Fotoformat kann der Browser …    Fehlerzeilen je Datei, klein brick
```

**Mit JavaScript:**
- Das native `<input type="file" name="fotos" accept="image/jpeg,image/png,image/webp" multiple>` ist `sr-only`. Ein `<label htmlFor>` in Button-Optik (`btn btn-sekundaer`, Icon `Camera` 20 bzw. 16 px) öffnet es. Den Fokusring zeigt das Label über `has-[:focus-visible]` am Wrapper (gleiches Muster wie die Radio-Kacheln in `MangelMeldenForm`).
- Beschriftung: „Foto hinzufügen“, ab einem Foto „Weiteres Foto hinzufügen“. Bei 3 Fotos verschwindet der Knopf, und der Zähler lautet „3 von 3 · Mehr sind nicht möglich.“
- Die Komponente hält die Liste selbst und schreibt nach jeder Änderung **alle** verkleinerten Dateien per `DataTransfer` zurück ins Feld. Ein zweites „Hinzufügen“ ersetzt also nicht die erste Auswahl.
- **Miniatur:** `<img>` 72 × 72, `object-fit: cover`, **Radius 4** (eckig, rund ist Status, E-28), Rahmen steel-200, Fläche steel-50 während des Ladens. `alt` „Foto {n}, Vorschau“.
- **Entfernen:** unter der Miniatur, `btn btn-sekundaer`, so breit wie die Miniatur (72 px), Halle 48 px / Büro 40 px hoch, Text „Entfernen“ + `sr-only` „ Foto {n}“. Danach geht der Fokus auf den nächsten „Entfernen“-Knopf bzw. auf „Foto hinzufügen“. `URL.revokeObjectURL` beim Entfernen und beim Unmount.
- **Verarbeitung:** Platzhalter-Kachel 72 × 72 mit Rahmen steel-400 gestrichelt und drehender Glyph-Plakette 24 px in der Mitte (wie im Button, DS §6.3). Die Zählerzeile ergänzt „Foto wird vorbereitet …“. Solange eine Datei verarbeitet wird, ist der Absende-Knopf `disabled` mit `aria-describedby` auf die Zählerzeile.
- **Fehler je Datei** (Dekodierung, Format): Die Datei wird nicht übernommen. Je Datei erscheint eine Zeile unter den Miniaturen, `klein`, brick, „✕“ davor (`aria-hidden`), Dateiname in Mono (`overflow-wrap: anywhere`), dann „: “ und der Text aus `MANGEL_FOTO_TEXTE` (`heic` bzw. `format` bzw. `beschaedigt`). Die Zeilen bleiben stehen, bis neu gewählt wird.
- **Mehr als frei:** Die ersten freien Plätze werden übernommen, darunter steht die Zeile „Höchstens 3 Fotos.“ (`MANGEL_FOTO_TEXTE.zuViele`).
- **Summe > 4 MB** (selten nach Verkleinerung): Feldfehler am Feld `fotos` mit `MANGEL_FOTO_TEXTE.anfrageZuGross`, Absenden wird verhindert.
- **Serverfehler** am Feld `fotos`: `FeldFehler` unter der Komponente. Die Fehlerübersicht (ab 2 Fehlern) nennt das Feld „Fotos“ und springt auf den Hinzufügen-Knopf.

**Ohne JavaScript:** Das native Feld ist sichtbar (Klasse `feld`, `py-2`), Label, Hinweis und Grenzen bleiben gleich. Es gibt keine Miniaturen.

**Platz im MA-Formular:** unter „Was ist kaputt?“, vor `ActionMeldung`, Abstand 24 px wie die übrigen Gruppen. Der Abstandhalter `h-20` über der festen Leiste bleibt, damit Fehlerzeilen und Miniaturen nicht unter der Leiste liegen. Im Büro-Formular steht das Feld an derselben Stelle (nach der Beschreibung).

**Erfolg nach dem Melden:** Ist `state.meldung === MANGEL_FOTO_TEXTE.nichtGespeichert`, erscheint die Meldung als **Warnung** (nicht als Erfolg), weil der Mangel gespeichert ist, das Foto aber fehlt. Sonst bleibt es bei der Erfolgsmeldung. Der Gefahr-Zusatz „Das Gerät steht jetzt auf „Nicht verwenden“.“ bleibt in beiden Fällen.

**Don't:** kein `capture`-Attribut (F-94), kein Ziehen und Ablegen als einziger Weg, kein Zuschneiden oder Drehen im Browser, keine Bildunterschrift-Felder, keine Fortschrittsprozente.

### 6.51 Fotos in der Mangelakte (`MangelFotos`, FE-43)

Im Kopf der Mangelakte (Fläche „Mangel“), **zwischen** dem Beschreibungsblock und dem Geräteverweis, als eigener Block mit Linie steel-200 unten und Innenabstand 16. Ohne Fotos (auch ohne entfernte) entfällt der Block.
```
Fotos (2)                                              klein 600 ink (h3-Element, Optik klein)
┌──────┐ ┌──────┐ ┌ ─ ─ ─┐
│ img  │ │ img  │ │ ▨    │                              96 × 96, Abstand 12, umbrechend
└──────┘ └──────┘ └ ─ ─ ─┘
Foto 1    Foto 2    Foto 3                             figcaption: klein 500 ink
02.12.2026 02.12.2026 entfernt                         fein, Datum Mono
Jonas R.  Marco L.                                     fein steel (nur ADM/SIF/VER)
Foto 3 entfernt am 02.12.2026 – Person erkennbar       klein ink, Liste unter der Galerie
(von Katrin Vogel)                                     (nur ADM/SIF/VER)
▸ Foto entfernen                                       nur darfFotoEntfernen (§6.53)
```
- **Galerie:** `<ul>` mit `grid-template-columns: repeat(auto-fill, 96px)`, `gap: 12px`, `<li>` mit `<figure>`. Bei 320 px brechen drei Fotos in 2 + 1 um, es gibt kein horizontales Scrollen.
- **Miniatur:** `<a href={url} target="_blank" rel="noopener">` um `<img src={url} alt="Foto {nr} zum Mangel" width="96" height="96" loading="lazy" decoding="async">`, `object-fit: cover`, Radius 4, Rahmen steel-200, Hover Rahmen steel, Fokusring DS §6.10. `sr-only` „ (öffnet in neuem Fenster)“ wie bei PDF-Links.
- **Bildunterschrift:** „Foto {nr}“, darunter das Datum `TT.MM.JJJJ` (Mono, `fein`), darunter bei ADM, SIF und VER der Name (`hochgeladenVonName`, `fein` steel, `overflow-wrap: anywhere`). PRF sieht keinen Namen (F-95). Die volle Uhrzeit steht im `<time dateTime>`-Attribut, nicht sichtbar.
- **Entfernt:** Kachel 96 × 96, Fläche steel-50, Rahmen steel-400 gestrichelt, Icon `ImageOff` 24 steel in der Mitte (`aria-hidden`), **kein Link**. Die Bildunterschrift lautet „Foto {nr}“ / „entfernt“. Unter der Galerie steht je entferntem Foto ein Satz: „Foto {nr} entfernt am {TT.MM.JJJJ} – {Grund}“ (F-95, Grund wörtlich, `overflow-wrap: anywhere`), bei ADM/SIF/VER zusätzlich „ (von {Name})“.
- **Don't:** kein Lightbox-Dialog, kein Karussell, keine Wischgesten, keine Bildvorschau im `iframe`, keine Fotos in Mängelliste, Verlauf, Mail oder QR-Seite (Q-115, Q-116). Das Zählersymbol in der Mängelliste (Q-121, Could) ist **nicht** Teil von I5, weil `MaengelTabelle.tsx` nicht im Dateibesitz liegt.

### 6.52 Foto nachreichen (`MangelFotoNachreichenForm`)

`Unteraufklapper` in der Aktionsspalte der Mangelakte, **nach** „Behebung eintragen“, nur bei `mangel.darfFotoNachreichen`:
- Titel „Foto nachreichen“, Zusammenfassung „Noch {k} von 3 möglich“ (k = 3 − nicht entfernte Fotos).
- Inhalt: `FotoAuswahl groesse="buero"` mit `max = k`, Label „Fotos“ (ohne „(optional)“, hier Pflicht), Hidden-Feld `mangelId`, Primär „Fotos hochladen“.
- Erfolg: Meldung mit dem Text der Action („{n} Foto(s) hinzugefügt“) über dem Formular, und die Seite zeigt die neue Galerie (revalidate).
- Ist die Aktionsspalte sonst leer (z. B. alles erledigt, aber nicht behoben), steht die Disclosure allein in der Spalte. Bei `behoben` gibt es sie nicht.

### 6.53 Foto entfernen (`MangelFotoEntfernenForm`, nur ADM)

**Eine** Disclosure unter der Galerie (im Mangelkopf, nicht in der Aktionsspalte, weil ADM auch bei behobenen Mängeln entfernen darf). Muster E-5 bzw. DS4 §6.42: kein Dialog, die Pflicht-Checkbox ist die Bestätigung.
```
▸ Foto entfernen                                 (Unteraufklapper)
  Welches Foto? (legend, klein 500)               ← nur bei ≥ 2 nicht entfernten Fotos
  ( ) [48px-Miniatur] Foto 1 · 02.12.2026         Radiozeilen 56 px, keine Vorauswahl
  ( ) [48px-Miniatur] Foto 2 · 02.12.2026
  Grund (label)
  Mindestens 10 Zeichen, z. B. „Person erkennbar“. (fein)
  [__________________________] textarea 3 Zeilen, maxlength 500
  [ ] Die Datei wird endgültig gelöscht.          (Pflicht, name="bestaetigt")
  [Foto entfernen] (Gefährlich)
```
- Bei genau einem nicht entfernten Foto steht statt der Radios die Zeile „Foto 1 · 02.12.2026“ mit Miniatur 48 und Hidden-Feld `fotoId`.
- Satz über dem Grund, `klein` ink: „Die Datei wird gelöscht. Vermerk und Grund bleiben im Mangel sichtbar.“
- Feldfehler am Feld (Schema-Texte wörtlich), `noValidate` wie `EtikettErneuernForm`. Erfolg: „Foto entfernt“ (Text der Action) oben im Mangelkopf, und die Galerie zeigt den Platzhalter.
- Nur bei `mangel.darfFotoEntfernen` und mindestens einem nicht entfernten Foto.

### 6.14 Ergänzung Verlauf (I5)

| Ereignis | Text (`VerlaufListe`) | Punkt |
|---|---|---|
| `mangel_foto_hinzugefuegt` | „Foto zum Mangel hinzugefügt“ | steel-400 |
| `mangel_foto_entfernt` | „Foto zum Mangel entfernt: {Grund}“ | steel-400 |
| `nfc_beschrieben` | „NFC-Aufkleber beschrieben“ bzw. „NFC-Aufkleber beschrieben (schreibgeschützt)“ | steel-400 |

Keine Statusfarbe, denn keines dieser Ereignisse ändert einen Status. Person wie bei allen Einträgen.

---

## Teil C – D-I5c: NFC

### 6.54 NFC-Aufkleber in der Geräteakte (`NfcAufkleber`, FE-44)

Im Abschnitt „Nutzung und Aufkleber“ (DS §8.16) im Teil **Aufkleber**, nach „Etikett drucken“ und **vor** „Aufkleber erneuern“ (die gefährliche Aktion bleibt zuletzt). Nur wenn `nutzung.etikett` gesetzt ist und das Gerät nicht ausgemustert ist.

**Ohne Web NFC** (Server-Render, Desktop, iPhone, Firefox), `klein` steel:
```
NFC-Aufkleber (h4, klein 600 ink)
NFC-Aufkleber beschreiben Sie mit einer NFC-App oder lassen sie beim
Lieferanten beschreiben (URL-Liste unter Etiketten).          (NFC_OHNE_WEB_NFC)
Zur URL-Liste (still → /etiketten?geraet={id})
```
Der Server rendert immer diese Fassung. Nach dem Mounten ersetzt die Komponente sie durch die Aktionen, wenn `webNfcVerfuegbar()` stimmt. Dass das kurz springt, ist in Kauf genommen.

**Mit Web NFC** (Chrome Android):
```
NFC-Aufkleber (h4)
▸ NFC-Aufkleber beschreiben                          (Unteraufklapper)
   i Demo: Die Adresse zeigt auf http://localhost:3000; echte Aufkleber
     erst mit der Produktions-URL beschreiben.       (Hinweis, nur Demo)
   [x] Danach schreibschützen (nicht mehr änderbar)  (Checkbox 48 px Zeile, Default an)
       Ein schreibgeschützter Aufkleber muss nach ‚Aufkleber erneuern'
       ersetzt werden.                               (klein ink, aria-describedby)
   [Aufkleber beschreiben] (Primär 48)
[Aufkleber prüfen] (Sekundär 48, Icon Nfc 20)
```
- Die Knöpfe sind **48 px** hoch (die Funktion läuft nur am Handy, Halle-Regel). Das gilt auch in der Büro-Akte.
- **Warten** (beide Aktionen): Der Knopfbereich wird durch eine Fläche ersetzt, `role="status"`, Fokus auf die Fläche:
```
┌──────────────────────────────────────────────────────┐ steel-50, Rahmen steel, Radius 6, p 16
│ ⟳(Glyph 24, dreht)  Aufkleber an die Rückseite des   │ text 16/600 ink
│                     Handys halten.                   │
│                     Bis zu 30 Sekunden.  (klein)     │
│                     [Abbrechen] (Sekundär 48)        │
└──────────────────────────────────────────────────────┘
```
  Beim Beschreiben wechselt der Satz nach dem Erkennen zu „Aufkleber wird beschrieben. Nicht bewegen.“ und dann zu „Aufkleber wird geprüft. Nicht bewegen.“ (Kontroll-Lesen). „Abbrechen“ ruft `abort()` am `AbortController`.
- **Ergebnisse Prüfen** (`Meldung`, Satz = `NFC_PRUEF_TEXT[ergebnis]` wörtlich):

| Ergebnis | Art | Zweiter Satz |
|---|---|---|
| `passt` | Erfolg ✓ | – |
| `alte_adresse` | Warnung ! | „Gelesen: {URL}“ (Mono, kein Link, auf 120 Zeichen gekürzt mit „…“) |
| `fremd` | Warnung ! | „Gelesen: {URL}“ wie oben |
| `leer` | Hinweis i | „Sie können ihn jetzt beschreiben.“ Die Disclosure „NFC-Aufkleber beschreiben“ öffnet sich |

- **Ergebnisse Beschreiben:** Erfolg = Text der Action `nfcBeschrieben` wörtlich („NFC-Aufkleber beschrieben.“ bzw. „… und schreibgeschützt.“). Fehlertexte (UI, FE):

| Fall | Art | Text |
|---|---|---|
| Abgebrochen | Hinweis | „Abgebrochen. Der Aufkleber wurde nicht beschrieben.“ |
| 30 s ohne Aufkleber | Fehler | „Kein Aufkleber erkannt.“ + „Bitte erneut versuchen und den Aufkleber ruhig an die Rückseite halten.“ |
| Berechtigung verweigert / NFC aus | Fehler | „NFC ist nicht erlaubt oder ausgeschaltet.“ + „Bitte NFC in den Handy-Einstellungen einschalten und für diese Seite erlauben.“ |
| Schreiben fehlgeschlagen | Fehler | „Der Aufkleber konnte nicht beschrieben werden.“ + „Er ist vielleicht schreibgeschützt oder zu klein. Mit „Aufkleber prüfen“ sehen Sie, was darauf steht.“ |
| Kontroll-Lesen ≠ URL | Fehler | „Der Aufkleber zeigt nicht die richtige Adresse.“ + „Bitte erneut beschreiben oder den Aufkleber ersetzen.“ |
| Action-Fehler nach Erfolg | Warnung | `state.meldung` wörtlich + „Der Aufkleber ist beschrieben, aber nicht im Verlauf eingetragen.“ |

- Meldungen stehen unter den Knöpfen und bleiben bis zur nächsten Aktion. Nach Ende des Wartens geht der Fokus auf die Meldung.
- **Don't:** kein automatisches Lesen beim Öffnen der Akte (nur nach Nutzergeste), kein Dialog, kein Vibrations- oder Tonsignal, keine Anzeige fremder Tokens als Link.

### 6.55 NFC-Abschnitt auf `/etiketten` (`NfcListe`, FE-44)

`Unteraufklapper` mit dem Titel „NFC-Aufkleber“ und der Zusammenfassung „URL-Liste und Bestellhinweis“, **nach** dem Druckhinweis „So drucken Sie richtig“ und **vor** der Vorschau, umschlossen von `print:hidden`. Er ist geschlossen (seltene Aufgabe) und erscheint nur, wenn es mindestens ein Etikett gibt.
```
NFC-Aufkleber tragen dieselbe Adresse wie der QR-Code.
Ein Handy öffnet damit dieselbe Seite.                       (text)
Bestellhinweis (h3 17/600)
• Chip NTAG213 genügt (144 Byte); …                          (<ul>, NFC_BESTELLHINWEIS, klein ink, Abstand 4)
• …
! Für diese Adresse Aufkleber mit NTAG215 oder größer bestellen.   (Warnung, nur wenn ein ndefNachrichtBytes(url) > 144)
[⬇ URL-Liste für NFC herunterladen (CSV)] (Sekundär 40, Icon Download)
{n} Adressen in Druckreihenfolge. Die Datei entsteht in Ihrem Browser.  (fein steel)
```
- Ohne JavaScript (vor der Hydrierung) ist der Knopf nicht da. An seiner Stelle steht „URL-Liste für NFC herunterladen (benötigt JavaScript)“ in `klein` steel, wie DS4 §6.40 beim ZIP.
- Nach dem Klick: Erfolg „Heruntergeladen: {Dateiname}“ (Dateiname aus `nfcCsvDateiname`, Mono) unter dem Knopf, `role="status"`.
- Mit `?geraet=` gilt dasselbe für eine Adresse („1 Adresse …“).

### 8.16 Ergänzung „Aufkleber erneuern“ (FE-44)

In der Warnung von `EtikettErneuernForm` steht nach dem bisherigen zweiten Satz ein eigener Absatz mit `NFC_ERNEUERN_HINWEIS` wörtlich (`text`-Teil der Meldung, zweiter `<p>`). Er erscheint immer, weil Readyloop nicht weiß, ob ein NFC-Aufkleber klebt.

---

## 6.15 Ergänzung Icons (I5)

Alle aus `lucide-react` (vorhanden, keine neue Abhängigkeit), immer mit Text, `aria-hidden`:
`WifiOff` (Offline-Band, 24) · `RefreshCw` (Erneut laden, 20) · `Smartphone` (Install-Hinweis, 20) · `Camera` (Foto hinzufügen, Halle 20 / Büro 16) · `ImageOff` (entferntes Foto, 24) · `Nfc` (Aufkleber prüfen, 20) · `Download` (CSV, 16).

## 7. Layout-Raster – Ergänzung

| Seite | Breite | Raster |
|---|---|---|
| `/offline` (beide Fälle) | max. 40 rem auf jeder Breite | einspaltig, Karten wie DS+ §6.19 ohne Zeilenkarte |
| Mangelakte mit Fotos | unverändert (80 rem, Aktionsspalte 24 rem ab `xl`) | Galerie im Mangelkopf, „Foto nachreichen“ in der Aktionsspalte |

## Texte I5 (UI, nicht im Vertrag)

Alle Vertragskonstanten (`OFFLINE_TEXTE`, `MANGEL_FOTO_*`, `NFC_*`) gelten wörtlich. Eigene Sätze nur diese:

| Ort | Text |
|---|---|
| Offline-Band, wieder online | „Verbindung wieder da“ · „Seite neu laden, um den aktuellen Stand zu sehen.“ · Knopf „Neu laden“ |
| Offline-Band | Knopf „Erneut laden“ |
| Offline, QR-Plakette | „Termin laut Stand“ |
| Offline, Bezugszeile | „Von Ihnen übernommen“ · „Ihnen zugeordnet“ |
| Offline, anderer Pfad | „Diese Seite ist ohne Verbindung nicht verfügbar.“ |
| Install-Hinweis | siehe §6.48 |
| Speicher-Hinweis | „Diese Liste wird auf diesem Handy gespeichert, damit Sie sie ohne Netz lesen können. Abmelden löscht sie.“ |
| Fotoauswahl | „Fotos (optional, bis 3)“ · „JPEG, PNG oder WebP, zusammen höchstens 4 MB.“ · „Foto hinzufügen“ / „Weiteres Foto hinzufügen“ · „{n} von 3“ · „Mehr sind nicht möglich.“ · „Foto wird vorbereitet …“ · „Entfernen“ |
| Mangelakte | „Fotos ({n})“ · „Foto {nr}“ · „entfernt“ · „Foto {nr} entfernt am {Datum} – {Grund}“ · „Foto nachreichen“ · „Noch {k} von 3 möglich“ · „Fotos hochladen“ · „Foto entfernen“ · „Welches Foto?“ · „Die Datei wird gelöscht. Vermerk und Grund bleiben im Mangel sichtbar.“ · „Die Datei wird endgültig gelöscht.“ |
| NFC | siehe §6.54/§6.55 · „Zur URL-Liste“ · „Aufkleber beschreiben“ · „Aufkleber prüfen“ · „Danach schreibschützen (nicht mehr änderbar)“ |

---

## 9. Vorschlag an Max – nur zur Kenntnis

Kein Grundwert ändert sich. Ein Einwand ist bis zur Abnahme von FE-40 möglich:
- **App-Icon (§5.6, E-24):** Die Glyph-Plakette erscheint zum ersten Mal **weiß auf steel-Fläche** als eigenständiges Zeichen auf dem Startbildschirm. Damit ist sie de facto das Logo, solange keine Wortmarke existiert (CD „Logo/Wortmarke fehlt“). Kommt später ein Logo, wird nur `GLYPH_SVG` getauscht.
- **Plakette offline nur mit Termin (§5.7, E-22):** Die Druckvariante erscheint am Bildschirm. Die Bedeutung entspricht dem Etikett (§9.7 des DS, freigegeben).

---

## 10. Entscheidungen – Ergänzung

### E-22 Plakette offline nur mit Termin (02.12.2026, I5)
Backlog-Default: „Karten wie `MeinGeraetKarte` ohne Aktionen“, also mit farbiger Plakette. Die Farbe stammt aber aus dem Stand des Schnappschusses und kann bis zu 7 Tage alt sein. **Entscheidung:** Offline zeigt die Plakette nur den Termin (`druck`), wie der Aufkleber am Gerät. Den Status sagen die drei Aussagen mit Stand. So steht auf einer Offline-Seite nie ein grünes Zeichen neben „Aktueller Stand unbekannt“.

### E-23 Offline-Band neutral, nicht ochre (02.12.2026, I5)
Backlog-Default: „im Stil `Meldung art="warnung"`“. Ochre heißt in Readyloop „bald fällig“ bzw. „unklar“ und steht offline schon in den Aussagen. Ein ochre-Band oben würde mit dem „?“ der Geräte verschmelzen und jedes Gerät wirken lassen, als bräuchte es eine Handlung. **Entscheidung:** steel-50 mit 2 px steel-Rahmen, Icon `WifiOff` und das Wort „Offline“. Der Rahmen unterscheidet das Band von der Hinweis-Meldung (nur linke Linie).

### E-24 App-Icon: Glyph weiß auf steel, ohne Jahr und Status (02.12.2026, I5)
Default: „Plakette `icon.svg` auf `paper`“. Auf `paper` verschwindet die weiße Scheibe auf hellen Startbildschirmen, und Android zeigt sie in einem weißen Kreis wie ein Platzhalter. Steel ist die Farbe der Kopfleiste und von `theme_color`, so beginnt die App optisch schon am Icon. Ein Jahr oder eine Statusfarbe wären Daten ohne Gerät (§5.4).

### E-25 Offline-Seite mit eigener Kopfleiste (02.12.2026, I5)
`OeffentlicheKopfleiste` enthält ab FE-41 `OfflineAbgleich` mit `null` und würde die Schnappschüsse löschen. Die Offline-Seite hat deshalb eine minimale Kopfleiste ohne Abgleich, ohne Link und ohne „Anmelden“ (ohne Netz führt ohnehin kein Link irgendwohin).

### E-26 Foto entfernen: eine Disclosure mit Auswahl (02.12.2026, I5)
Je Foto ein eigenes Formular mit Grund und Checkbox würde den Mangelkopf bei 3 Fotos dreifach füllen. Eine Disclosure mit Radio-Auswahl ohne Vorauswahl zwingt zur bewussten Wahl und hält den Kopf ruhig. Sie steht im Kopf statt in der Aktionsspalte, weil ADM auch bei behobenen Mängeln entfernen darf und die Spalte dann fehlt.

### E-27 NFC: Beschreiben als Disclosure, Prüfen als Knopf (02.12.2026, I5)
Beschreiben hat eine Option (Schreibschutz) mit Folgen und ist schwer umkehrbar, deshalb liegt es hinter einer Disclosure mit sichtbarem Warnsatz. Prüfen ändert nichts und ist ein direkter Sekundärknopf. Prüfergebnisse: `alte_adresse` und `fremd` sind Warnungen (Handlung nötig), `leer` ist ein Hinweis (kein Fehler, man kann ihn beschreiben).

### E-28 Foto-Miniaturen eckig (02.12.2026, I5)
Radius 4 wie Felder. Rund bleibt dem Status vorbehalten (§4.2), und ein rundes Foto neben einer runden Plakette wäre in der Mangelakte verwechselbar.

---

## 13b. Recherche I5 (Kurzfassung, 02.12.2026)

| Thema | Quelle | Übernommen |
|---|---|---|
| Maskable Icons, Sicherheitszone (Kreis mit 40 % Radius), Prüfung in Chrome DevTools | [web.dev – Adaptive icon support in PWAs with maskable icons](https://web.dev/articles/maskable-icon) | §5.6: Plakette Ø 300 von 512, vollflächiger Hintergrund, keine Eckenrundung in maskable. In DevTools › Application › Manifest das Kästchen „Show only the minimum safe area for maskable icons“ nutzen |
| Web NFC: nur Chrome Android, Nutzergeste, `write` mit `overwrite`, `makeReadOnly`, `AbortController` | [Chrome for Developers – Interact with NFC devices on Chrome for Android](https://developer.chrome.com/docs/capabilities/nfc) | §6.54: Aktionen nur nach Tipp, Abbrechen über `abort()`, Warten mit Zeitgrenze, Hinweis statt Aktion ohne Unterstützung |

Nicht übernommen: Install-Banner und `beforeinstallprompt` (Q-123), Bild-Lightboxen und Karussells (Dichte vor Effekt, Halle), Offline-Warteschlangen mit „wird gesendet, sobald online“ (Q-107; bei gefährlichen Mängeln ist eine verzögerte Meldung gefährlicher als eine klar gescheiterte).
