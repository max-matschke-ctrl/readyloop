# Umsetzung I5: PWA/Offline, Foto zum Mangel, NFC – Gestaltung für frontend-dev (Stand 02.12.2026)

Ergänzt `umsetzung.md` (§0 Definition of Done gilt weiter) und `umsetzung-i4.md` (I4-R0 gilt sinngemäß). Paketnamen, Dateien, Daten, Rechte und Vertragstexte kommen aus `docs/backlog.md` §19/§20. Hier stehen Gestaltung und zusätzliche Abnahmekriterien. Gestaltung: `designsystem-i5.md` (kurz „DS5“), daneben DS4, DS+ und DS. Bei Widerspruch gilt für Aussehen und Verhalten DS5, für Daten, Dateibesitz und Vertragstexte der Backlog.

D-I5a (PWA/Offline), D-I5b (Foto) und D-I5c (NFC) sind mit dieser Lieferung erledigt. Die Defaults aus Backlog §19.0.2 werden an drei Stellen ersetzt: E-22 (Plakette offline nur mit Termin), E-23 (Offline-Band neutral statt ochre) und E-24 (Icon auf steel statt auf paper).

---

## I5-R0 Gilt zusätzlich für jedes Paket FE-40 bis FE-44
1. `globals.css`, `package.json`, `next.config.*` und `src/middleware.ts` bleiben unverändert (Backlog §19.0.1). Neues wird mit Tailwind-Utilities, vorhandenen Klassen (`karte`, `feld`, `label`, `btn-*`, `btn-halle`, `btn-haupt`, `aktionen-halle`, `band-*`, `text-nutzung*`, `link`) und vorhandenen Komponenten gebaut (`Meldung`, `Leerzustand`, `Unteraufklapper`, `PlaketteGlyph`, `PlaketteLeer`, `Pruefplakette`, `formular`-Bausteine). Nicht im eigenen Paket liegende Komponenten werden nicht geändert (z. B. `KompaktAussagen.tsx`, `Unteraufklapper.tsx`, `MaengelTabelle.tsx`).
2. Vertragstexte (`OFFLINE_TEXTE`, `MANGEL_FOTO_HINWEIS`, `MANGEL_FOTO_TEXTE`, `NFC_*`, `meldung`, `feldfehler`) gelten wörtlich. Eigene Sätze nur aus DS5 „Texte I5“.
3. Hex-Werte nur nach DS5 §5.6 (Manifest und Icon-Routen). Sonst gilt DS §2.4.
4. Status nie nur über Farbe. Offline: keine farbige Plakette (E-22). Keine Wörter „Frist“, „Monate“, „Stufe“, „Quelle“, „GBU“ in den Offline-Ansichten für MA und QR (DS+ §6.34).
5. Halle (MA, QR, Offline, NFC-Knöpfe): Ziele ≥ 48 px, Hauptaktion 56 px, Abstand ≥ 12 px. Büro-Formulare 40 px.
6. Ohne JavaScript bedienbar, wo DS5 nichts anderes sagt. Ausnahmen: Offline-Seite, Web NFC und CSV-Knopf.
7. 320/360 und 1280 px: kein seitenweites horizontales Scrollen.
8. Keine Personennamen in Schnappschuss und Offline-Ansicht. Fotos nie für MA, auf der QR-Seite, offline oder in Mails.

---

## D-I5a PWA und Offline (erledigt)
DS5 Leitsätze 15–16, §5.6, §5.7, §6.45–§6.49, §8.31, E-22–E-25.

### FE-40 PWA-Grundlage und Offline-Seite
**DS5:** §5.6, §5.7, §6.45, §6.46, §6.47, §8.31, E-22–E-25. **Dateien:** wie Backlog (`manifest.ts`, `apple-icon.tsx`, `pwa-icon/[variante]/route.tsx`, `layout.tsx`, `public/sw.js`, `offline/page.tsx`, `OfflineAnsicht.tsx`, `offline-speicher.ts` + Tests).

