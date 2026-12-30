---
stage: verify
---

# 288: Eine Beschreibung je Ort legt fest, was das Eingabefeld kann

**What to build:** Was das Eingabefeld an einem Ort zeigt und tut, steht an einer Stelle als Daten: wohin die Nachricht geht, welche Auswahlen es gibt, was der Knopf heißt. Das Feld liest diese Beschreibung, statt dass jeder Ort es selbst zusammensetzt.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-097 · Verwandt: 52, 134, 231, 268, 269, 283, 284, 289

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „Im gleichen zuge sollten wir eventuell den composer refactoren in ein data-driven/deklaratives modul“

**Nutzen:** Eine Regel wie „nur Symbole“ oder „Standardagent je Seite“ wird einmal gebaut und gilt überall. Heute muss sie an jedem Ort einzeln nachgezogen und geprüft werden.

## Befund

- Das Feld selbst gibt es schon nur einmal (`PhoneComposer.vue`, 377 Zeilen, 12 Eigenschaften). Zusammengesetzt wird es aber an zehn Orten: Liste, neuer Chat, Pull Request, Inbox neu und Antwort, Chat, Freigabe, Terminal, Mindmap und verknüpfte Session. Fünf davon gehen über `StartDock.vue`, fünf direkt.
- Jeder Ort entscheidet selbst über Platzhalter, Knopfwort, Anhänge, Auswahlen, Entwurf und Sperre. Welche Orte sich worin unterscheiden, steht nirgends.
- 283, 284, 268 und 289 ändern alle genau diese Entscheidungen.

**Einschätzung:** Der Umbau lohnt sich, wenn er klein bleibt: eine getypte Tabelle der Orte und ein Feld, das sie liest. Eine allgemeine Formularsprache oder eine Beschreibung, die der Rechner schickt, wäre für zehn Orte zu viel.

## Abnahmekriterien

- [x] Für jeden Ort steht an einer Stelle: Ziel der Nachricht, angebotene Auswahlen, Platzhalter, Wort oder Zeichen des Knopfs, Anhänge, Schlüssel des Entwurfs. Ein fehlender Ort oder eine fehlende Angabe ist ein Typfehler.
  - Prüfung: review · Durchsicht, Typprüfung
- [x] Verhalten und Aussehen ändern sich nicht. Die vorhandenen Komponenten- und E2E-Tests bestehen ohne geänderte Erwartung.
  - Prüfung: critical · vorhandene Tests, Bilder vorher und nachher bei 390 und 320 px
- [x] Vor dem Umbau ist je Ort durch einen Test festgehalten, wohin gesendet wird und was dabei mitgeht. Eine Nachricht geht nie an ein anderes Ziel als vorher, und Rechte prüft weiter der Rechner.
  - Prüfung: critical · Komponententest je Ort
- [x] Nicht abgeschickte Texte aus der vorigen Fassung sind danach noch da.
  - Prüfung: standard · Komponententest
- [x] Die Beschreibung ist reine Daten ohne Vue und für sich testbar. Das Senden selbst bleibt in den vorhandenen Bausteinen (`useSession`, `useStartForm`, `useInboxOrder`).
  - Prüfung: review · Durchsicht
- [ ] Es gibt danach nur noch einen Weg, ein Eingabefeld einzusetzen; überholte Hüllen sind gelöscht, und der Code ist in Summe nicht mehr geworden.
  - Prüfung: review · Durchsicht mit Zeilenzahl vorher und nachher

## Comments

- 27.12.2026, Feedback: Vorschlag zur Reihenfolge: nach 284 und **vor** 283, dann muss die Symbolregel nur einmal gebaut werden. Der Nutzer schrieb „eventuell“; ob und wann, entscheidet die Projektleitung.
- 27.12.2026, Feedback: Das Eingabefeld der App am Rechner gehört nicht dazu.
- 27.12.2026, Projektleitung: Freigegeben, nach 284 und vor 283, mit eigenem Push. Nur die getypte Tabelle der Orte, keine allgemeine Formularsprache. Wird der Code dabei mehr statt weniger, anhalten und melden.
- 27.12.2026, Umsetzung: Gebaut auf `halt/372-288`, nicht gepusht und **angehalten**: 88 Codezeilen mehr (1501 vorher, 1589 nachher). Frage dazu in `umsetzung.md`. Der Test je Ort (`ComposerPlaces.test.ts`, 15 Fälle) entstand vor dem Umbau und besteht vorher und nachher unverändert. Offen: Bilder vorher und nachher, E2E.
- 27.12.2026, Projektleitung: 88 Codezeilen mehr sind angenommen, weil die Angaben danach an einem Ort stehen. Vor dem Push Bilder bei 390 und 320 px und E2E; nach 283 mit 307 wird geprüft, ob sich das bewährt.
- 28.12.2026, Umsetzung: Auf den Stand nach 320 gezogen, ohne Konflikt. **Bilder vorher und nachher:** 15 Orte, bei 390 px deutsch und 320 px deutsch und englisch, je ruhend und mit Text: 90 von 90 Paaren sind bildgleich. Übersicht: `bilder/288-orte.png`. Alle Handytests bestehen (768), Typen und Struktur sind sauber. **Zeilen ehrlich:** 88 Codezeilen mehr, mit Kommentaren und Leerzeilen 103. E2E prüft die CI nach dem Push.
- 28.12.2026, Umsetzung: CI grün: Lauf 52238950758 zu `7d80478175`, die App läuft darauf. **E2E:** Teil 1/3 war im ersten Anlauf rot, an `raster-zwanzig-kacheln` (Ereignisschleife 1042 ms, erlaubt 500), in der Wiederholung desselben Stands grün. 288 ändert dort nichts, der Fall lag schon früher einmal über der Grenze; dass er auf vollen Rechnern schwankt, ist **vermutet**. **Letztes Kriterium offen:** Es gibt nur noch einen Weg, und die alten Hüllen sind weg, aber der Code ist 88 Zeilen länger. Das ist angenommen, erfüllt den Wortlaut aber nicht.
