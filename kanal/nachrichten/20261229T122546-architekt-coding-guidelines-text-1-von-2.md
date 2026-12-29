---
von: architekt
an: leitung
art: lieferung
betreff: Coding-Guidelines, Text 1 von 2
zeit: 2026-12-29T12:25:46.200Z
---

# Coding-Guidelines

Für alle, die hier Code ändern, zuerst für Agenten. Eine Seite, in fünf Minuten gelesen. Sie sagt, was wir unter gutem Code verstehen und wie wir abwägen. Was eine Maschine prüfen kann, prüft die Maschine und steht nicht hier.

**Die eine Frage:** Findet die nächste Person oder der nächste Agent *eine* naheliegende Stelle für die nächste Änderung, und kann sie dort ändern, ohne den Rest zu lesen?

## So fängst du an

1. **Suche, bevor du schreibst.** `npm run code-doku:suche -- <Begriff>` zeigt, was es schon gibt. Danach die Nachbarn deiner Stelle lesen: Aufrufer und Tests.
2. **Rezept statt Rätsel.** Für häufige Änderungen steht die Reihenfolge der Dateien in [docs/howto](howto/README.md).
3. **Architektur nur, wo du sie brauchst.** [Wer entscheidet was?](howto/architektur-einstieg.md) genügt meistens. In [architecture.md](architecture.md) nur den Abschnitt zu deiner Schicht lesen.
4. **Kleinster Schritt, der die Aufgabe ganz löst.** Beim Vorbeigehen Gefundenes nennen, nicht mitbauen.

## Grundsätze

Jeder nennt den Grund. Passt der Grund an deiner Stelle nicht, passt der Grundsatz dort nicht.

### 1. Schneide nach Entscheidungen, nicht nach Schritten
Ein Modul verbirgt eine Entscheidung, die sich ändern kann: ein Format, eine Regel, einen Anbieter. Gut ist eine kleine Schnittstelle mit viel Verhalten dahinter.
*Warum:* Wer ändert, muss dann nur dieses Modul verstehen.
*Warnzeichen:* Ein Modul reicht nur weiter. Zwei Module lassen sich nur zusammen verstehen. Ein Schalter-Parameter ändert, was eine Funktion tut.
Zeilengrenzen sind eine Notbremse, kein Entwurfsziel. Eine lange, gerade Funktion ist besser als fünf, zwischen denen man springen muss.

### 2. Die Regel innen, die Welt außen
Entscheidungen sind reine Funktionen: Daten hinein, Ergebnis heraus. Dateien, Prozesse, Netz, Uhr und Fenster liegen dahinter oder darum herum.
*Warum:* Reine Regeln testet man ohne Attrappen, und sie gelten für Fenster, Handy und CLI gleich.
*Vorbild:* `quitsWhenAllClosed` und `activateShows` in [window-lifecycle.ts](../src/main/app/window-lifecycle.ts).
Einen Port gibt es für eine echte Grenze nach außen, nicht für jede Klasse.

### 3. Einmal an der Grenze prüfen, danach den Typen vertrauen
Alles Fremde (Datei, IPC, Anbieter, Netz) geht einmal durch ein Schema. Innen prüfst du nicht noch einmal.
*Warum:* Doppelte Prüfungen verdecken, wo die Garantie entsteht, und behandeln Fälle, die es nicht gibt.
*Genug Absicherung ist:* geprüft an der Grenze, geschlossene Gründe für alles, was im Alltag scheitert, sonst nichts.
*Vorbild:* Marken in [brands.ts](../src/shared/brands.ts).

### 4. Mach Falsches unmöglich statt verboten
Lass den Typ verlangen, was sonst jemand vergisst: geschlossene Mengen, eine Pflichtzeile je Fall, keine Paare von Wahrheitswerten, die sich widersprechen können.
*Warum:* Ein Typfehler erreicht jeden Agenten sofort, ein Satz in einem Dokument nicht.
*Vorbild:* `FOLDER_RULES` in [folder-rules.ts](../src/main/adapters/app-data/folder-rules.ts): Eine neue Datei ohne Zeile übersetzt nicht.

### 5. Jedes Wissen hat einen Besitzer
Eine Regel, eine Liste, ein Zustand, ein Schreiber. Doppeltes *Wissen* zusammenführen, ähnlichen *Code* aushalten, bis klar ist, dass er sich aus demselben Grund ändert.
*Warum:* Zwei Listen laufen auseinander. Eine zu frühe gemeinsame Abstraktion koppelt, was nicht zusammengehört.
