---
stage: verify
---

# 221: Der Kontextknopf zeigt Kontingent, Kontextfenster und Angaben zur Session

**What to build:** Ein Tipp auf den Kontextknopf im Kopf des Chats öffnet ein Fenster: zuerst das Kontingent des Kontos und das Kontextfenster, darunter Verbrauch und Umgebung der Session.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-023 (erwarteter Inhalt fehlt), FB-024 (Fenster) · Verwandt: 60 (Kontextanzeige), 124 (wecken), mehrere-konten/09 (Kontingent je Konto), 134 (Chat nach dem Zielbild, Ansicht C8 „Mehr zum Chat“), 204 (umbenennen)

## Anlass

Der Nutzer am 26.12.2026: „der context button ist ein no-op, ausserdem soll er ein modal öffnen der mir session stats und umgebungsinformationen liefert“. Auf Rückfrage: „der button öffnet etwas, ich meine aber den inhalt. ich habe den button so verstanden, dass er mir meine quota/context window anzeigt“.

**Nutzen:** Man sieht unterwegs auf einen Blick, ob das Kontingent für den nächsten Auftrag reicht und wie es um den Chat steht: ob er bald an seine Grenze kommt, was er kostet und in welchem Ordner er schreibt.

## Befund

**Belegt** (nur gelesen; der laufende Stand `1fef366408` hat denselben Knopf):

- Der Tipp tauscht heute das Eingabefeld am unteren Rand gegen eine Zeile mit Zahlen und die Knöpfe „Schließen“, „Umbenennen“, Wecken und Archivieren (`SessionView.vue`, `ContextDock.vue`). Am Knopf selbst ändert sich sichtbar nichts.
- Ein Komponententest öffnet dieses Feld erfolgreich (`Context.test.ts`). Eine Stelle, an der der Tipp ganz ins Leere geht, war im Code nicht zu finden.
- Ans Handy gehen heute nur belegte Token, Grenze und Füllstand (`remoteContext`). Am Rechner liegen dazu Modell und Berechtigung des letzten Laufs und je Lauf der Verbrauch in Token, manchmal mit Kosten (`native-session.ts`).
- Das angenommene Zielbild sieht für Kontext, Umbenennen, Wecken und Archivieren schon ein Blatt vor (C8).

- Das Kontingent kennt der Rechner schon je Konto (`src/main/providers/quota.ts`, `src/shared/provider-quota.ts`): je Zeitfenster Länge, verbrauchte Prozent, Zeitpunkt des Zurücksetzens und der Meldung. Es gibt Quellen für Claude und Codex; ein Zugang über die API hat keine Fenster.
- Ein Abruf bei Claude startet kurz die CLI, ohne Nachricht an das Modell, und darf bis zu 15 s dauern. Der Dienst hält das Ergebnis 5 Minuten vor und liest nach dem Ende eines Laufs neu, wenn der Stand älter als eine Minute ist.
- Ans Handy geht vom Kontingent nichts, nur der Zeitpunkt, bis zu dem ein Limit gilt (`limitUntil` in `rows.ts`).

## Inhalt des Fensters

| Abschnitt | Angaben |
| --- | --- |
| Kontingent | je Zeitfenster (etwa 5 Stunden, wöchentlich) verbrauchte Prozent, Zeitpunkt des Zurücksetzens, Alter der Meldung; erreichtes Limit |
| Kontext | belegt, Grenze, Prozent, ob der Wert aktuell ist |
| Verbrauch | Token ein und aus, Kosten soweit gemeldet, Zahl der Aufträge, Laufzeit |
| Womit | Anbieter, Modell, Aufwand, Berechtigung samt „Alles erlauben“ |
| Wo | Projekt, Branch, Hauptordner oder eigener Worktree, verknüpfter Pull Request |
| Aktionen | Umbenennen, bei Änderung wecken, Archivieren wie bisher |

## Abnahmekriterien

- [x] Kontingent und Kontextfenster stehen ganz oben und sind bei 390 × 844 px ohne Rollen zu sehen.
  - Prüfung: review · Bilder der Handyseite · manual
- [x] Das Kontingent gehört zu dem Konto, mit dem dieser Chat läuft. Es gibt keine Summe über Konten.
  - Prüfung: critical · Unit-Test mit zwei Konten
- [x] Das Fenster öffnet sofort mit dem letzten bekannten Stand und dessen Alter. Ein neuer Abruf läuft im Hintergrund über den vorhandenen Zwischenspeicher; scheitert er, bleibt der alte Stand mit Alter stehen.
  - Prüfung: standard · Unit- und Komponententest mit langsamer und fehlender Antwort
- [x] Ohne Kontingent (Zugang über die API, lokales Modell, Anbieter ohne Angabe) steht dort ein kurzer Satz statt eines leeren Balkens oder einer 0.
  - Prüfung: standard · Komponententest
