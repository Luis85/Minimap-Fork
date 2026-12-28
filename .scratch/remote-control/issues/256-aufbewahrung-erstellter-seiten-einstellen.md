---
stage: verify
---

# 256: Einstellen, wie lange erstellte Berichte und Seiten bleiben

**What to build:** In den Einstellungen legt der Nutzer fest, wie lange Minimap die Berichte und Seiten der Agenten aufbewahrt, am Rechner und am Handy.

**Type:** task

**Blocked by:** 255

**Status:** ready-for-agent

Meldung: FB-059 · Verwandt: 143 (Berichte in Remote Control), 255 (Abschnitt „Erstellt“), 136 (Einstellungen nach dem Zielbild), dateien/77 (Markdown-Historie)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „speicherfristen für die erstellten dokumente muss konfigurierbar sein.“

**Nutzen:** Der Nutzer entscheidet selbst zwischen Nachschlagen und Aufräumen, statt sich nach einer festen Frist zu richten.

## Befund

**Belegt** (nur gelesen):

- Die Frist steht fest im Code: 30 Tage nach der letzten Änderung, nur für geschlossene, abgelaufene und beantwortete Seiten (`RETENTION_MS` in `interaction-store.ts`). Offene Berichte haben keine Frist.
- Eine einstellbare Aufbewahrung gibt es schon für die Markdown-Historie (`markdown-history-policy.ts`), am Rechner, mit Grenzen und dem Knopf „Grenzen anwenden“. Das ist ein Vorbild für Aufbau und Wortlaut.

## Vorschlag

Auswahl: 30 Tage, 90 Tage, 1 Jahr, „Solange es die Session gibt“. Voreinstellung ist die letzte, wie in 255 beschlossen. Die Frist zählt ab der letzten Änderung.

## Abnahmekriterien

- [ ] Die Frist lässt sich in den Einstellungen am Rechner und in Remote Control wählen. Beide zeigen denselben Wert, und er bleibt nach Neustart und App-Update.
  - Prüfung: standard · Integrationstest · Nutzer
- [x] Die Frist gilt für alle Berichte und Seiten, die Agenten erstellt haben, auch für noch offene. Eine Seite, die auf eine Antwort des Nutzers wartet oder deren Antwort noch nicht zugestellt ist, wird nie entfernt.
  - Prüfung: critical · Unit-Test mit gestellter Uhr je Zustand
- [x] Würde eine kürzere Frist sofort etwas löschen, nennt Minimap vorher die Anzahl und fragt nach. Ohne Bestätigung bleibt die alte Frist, und nichts wird gelöscht.
  - Prüfung: critical · Unit-Test, Komponententest
- [x] Ist die Einstellung nicht lesbar oder unbekannt, löscht Minimap nichts nach Frist.
  - Prüfung: critical · Unit-Test
- [x] Mit einer Seite verschwinden auch ihre Dateien vom Rechner und ihr Eintrag unter „Erstellt“. Im Verlauf steht an ihrer Stelle, dass sie nicht mehr aufbewahrt wird, statt eines toten Knopfs.
  - Prüfung: standard · Integrationstest
- [ ] Ändern darf die Frist nur ein Gerät, das die Einstellungen des Rechners ändern darf. Ein Agent kann sie nicht ändern.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Feedback: Annahmen: Eine Frist gilt für alle Projekte dieses Rechners. „Dokumente“ sind die Berichte und Seiten aus 255, nicht Dateien im Projekt. Wird eine Session endgültig gelöscht, gilt für ihre Seiten höchstens 30 Tage, wie die Projektleitung in 255 festgelegt hat.
- 27.12.2026, Projektleitung: angenommen, Auswahl und Voreinstellung gelten. Direkt nach 254 und 255, mit eigenem Push, weil hier gelöscht wird. Nicht mit 136, das ist schon gebaut. Gibt es heute kein Recht, mit dem ein Handy Einstellungen des Rechners ändert, zeigt das Handy den Wert zuerst nur an und nennt den Weg am Rechner; dann bitte in `umsetzung.md` melden, kein neues Recht erfinden.
- 28.12.2026, Umsetzung: Grün mit `d2adb02c3c` und läuft in der App. Belege: `retention.test.ts` unter `interaction-mcp` und `ipc/plugins/interactions` (gestellte Uhr je Zustand, Rückfrage mit Anzahl, unlesbarer Wert, Dateien), `PageRetentionSetting.test.ts`, `Pages.test.ts` am Handy. Der erste Stand `b5fe7dccba` war rot: Die Frist stand auch in der Liste der Erweiterungen und ließ sich dort ohne Rückfrage kürzen; jetzt nicht mehr. Offen bleiben 1, weil das Handy die Frist nur anzeigt (ein Recht dafür gibt es nicht), und der Blick des Nutzers. Zu 6: Ein Handy hat gar keinen Weg, sie zu ändern.
