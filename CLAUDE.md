# Readyloop – Arbeitsweise mit dem Agententeam

Readyloop: B2B-Software, damit Mittelständler keine Prüffrist für Arbeitsmittel verpassen und Nachweise vorzeigen können.
Fachlicher Kontext: `docs/context/projektstand.md`. Anforderungen: `docs/requirements.md`. Backlog: `docs/backlog.md`.

## Team (`.claude/agents/`)
| Agent | Aufgabe | Tools |
|---|---|---|
| researcher | Recht, Prüfpflichten, Wettbewerb → `docs/research/` | Read, Grep, Glob, WebSearch, WebFetch, Write |
| requirements-engineer | Anforderungen, Rechte-Matrix, Backlog → `docs/` | Read, Grep, Glob, Write, Edit |
| backend-dev | Schema, RLS, Domäne, Server, API | Read, Write, Edit, Bash, Grep, Glob |
| designer | Designsystem, UI-Recherche, Skill-Empfehlung → `docs/design/` | Read, Grep, Glob, WebSearch, WebFetch, Write |
| frontend-dev | Seiten, Komponenten, Styles nach Designsystem (Skill: frontend-design) | Read, Write, Edit, Bash, Grep, Glob |
| test-runner | Typecheck, Lint, Tests, Build (nur lesend) | Read, Grep, Glob, Bash |
| code-reviewer | Review (nur lesend) | Read, Grep, Glob, Bash |

## Ablauf je Runde
1. researcher, wenn fachliche Fragen offen sind.
2. requirements-engineer aktualisiert `docs/requirements.md` und `docs/backlog.md`.
3. designer legt bei UI-Arbeit Designsystem und Pakete in `docs/design/` fest.
4. backend-dev und frontend-dev arbeiten Pakete ab; parallel nur, wenn die Pakete keine gemeinsamen Dateien haben.
5. test-runner → Fehler zurück an den zuständigen Entwickler.
6. code-reviewer → blockierende Befunde zurück an den Entwickler.
7. Commit erst, wenn test-runner grün und keine blockierenden Befunde offen sind.

## Modell und Aufwand (tokenschonend)
Standard je Agent steht im Kopf der Datei in `.claude/agents/` (`model`, `effort`). Wer einen Agenten startet, darf das je Aufgabe überschreiben (Parameter `model`), nie nach oben „zur Sicherheit“.

| Agent | Standard | Hochstufen auf Opus nur bei |
|---|---|---|
| test-runner | haiku, low | nie (führt Befehle aus, meldet Fehler) |
| researcher | sonnet, medium | widersprüchlicher Rechtslage, neuer Verbindlichkeitsstufe A/B |
| requirements-engineer | sonnet, medium | Umbau von Datenmodell oder Rechte-Matrix |
| designer | sonnet, medium | neuem Designsystem von Grund auf |
| frontend-dev | sonnet, medium | schwer reproduzierbaren Browser-Fehlern |
| backend-dev | sonnet, medium | RLS-Policies, Migrationen mit Altdaten, Auth/Mandantentrennung, schwierigen Bugs |
| code-reviewer | opus, high | – (Nachprüfung eines kleinen Fixes: sonnet, medium) |

Arbeitsregeln gegen Tokenverbrauch:
- `docs/backlog.md` und `docs/requirements.md` sind sehr lang. Nie ganz lesen: per `grep -n` die Paket-ID oder F-/Q-Nummer suchen und nur diesen Abschnitt lesen.
- Pakete bündeln, wenn sie dieselben Dateien berühren; ein Agent je Paketgruppe statt je Paket.
- Tests: nach einem Fehler nur die betroffenen Testdateien neu laufen lassen, die ganze Suite einmal am Ende. Datenbank-Tests (`RL_TEST_PG`) nur bei Änderungen unter `supabase/`.
- Browser-Abnahme (Playwright, Screenshots) nur bei neuer oder geänderter Oberfläche, nicht bei reinen Backend-Paketen.
- Review: ein code-reviewer je Inkrement oder bei Änderungen an Rechten, Auth, Migrationen, Datei-Upload. Reine Text- oder Stilkorrekturen brauchen keinen. Die Nachprüfung beschränkt sich auf `git diff` der Fixes.
- Berichte kurz halten (10 bis 12 Zeilen), keine Wiederholung des Auftrags.

## Nicht verhandelbar
- Fristen nur aus freigegebenen Katalogeinträgen. Ohne Eintrag: „Frist über GBU festlegen“. Nie raten.
- Jede Frist zeigt in den Büro-Ansichten Quelle und Stufe (A–D). Mitarbeiter-Ansicht und QR-Seite dürfen ein reines „geprüft bis“ zeigen (Entscheidung Max, 25.11.2026).
- RLS auf allen Tabellen mit Betriebsbezug.
- KI nur serverseitig hinter Adapter, ohne Personennamen.
- Katalogeinträge im Repo sind Entwürfe, bis ein Sicherheitsingenieur sie freigibt.

- UI folgt `docs/design/corporate-design.md`; die Prüfplakette ist das Erkennungszeichen.

## Befehle
`npm run dev` · `npm run typecheck` · `npm run lint` · `npm test` · `npm run build`
