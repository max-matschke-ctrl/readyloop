// BE-33 (I4a, F-57): eingebaute Beispieldatei für den Demo-Modus („Beispieldatei verwenden“).
// Typische Fälle einer Excel-Inventarliste; Namen in „Verantwortlicher“ sind fiktiv (Testfall für die
// Namensentfernung in I4b) und werden in I4a nie übernommen (Spalte ohne Zielfeld).
// Zeilennummern wie in Excel (Kopf = Zeile 1). Erwartung für VER Lager mit Vorgabe Bereich Lager, ohne Kategorie-Vorgabe:
//  2 bereit       Leiter, Datum (Katalog-Prüfart „Wiederkehrende Prüfung“)
//  3 bereit       Feuerlöscher, Kategorie-Synonym „ortsfest“
//  4 Fehler       Inventarnummer L-003 gibt es im Betrieb schon
//  5 bereit       Lastaufnahmemittel (zwei Prüfarten), Bereich leer → Vorgabe; „Datum gilt für: Wiederkehrende Prüfung“
//  6 Fehler       Inventarnummer doppelt in der Datei (Verweis auf Zeile 5)
//  7 Fehler       Bezeichnung fehlt
//  8 Fehler       Datum in der Zukunft
//  9 Warnung      „03/2025“ (nur Monat) und Gerätegruppe nicht erkannt → Sonstiges
// 10 Fehler       Bereich „Halle 9“ gibt es nicht
// 11 Warnung      Seriennummer schon vorhanden (L-001)
// 12 Fehler       Kategorie fehlt (keine Spalte, keine Vorgabe)
// 13 Fehler (VER) Bereich Produktion gehört nicht zu den Bereichen von VER Lager; ADM: bereit
// 14 Warnung      „ca. 2023“ → Prüfdatum unbekannt
// 15 bereit       ohne Gerätegruppe → Sonstiges mit Prüfart „Wiederkehrende Prüfung“ (Default)

export const BEISPIEL_DATEINAME = 'beispiel-inventar.csv';

export const BEISPIEL_CSV = [
  'Inv.-Nr.;Bezeichnung;Hersteller;Fabriknummer;Bereich;Kategorie;Gerätegruppe;geprüft am;Prüfintervall;Verantwortlicher',
  'L-100;Stehleiter 5 Stufen;Zarges;Z-5521;Lager;mobil;Leiter;12.03.2026;12;Erika Musterfrau',
  'L-101;Feuerlöscher Rampe 2;Gloria;GL-88731;Lager;ortsfest;Feuerlöscher;2025-11-20;24;Erika Musterfrau',
  'L-003;Palettenregal Reihe A (Altliste);SSI Schäfer;;Lager;fest;Regal;;12;Max Mustermann',
  'L-102;Anschlagkette 4-Strang;RUD;;;wechselnd;Lastaufnahmemittel;12.03.2026;12;Max Mustermann',
  'L-102;"Anschlagkette 4-Strang, Ersatz";RUD;;Lager;wechselnd;Lastaufnahmemittel;;12;Max Mustermann',
  'L-103;;Würth;;Lager;PSA;;;;Erika Musterfrau',
  'L-104;Hubwagen Handbetrieb;Jungheinrich;;Lager;Pool;Flurförderzeug;31.12.2099;12;Max Mustermann',
  'L-105;Akku-Schrauber;Makita;;Lager;ortsveränderlich;Elektrogerät;03/2025;6;Erika Musterfrau',
  'L-106;Werkbank mit Schraubstock;;;Halle 9;fest;;;;Max Mustermann',
  'L-107;Gabelstapler Ersatzgerät;Linde;H2X392W01234;Lager;wechselnd;Flurförderzeug;2026-06-30;12;Max Mustermann',
  'L-108;Sicherheitsschrank Gefahrstoffe;Düperthal;;Lager;;;;;Erika Musterfrau',
  'P-100;Säulenbohrmaschine;Alzmetall;;Produktion;ortsfest;;;;Max Mustermann',
  'L-109;Tritt 2 Stufen;Hailo;;Lager;persönlich;Leiter;ca. 2023;;Erika Musterfrau',
  'L-110;Rollcontainer;Kaiser+Kraft;;Lager;mobil;;;;Max Mustermann',
  '',
].join('\r\n');
