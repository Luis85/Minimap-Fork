---
stage: verify
resolved_from: ready-for-agent
---

# 223: Eine kurz abgerissene Antwort endet nicht mehr mit „Ausgang unbekannt“

**What to build:** Reißt die Antwort des Modells mitten im Text ab und die CLI setzt sie selbst fort, endet der Lauf im Chat als erledigt und zeigt seine Antwort.

**Type:** bug

**Status:** resolved

Meldung: FB-026 · Verwandt: 55 (Chat nach einem Abriss fortsetzen), 54 (Versand bei Abriss), 207 (Nachricht doppelt im Verlauf)

## Was passiert

Der Nutzer am 26.12.2026: „ist alles angekommen? ich sehe nur einen roten satz „Outcome unknown““. Der Auftrag war da schon vollständig ausgeführt, samt Antwort. Am Handy stand die Antwort vollständig da, darunter aber der rote Satz.

## Was passieren sollte

Unter der vollständigen Antwort steht kein Fehler. Nur wenn der Ausgang wirklich offen ist, steht das da, mit einem Satz, was man tun kann.

**Nutzen:** Man schickt einen erledigten Auftrag nicht aus Unsicherheit ein zweites Mal.

## Schritte zum Nachstellen

Am Gerät nicht gezielt auszulösen, es hängt an einem Abriss zum Anbieter. Im Test:

1. Der Leser bekommt den Beginn eines Werkzeugaufrufs (`content_block_start`), aber nie den ganzen Aufruf.
2. Danach folgen eine neue Nachricht mit einem anderen Werkzeugaufruf samt Ergebnis, eine Textantwort und ein erfolgreiches `result`.
3. Heute zu erwarten: `connection-lost`. Richtig wäre: `completed`.

## Ursache

**Belegt** (nur gelesen, Code und Protokoll des Laufs):

- Der Satz ist `ending.unknown` in den Texten der Handyseite. Er erscheint, wenn der Rechner den Lauf als `connection-lost` beendet (`native-session.ts`, `native-state.ts`).
- Im betroffenen Lauf riss die Verbindung zum Anbieter um 20:21:52 Uhr ab (ECONNRESET), die CLI versuchte es selbst erneut. Um 20:21:57 Uhr brach eine Antwort nach der Überlegung ab, und die CLI ließ sie fortsetzen. Um 20:22:08 Uhr stand die fertige Antwort im Protokoll.
- Die App lief dabei ohne Neustart durch.
- `use` in `activities.ts` merkt sich einen Werkzeugaufruf schon bei seinem Beginn. Kommt er nie vollständig, bleibt der Eintrag offen. `settle` gibt am Ende für jeden offenen Eintrag eines sonst erfolgreichen Laufs `false` zurück, und `output.ts` macht daraus `connection-lost`.

**Vermutet:** Die abgebrochene Antwort hatte gerade einen Werkzeugaufruf begonnen. Das passt zum Ablauf, der Strom selbst ist aber nicht aufgezeichnet. Ein Bildschirmfoto von 20:23 Uhr zeigt die Antwort vollständig, während die nächste Nachricht gesendet wird. Laut Nutzer stand sie schon da, als der rote Satz erschien. Falsch ist also nur die Wertung am Ende des Laufs; der Text kam an.

## Abnahmekriterien

- [x] Der Ablauf aus „Schritte zum Nachstellen“ endet als `completed`, und die Antwort steht einmal im Verlauf. Der Test schlägt vor der Änderung fehl.
  - Prüfung: critical · Unit-Test (`output.test.ts`)
- [x] Ein vollständig gemeldeter Werkzeugaufruf ohne Ergebnis gilt weiter als offener Ausgang.
  - Prüfung: critical · Unit-Test
- [x] Abgebrochener und fortgesetzter Text stehen nicht doppelt im Verlauf.
  - Prüfung: standard · Unit-Test
- [x] Endet ein Lauf wirklich mit offenem Ausgang, bleibt der bis dahin empfangene Text am Handy stehen. Neben der Meldung steht, dass der Auftrag ausgeführt sein kann und die nächste Nachricht den Chat fortsetzt.
  - Prüfung: standard · Komponententest · manual
- [x] Der Grund, aus dem der Leser einen Lauf verwirft, steht ohne Inhalte im Protokoll der App.
  - Prüfung: review · Unit-Test

## Comments

- 26.12.2026, Feedback: Liegt die Ursache an einer anderen Stelle des Lesers, gelten die Kriterien trotzdem; das letzte macht den nächsten Fall belegbar.
- 26.12.2026, Umsetzung: gebaut, noch nicht gepusht. Die Ursache aus „Ursache“ ist im Test nachgestellt; `output-abort.test.ts` scheiterte vorher in 16 von 17 Fällen und besteht jetzt.
  - Ein nur begonnener Werkzeugaufruf zählt am Ende nicht mehr: Die CLI führt erst den vollständigen aus. Ein vollständiger ohne Ergebnis lässt den Ausgang weiter offen.
  - Dazu ein zweiter Fehler derselben Art: Nach einem Abriss mitten im Text stand die neue Antwort doppelt im Verlauf (`stream-text.ts`). Beginnt sie von vorn, erscheint sie jetzt einmal; setzt sie fort, schließt sie an. Beginnt sie anders, bleibt der abgerissene Anfang davor stehen, denn gezeigter Text lässt sich nicht zurücknehmen.
  - Am Handy steht unter „Ausgang unbekannt“: „Der Auftrag kann trotzdem ausgeführt sein. Die nächste Nachricht setzt den Chat fort.“ Den zweiten Satz gibt es nur, wo man schreiben kann. Bilder bei 390 und 320 px angesehen, auch Englisch.
  - Im Protokoll der App steht `claude-native.discarded` mit einem Grund aus einer festen Liste, dazu Session und Lauf, keine Inhalte.
  - Nicht belegt: der Strom des gemeldeten Laufs selbst. Kommt es wieder vor, nennt das Protokoll den Grund.
- 26.12.2026, Umsetzung: `Entwurf grün` für `5bb0b050ff` ([Lauf 52001255580](https://github.com/MichaelKayos/Minimap/actions/runs/52001255580)), mit den betroffenen E2E-Tests. In der Prüfspalte. Der Strom des gemeldeten Laufs selbst ist nicht belegt.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 58 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.