Arbeitsschritte in dieser Reihenfolge, jeder Schritt einzeln prüfbar:
1. **Icons** (DS5 §5.6): `GLYPH_SVG` als Konstante, zeichengleich mit `src/app/icon.svg`. Drei Varianten über `[variante]` (`192`, `512`, `512-maskable`), unbekannte Variante → 404. `apple-icon.tsx` 180 px ohne Alpha.
2. **Manifest** nach F-89 mit den Werten aus der Tabelle in DS5 §5.6. `icons`: 192 `any`, 512 `any`, 512 `maskable` (jeweils `type: 'image/png'`, `sizes`). Keine `shortcuts`, kein `share_target`, keine `protocol_handlers`, keine `screenshots`.
3. **`layout.tsx`:** `appleWebApp` und `formatDetection` laut Backlog. `viewport.themeColor` bleibt `#44546a`.
4. **Offline-Seite** mit eigener Kopfleiste (E-25), Offline-Band (§6.45), Karten bzw. QR-Ansicht (§6.46), Leerzustände (§6.47). Mit Stubs aus BE-60 zuerst nur die Leerzustände, nach BE-61 die volle Anzeige.
5. `sw.js` und `offline-speicher.ts` laut Backlog. Das ist Technik, dazu gibt es hier keine Gestaltung.

**Abnahme (zusätzlich zum Backlog):**
- `/pwa-icon/192`, `/pwa-icon/512`, `/pwa-icon/512-maskable`, `/apple-icon` liefern 200 mit `image/png` in exakt der angegebenen Pixelgröße (Test liest die PNG-Kopfdaten, Breite und Höhe aus `IHDR`).
- Sichtprüfung maskable in Chrome DevTools › Application › Manifest mit „Show only the minimum safe area for maskable icons“: Die weiße Scheibe liegt vollständig im Kreis, außerhalb ist nur steel zu sehen. Apple-Icon: keine transparenten Pixel (Ecke 0,0 ist steel).
- Manifest: `theme_color` `#44546a`, `background_color` `#f5f3ee`, `display` `standalone`, `lang` `de`, `start_url`/`scope`/`id` `/`. Chrome meldet „installierbar“ (US-72) ohne Manifest-Warnung zu Icons.
- Keine Statusfarbe in den Icon-Dateien (`#a6452f`, `#5b7f3a`, `#c8902e` kommen nicht vor).
- `/offline` enthält keine `OeffentlicheKopfleiste`, keinen `OfflineAbgleich`, keinen Link in der Kopfleiste und kein `<form>`. Einziger `<button>` ist „Erneut laden“ (bzw. „Neu laden“). `robots` noindex, `<title>` „Offline – Readyloop“.
- Das Offline-Band steht als erstes Element im `<main>`, sein `textContent` beginnt mit „Offline – Stand von “ und enthält `OFFLINE_TEXTE.keineAktionen`. Keine Klassen mit `ochre`, `brick` oder `moss` am Band (E-23). Das Icon ist `aria-hidden`.
- Karten offline: Plakette ist `Pruefplakette druck` in einem 56-px-Container (QR: 96 px mit „Termin laut Stand“). Ihr `aria-label` enthält kein Statuswort. Im Markup der Offline-Karten gibt es keine Plakette in Statusfarbe.
- Fixtures mit `offlineAnzeige` (Demo-Geräte, `jetzt` manipuliert):
  - frisch und verwendbar → „Verwendbar laut Stand 08:00 Uhr“, darunter Sichtkontrolle und „Seitdem gemeldete Mängel sind nicht berücksichtigt.“;
  - +12 h 1 min → erste Aussage „?“ mit „Aktueller Stand unbekannt – vor Nutzung Verantwortlichen fragen“, **kein** „Verwendbar“ im `textContent` der Seite, kein eigenes Band;
  - Fälligkeit überschritten → brick-Band „Nicht verwenden“ und Prüfaussage ✕ „Prüfung überfällig seit …“.
- Offline-Prüfnachweis: zu, enthält `OFFLINE_TEXTE.ohneName` und keinen Text „Prüfer:“.
- Leerzustände: „Meine Geräte“ ohne Schnappschuss zeigt `keineDatenMeine` wörtlich. QR ohne Eintrag zeigt `band-unklar` mit `keineDatenQr` wörtlich (`textContent` zeichengleich), keine Plakette und kein Gerätename.
- Graustufen (DevTools › Rendering › Emulate vision deficiency: achromatopsia): Offline-Band, „?“, „✕“ und „✓“ bleiben über Symbol und Text unterscheidbar.
- 320 px: Offline-Band ohne horizontales Scrollen, „Erneut laden“ in voller Breite, Nutzungsband (QR) beginnt oberhalb von 600 px. 1280 px: Seite 40 rem breit, linksbündig wie DS §7.
- Mit JavaScript: Ereignis `online` (DevTools wieder online) → Band zeigt „Verbindung wieder da“ mit Primär „Neu laden“, und die Seite lädt nicht von selbst neu.

### FE-41 Offline-Anbindung, Abmelden, Formulare
**DS5:** §6.48, §6.49, Leitsatz 16. **Dateien:** wie Backlog.

