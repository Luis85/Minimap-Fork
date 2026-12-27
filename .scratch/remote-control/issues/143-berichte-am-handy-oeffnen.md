---
stage: verify
---

# 143: Berichte eines Agenten öffnen sich in Remote Control

**What to build:** Ein Agent legt mit den vorhandenen Interaktionsseiten einen Bericht an. Im Chat steht eine Karte mit Titel und Zeitpunkt, ein Tipp öffnet den Bericht als eigene Ansicht der Handyseite.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A7

## Anlass

Der Nutzer am 27.12.2026: „ich habe hier keinen Zugriff auf die artefakte in claude. Du musst die minimap möglichkeiten nutzen um mir fortschrittsreports zu präsentieren. Ich will diese reports hier in remote control öffnen können“.

## Vorhanden

- Interaktionsseiten samt Bericht-Baustein (`ReportBlock.vue`, agent-driven-interactions/30) und die Operationen am `minimap`-Server (`src/shared/interactions/operation-names.ts`). Es gibt sie nur am Rechner; die Handyseite kennt sie nicht.
- Ob Läufe diese Operationen bekommen, entscheidet eine Einstellung am Rechner (`interactions.access-changed`).

## Vorgaben

- Kein zweites Format und kein Umweg über fremde Dienste: dieselben Seiten, derselbe Speicher, dieselbe Fassung wie am Rechner.
- Erste Fassung nur zum Lesen: Text, Überschriften, Tabellen, Kennzahlen, Status und Bericht. Andere Bausteine stehen mit Namen und „Am Rechner öffnen“ da. Eigenes HTML kommt mit 144.
- Der Nutzer muss für die Freigabe nicht an den PC: Der Agent bittet im Chat einmal darum, wie bei 138.

## Abnahmekriterien

- [x] Ein Agent veröffentlicht einen Bericht; im Chat steht die Karte ohne Neuladen da, ein Tipp öffnet ihn, „Zurück“ führt an dieselbe Stelle.
  - Prüfung: standard · Komponententest und E2E
- [x] Alle Berichte eines Projekts stehen an einer Stelle, die neuesten zuerst, auch wenn der Chat beendet oder archiviert ist.
  - Prüfung: standard · Komponententest
- [x] Aktualisiert der Agent den Bericht, zeigt die offene Ansicht den neuen Stand mit Uhrzeit, ohne die Leseposition zu verlieren.
  - Prüfung: standard · Komponententest
- [x] Ein Verweis im Bericht auf ein Ticket oder einen Pull Request des Projekts öffnet ihn in Remote Control, „Zurück“ führt an dieselbe Stelle im Bericht. Für Tickets genügt eine Ansicht zum Lesen. Ein Ziel außerhalb des Projekts öffnet nichts.
  - Prüfung: critical · Unit-Test und E2E
- [x] Nur gekoppelte Geräte lesen Berichte, und nur aus offenen Projekten. Die Seite lädt nichts von außen, Verweise nach außen wirken nicht von selbst.
  - Prüfung: critical · Unit-Test
- [x] Die Freigabe gilt nur für das Anlegen und Ändern von Seiten im eigenen Projekt. Ohne sie lehnt das Werkzeug mit Grund ab.
  - Prüfung: critical · Unit-Test
- [ ] Bei 390 und 320 px ist alles ohne seitliches Rollen lesbar; breite Tabellen rollen in sich.
  - Prüfung: review · Bilder · Nutzer
- [ ] Die Projektleitung legt einen Fortschrittsbericht an, und der Nutzer öffnet ihn am iPhone.
  - Prüfung: review · am Gerät · Nutzer

## Comments

- 27.12.2026, Projektleitung: Vom Nutzer gewünscht, darum vor 85 eingereiht.
- 27.12.2026, Projektleitung: Verweis auf Tickets ergänzt, für 240 (Übersicht des Feedbacks). Jeder Chat mit Erlaubnis darf Berichte anlegen, nicht nur die Projektleitung.
- 27.12.2026, Umsetzung: Gebaut. Was dabei entschieden wurde:
  - **Bericht:** Der vorhandene Kurztyp `report` trägt jetzt auch Übersichten (Tabellen mit Titel). Einen zweiten Typ gibt es nicht.
  - **Bitte um Erlaubnis:** Operation `chat.request-pages`. Ohne Erlaubnis fehlen einem Lauf die Werkzeuge zum Anlegen; die Bitte nennt den Grund, wenn sie abgelehnt, noch offen oder am Rechner ausgeschaltet ist. Das Ja gilt je Projekt, wie mit der Projektleitung vereinbart.
  - **Grenzen:** Der Speicher behält nicht jede Fassung; ist die erste weg, steht die Karte dort, wo die älteste entstand. Fragen und Quiz öffnet nur der Rechner. Ob Codex die neuen Werkzeuge noch im selben Auftrag sieht, ist nicht geprüft; spätestens mit dem nächsten sind sie da.
  - **Leseposition:** im Browser gemessen, nach Ticket und „Zurück“ und nach dem nächsten Lesen unverändert.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `f055a72546` (https://github.com/MichaelKayos/Minimap/actions/runs/52039077735). Offen: Bilder bei 390 und 320 px und der Bericht der Projektleitung am iPhone.
