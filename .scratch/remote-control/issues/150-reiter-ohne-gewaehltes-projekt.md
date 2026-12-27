---
stage: verify
---

# 150: Die Reiter öffnen das zuletzt benutzte Projekt

**What to build:** Wer nach dem Öffnen gleich auf Chats, Backlog oder Inbox tippt, landet im zuletzt benutzten Projekt. Die Sammelansicht „Alle Projekte“ entfällt.

**Type:** task

**Status:** ready-for-agent

Verwandt: 208 (Projektauswahl als Startseite, wird hier geändert), 131 (Weiter, wo du warst), 222 und 232 (untere Leiste)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Das Zielbild vom 26.12.2026 streicht „Alle Projekte“: Im Haus wählt man genau ein Projekt, alles andere gehört dazu. Gebaut ist die Sammelansicht noch, als Eintrag im Haus und über die Leiste, solange nichts gewählt ist. Der Nutzer hat am 27.12.2026 die Empfehlung der Projektleitung angenommen: das zuletzt benutzte Projekt öffnen, beim allerersten Mal im Haus bleiben.

**Nutzen:** Der Weg zurück in die Arbeit ist ein Tipp, und die Listen mischen keine Projekte mehr.

## Abnahmekriterien

- [x] Ohne gewähltes Projekt öffnet jeder Reiter seine Liste im zuletzt benutzten Projekt, und das Projekt gilt damit als gewählt. Die Überschrift nennt es.
  - Prüfung: standard · Komponententest je Reiter
- [x] Das zuletzt benutzte Projekt übersteht einen Neustart der installierten App und verschwindet mit der Kopplung.
  - Prüfung: standard · Unit-Test
- [x] Gibt es noch keines, ist es am Rechner geschlossen oder darf das Gerät es nicht sehen, bleibt man im Haus, und ein Satz sagt, dass man ein Projekt wählt. Sein Name erscheint dabei nicht, wenn das Gerät es nicht sehen darf.
  - Prüfung: critical · Unit-Test je Fall
- [x] „Alle Projekte“ gibt es weder im Haus noch als Überschrift noch als Filter über den Listen. Wer die Ansicht bisher gewählt hatte, landet ohne Fehler nach den Regeln oben.
  - Prüfung: standard · Komponententest
- [x] Wartet in einem anderen Projekt etwas auf den Nutzer, ist das im Haus am Projekt zu sehen, wie heute.
  - Prüfung: standard · Komponententest
- [x] „Einstellungen“ geht auch ohne gewähltes Projekt. Benachrichtigungen und das Neuladen führen weiter direkt an ihr Ziel (208).
  - Prüfung: standard · Unit-Test

## Comments

- 27.12.2026, Projektleitung: Klein, mit 254 und 255 bauen und pushen. `pairPhone` in den E2E-Fällen geht heute ohne Wahl in die Chats; dort muss vorher ein Projekt gewählt werden.
- 27.12.2026, Umsetzung: **gebaut**, die CI steht aus.
  - „Alle Projekte“ ist überall weg: im Haus, als Überschrift und als Filter über Chats, Backlog und Inbox. Ein Tipp auf einen Reiter führt ins zuletzt benutzte Projekt.
  - Geht das nicht, bleibt man im Haus, und oben steht „Wähle zuerst ein Projekt.“ Den Namen nennt die Seite nie, auch nicht, solange der Rechner noch nicht geantwortet hat. Je Fall ein Test: noch keines, bisher „Alle Projekte“, geschlossen, nicht sichtbar.
  - Schließt das Projekt am Rechner, während man in seiner Liste steht, bleibt sie stehen, solange der Rechner noch etwas daraus nennt.
  - Neuladen in einem offenen Chat, Pull Request oder Brief führt weiter dorthin. War noch nichts gewählt, gilt danach dessen Projekt.
  - **Folge, bitte wissen:** Chats eines geschlossenen Projekts waren bisher unter „Alle Projekte“ zu lesen. Jetzt muss man das Projekt dafür öffnen, und das darf nur ein Gerät mit „Sessions starten“.
  - **Nicht geändert:** „Nach Projekt“ steht bei den Chats noch als Gruppierung zur Wahl, ergibt aber nur noch eine Gruppe. „Berichte“ im Haus und „Agenten“ zeigen ohne Wahl weiter alle Projekte, je mit Namen.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3, 4, 5, 6 belegt.