- `AppInstallHinweis`: eigenes `<details>` mit 48-px-Summary (DS5 §6.48), unter den Listen bzw. dem Leerzustand von `/meine-geraete`. Mit JavaScript im Standalone-Modus ausgeblendet.
- Speicher-Hinweis als Fußzeile von `/meine-geraete` (Text DS5 „Texte I5“).
- `formular.tsx`: offline vor dem Absenden oder bei Netzfehler der Action → `state` `{ status: 'fehler', meldung: OFFLINE_TEXTE.keineVerbindung }` (ohne Feldfehler), Anzeige über `ActionMeldung`. `MangelMeldenForm` ergänzt `OFFLINE_TEXTE.gefahr` als zweiten Satz. (`MangelMeldenForm` gehört zu FE-42; Absprache: FE-41 liefert in `formular.tsx` ein Kennzeichen am State, z. B. `offline: true`, und FE-42 setzt den Satz.)

**Abnahme (zusätzlich zum Backlog):**
- Install-Hinweis ist ohne `open`, die Summary ist ≥ 48 px hoch und enthält den Text „Als App auf dem Startbildschirm“. Inhalt: zwei Überschriften „Android (Chrome)“ und „iPhone (Safari)“ mit je einer `<ol>` aus zwei Schritten sowie der iPhone-Satz zur neuen Anmeldung. Kein `beforeinstallprompt`-Listener im Code.
- Im installierten Modus (DevTools › Application › Manifest „Install“ oder `display-mode` emuliert) fehlt der Hinweis. Der Speicher-Hinweis bleibt.
- „Mangel melden“ offline (DevTools offline, Seite vorher geladen): Fehlermeldung mit `role="alert"`, Text `verbindungUnterbrochen` und `gefahr`, Beschreibung, Schwere und gewählte Fotos bleiben erhalten, es wird kein Mangel angelegt. Mobil (360 px) ist die Meldung über der festen Leiste sichtbar.
- „Gerät übernehmen“ und „Zurückgeben“ offline: dieselbe Meldung in `text` 16 am Ort der Aktion, keine Fehlerseite.
- Büro-Formular offline (z. B. Mangel erfassen): dieselbe Meldung ohne Gefahrensatz.

---

## D-I5b Foto zum Mangel (erledigt)
DS5 §6.50–§6.53, §6.14 Ergänzung, E-26, E-28.

### FE-42 Foto beim Melden und Erfassen
**DS5:** §6.50, E-28. **Dateien:** wie Backlog (`FotoAuswahl.tsx`, `bild-verkleinern.ts` + Test, `MangelMeldenForm.tsx`, `MangelForm.tsx`).

Arbeitsschritte:
1. `bild-verkleinern.ts` mit reinen Teilen (Zielgröße, Qualitätsstufen) und Tests.
2. `FotoAuswahl` zuerst ohne JavaScript-Teil (natives Feld, Label, Hinweis, Grenzen), eingebaut in beide Formulare an der Stelle aus DS5 §6.50.
3. Dann der JavaScript-Teil: Label-Knopf, Liste, Miniaturen, Entfernen, Verarbeitung, Fehlerzeilen, `DataTransfer`.
4. Erfolgsmeldung: Warnung bei `nichtGespeichert`.

**Abnahme (zusätzlich zum Backlog):**
- Ohne JavaScript: natives Dateifeld sichtbar mit `accept="image/jpeg,image/png,image/webp"`, `multiple`, **ohne** `capture`. Label „Fotos (optional, bis 3)“, `MANGEL_FOTO_HINWEIS` wörtlich als Hilfetext, verbunden per `aria-describedby`.
- Mit JavaScript, MA (Chrome Android-Emulation, 360 px):
  - Knopf „Foto hinzufügen“ ≥ 48 px, Icon `Camera` mit Text, Fokusring bei Tastaturbedienung sichtbar.
  - Zwei Fotos nacheinander hinzufügen → zwei Miniaturen 72 × 72 (Radius 4, nicht rund), Zähler „2 von 3“, und das Feld enthält zwei Dateien `foto-1.jpg`, `foto-2.jpg`.
  - „Entfernen“ ≥ 48 × 72 px; danach eine Miniatur, Zähler „1 von 3“, Fokus auf dem nächsten Ziel.
  - Beim dritten Foto verschwindet der Knopf und es steht „3 von 3 · Mehr sind nicht möglich.“ Vier auf einmal gewählt → drei übernommen plus Zeile „Höchstens 3 Fotos.“