- [ ] Jeder Tipp auf den Knopf öffnet das Fenster, auch während der Agent arbeitet und bei offener Tastatur. Ein Finger, der dabei leicht verrutscht, zählt noch als Tipp.
  - Prüfung: standard · Komponententest, dazu am iPhone · manual
- [ ] Das Fenster nennt die Angaben der Tabelle. Was niemand gemeldet hat, steht als „unbekannt“ da, nie als 0.
  - Prüfung: standard · Unit- und Komponententest · manual
- [x] Die Zahlen stimmen mit der Anzeige am Rechner überein.
  - Prüfung: standard · Unit-Test
- [x] Weder Pfade des Rechners noch Kontonamen, E-Mail-Adressen oder Zugangsdaten gehen ans Handy.
  - Prüfung: critical · Unit-Test am Vertrag
- [x] Umbenennen, Wecken und Archivieren gehen weiter, mit denselben Rechten und derselben Rückfrage.
  - Prüfung: critical · vorhandene Tests
- [x] Schließen geht mit Knopf, Tipp daneben und „Zurück“. Danach stehen Leseposition und angefangener Text unverändert da, und der Fokus liegt wieder auf dem Knopf.
  - Prüfung: standard · Komponententest · manual
- [x] Bei 390 und 320 px passt alles, bei wenig Höhe rollt der Inhalt; Ziele messen mindestens 44 px.
  - Prüfung: review · Bilder der Handyseite · manual

## Comments

- 26.12.2026, Feedback: Annahmen: Mit „Umgebungsinformationen“ sind Projekt, Branch, Ordnerart und Modell gemeint, nicht der Zustand des Rechners. Das Fenster ist das Blatt „Mehr zum Chat“ aus dem Zielbild, damit nicht zwei ähnliche entstehen.
- 26.12.2026, Feedback: Der Nutzer hat klargestellt, dass der Knopf funktioniert; die Prüfung am Gerät auf einen verschluckten Tipp entfällt. Annahme: Beide Meldungen meinen dasselbe Fenster, Kontingent und Kontext stehen vorn.
- 26.12.2026, Feedback: Bei fremden Sessions und Terminals fehlen viele Angaben; dort genügt, was bekannt ist.
- 26.12.2026, Projektleitung: angenommen. Ein Blatt für 221 und „Mehr zum Chat“ aus 134; 221 baut es, 134 übernimmt es.
- 26.12.2026, Umsetzung: Gebaut, wartet auf die CI.
  - Der Rechner antwortet auf zwei neue Leseadressen: `/about-at-once/` mit dem Bekannten, `/about/` nach dem Lesen über den vorhandenen Zwischenspeicher (`src/main/remote-control/about.ts`, Vertrag `src/shared/remote/about.ts`). Chats mit eigener Anmeldung (Codex) zeigen nur, was sie selbst gemeldet haben, nie das Kontingent der CLI.
  - Das Blatt (`ChatSheet.vue` auf `BottomSheet.vue`) ist für 134 wiederverwendbar. Es liegt über der Ansicht; Eingabefeld und Leseposition bleiben eingehängt. Umbenennen, Wecken und die Rückfrage zum Archivieren nehmen im selben Blatt den Platz der Angaben ein. `ContextDock.vue` entfällt.
  - Der Knopf steht jetzt bei jeder Session. Bei fremden Sessions und Terminals entfallen Zeilen ohne Wert, bei nativen Chats steht dort „unbekannt“.
  - Gemessen in Chromium und WebKit bei 390 × 844, 320 × 568 und 844 × 390, deutsch und englisch: Kontingent und Kontext enden bei 390 × 844 auf Höhe 410 und damit ohne Rollen im Bild, kein Ziel unter 44 px, nichts ragt hinaus. Tipp daneben und „Zurück“ lassen den angefangenen Text stehen und geben den Fokus an den Knopf zurück.
  - Die Knöpfe zum Umbenennen, Wecken und Archivieren stehen am Ende des Blatts; bei 390 × 844 rollt man dafür 115 px.
  - Offen: am iPhone der leicht verrutschte Tipp und die offene Tastatur.
- 26.12.2026, Umsetzung: `Entwurf grün` für `29f6bc5990` ([Lauf 52006234585](https://github.com/MichaelKayos/Minimap/actions/runs/52006234585)), mit den betroffenen E2E-Tests; läuft beim Nutzer. In der Prüfspalte. Offen:
  - Der verknüpfte Pull Request aus der Tabelle fehlt im Blatt. Projekt, Branch und Art des Ordners stehen da.
  - Am iPhone nicht geprüft: der leicht verrutschte Tipp und die offene Tastatur.