- Während der Verarbeitung: gestrichelte Platzhalterkachel mit drehender Glyph-Plakette, „Foto wird vorbereitet …“ in einer `aria-live`-Zeile, „Mangel melden“ ist `disabled`.
- Eine Datei, die sich nicht dekodieren lässt (z. B. HEIC in Chrome Desktop): keine Miniatur, Fehlerzeile mit Dateiname (Mono) und `MANGEL_FOTO_TEXTE.heic` wörtlich. Die übrigen Fotos bleiben.
- Serverfehler `fotos` (z. B. PDF ohne JavaScript): Feldfehler unter dem Feld. Mit einem zweiten Fehler nennt die Fehlerübersicht „Fotos“.
- Der Abstandhalter über der festen Leiste bleibt. Bei 3 Miniaturen und einer Fehlerzeile ist bei 360 × 640 nichts davon von der Leiste verdeckt, wenn ganz nach unten gescrollt ist.
- Gespeicherte Meldung mit `nichtGespeichert` (Demo-Attrappe aus BE-63) → Meldung `art="warnung"`, nicht `erfolg`.
- Büro (`/maengel/neu`, 1280 px): dieselbe Komponente mit 40-px-Knöpfen, Label in `klein`.
- Objekt-URLs: Nach Entfernen und Verlassen der Seite gibt es keine offenen `blob:`-URLs (Test mit Attrappe von `URL.revokeObjectURL` oder Sichtprüfung in DevTools › Memory).

### FE-43 Fotos in der Mangelakte
**DS5:** §6.51, §6.52, §6.53, §6.14 Ergänzung, E-26, E-28. **Dateien:** wie Backlog (`maengel/[id]/page.tsx`, `MangelFotos.tsx`, `MangelFotoNachreichenForm.tsx`, `MangelFotoEntfernenForm.tsx`, `VerlaufListe.tsx`).

**Abnahme (zusätzlich zum Backlog):**
- Demo-Mangel mit Demo-Foto (VER Lager): Block „Fotos (1)“ zwischen Beschreibung und Geräteverweis. Miniatur 96 × 96 als Link auf `/api/maengel/fotos/{id}` mit `target="_blank"`, `rel="noopener"`, `alt` „Foto 1 zum Mangel“, `loading="lazy"` und `sr-only` „(öffnet in neuem Fenster)“. Bildunterschrift „Foto 1“, Datum in Mono, Name sichtbar.
- Als PRF (mit Zuweisung): Galerie sichtbar, **kein** Name in der Bildunterschrift, keine Disclosures.
- Mangel ohne Fotos: kein Block „Fotos“ im HTML.
- „Foto nachreichen“ in der Aktionsspalte nach „Behebung eintragen“, Zusammenfassung „Noch 2 von 3 möglich“, Knopf „Fotos hochladen“. Ohne JavaScript bedienbar (natives Feld). Erfolg zeigt den Text der Action, die Galerie wächst. Bei `behoben` oder 3 Fotos fehlt die Disclosure.
- ADM: Disclosure „Foto entfernen“ unter der Galerie, auch bei behobenem Mangel. Bei 2 Fotos Radios ohne Vorauswahl mit Miniatur 48. Grund leer → Feldfehler mit `entfernenGrund` wörtlich. Checkbox fehlt → Schema-Text wörtlich. Knopf `btn-gefaehrlich`, kein `<dialog>`.
- Nach dem Entfernen: Kachel gestrichelt mit `ImageOff`, kein Link, Bildunterschrift „entfernt“. Darunter „Foto 1 entfernt am {Datum} – {Grund}“ und für ADM/SIF/VER „(von {Name})“. Die Bild-URL liefert 404 (Backlog).
- SIF und VER sehen kein „Foto entfernen“.
- Geräteverlauf (`VerlaufListe`): drei neue Texte nach DS5 §6.14 mit Punkt in steel-400. „(schreibgeschützt)“ nur bei `schreibgeschuetzt: true`.
- 360 px: drei Fotos brechen in 2 + 1 um, kein horizontales Scrollen, und die Bildunterschriften überlappen nicht.

---

## D-I5c NFC (erledigt)
DS5 §6.54, §6.55, §8.16 Ergänzung, E-27.

### FE-44 NFC
**DS5:** §6.54, §6.55, §8.16 Ergänzung, E-27. **Dateien:** wie Backlog (`NfcAufkleber.tsx`, `nfc-web.ts` + Test, `NfcListe.tsx`, `NutzungAbschnitt.tsx`, `EtikettErneuernForm.tsx`, `etiketten/page.tsx`).

Arbeitsschritte:
1. `EtikettErneuernForm`: Absatz `NFC_ERNEUERN_HINWEIS`.
2. `/etiketten`: Disclosure „NFC-Aufkleber“ mit `NfcListe`.
3. `NutzungAbschnitt`: `NfcAufkleber` an der Stelle aus §6.54, zuerst nur die Fassung ohne Web NFC.
4. `nfc-web.ts` mit Attrappe, danach Aktionen, Warten und Ergebnisse.

**Abnahme (zusätzlich zum Backlog):**
- Akte (Desktop-Chrome, VER Lager): Unter „Etikett drucken“ steht „NFC-Aufkleber“ mit `NFC_OHNE_WEB_NFC` wörtlich und dem stillen Link „Zur URL-Liste“ → `/etiketten?geraet={id}`. Danach folgt „Aufkleber erneuern“ (die Reihenfolge im DOM wird geprüft). Ausgemustertes Gerät (L-008) und PRF: kein NFC-Teil.
- Mit `NDEFReader`-Attrappe (Test oder Komponententest):
  - Disclosure „NFC-Aufkleber beschreiben“ mit Checkbox „Danach schreibschützen (nicht mehr änderbar)“ (vorbelegt `checked`) samt Warnsatz per `aria-describedby`, Primär „Aufkleber beschreiben“ 48 px.
  - Sekundär „Aufkleber prüfen“ 48 px mit Icon `Nfc`.
  - Im Demo-Modus Hinweis „Demo: Die Adresse zeigt auf {Origin}; …“ in der Disclosure.
- Warten: Fläche mit „Aufkleber an die Rückseite des Handys halten.“, `role="status"`, Fokus darauf, Knopf „Abbrechen“ 48 px. Abbrechen → Hinweis „Abgebrochen. Der Aufkleber wurde nicht beschrieben.“, kein Aufruf von `nfcBeschrieben`.
- Prüfen mit den vier Attrappen-Ergebnissen: `passt` Erfolg, `alte_adresse` und `fremd` Warnung mit „Gelesen: …“ als Text (kein `<a>`), `leer` Hinweis und Disclosure „beschreiben“ offen. Der fette Satz ist jeweils `NFC_PRUEF_TEXT[…]` wörtlich.
- Beschreiben erfolgreich (Attrappe liest dieselbe URL zurück) → genau ein Aufruf `nfcBeschrieben` mit `schreibgeschuetzt` `'1'` bzw. `'0'`, Erfolgsmeldung = Text der Action. Kontroll-Lesen mit anderer URL → Fehler „Der Aufkleber zeigt nicht die richtige Adresse.“ ohne Action-Aufruf. 30-s-Zeitgrenze (Fake-Timer) → Fehler „Kein Aufkleber erkannt.“
- `/etiketten`: Disclosure „NFC-Aufkleber“ zwischen Druckhinweis und Vorschau, geschlossen, im Container mit `print:hidden`. Darin `NFC_BESTELLHINWEIS` als `<ul>` mit 6 Punkten und der Knopf „URL-Liste für NFC herunterladen (CSV)“ mit `Download`. Ohne JavaScript steht „… (benötigt JavaScript)“ statt des Knopfs. Nach dem Klick: Download `nfc-urls-{heute}.csv` und Meldung „Heruntergeladen: …“.
- Längenhinweis: Fixture mit einer URL über 144 Byte → Warnung „Für diese Adresse Aufkleber mit NTAG215 oder größer bestellen.“ Bei Demo-URLs nicht vorhanden.
- Druckvorschau `/etiketten`: kein NFC-Teil (Backlog).
- `EtikettErneuernForm`: Die Warnung enthält `NFC_ERNEUERN_HINWEIS` wörtlich als eigenen Absatz.
- 360 px: NFC-Knöpfe in voller Breite, Wartefläche ohne horizontales Scrollen.

---

## Reihenfolge und Parallelität (Gestaltungssicht)
Wie Backlog §19.0.3. FE-40, FE-42 und FE-44 haben keine gemeinsamen Dateien und können parallel laufen. Berührungspunkt zwischen FE-41 und FE-42 ist der Gefahrensatz bei Offline in `MangelMeldenForm` (siehe FE-41): Wer zuerst fertig ist, lässt eine Zeile `// FE-41/FE-42: OFFLINE_TEXTE.gefahr` im Code, die zweite Seite setzt sie um. QA-9 prüft zusätzlich die Abnahmepunkte dieser Datei, soweit sie ohne Gerät prüfbar sind. Echte Geräte (Android NFC, iPhone-Installation) kommen in G-5c.
