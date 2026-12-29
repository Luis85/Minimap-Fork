# 375: Jeder Chat wird einzeln gespeichert

**What to build:** Chats liegen einzeln vor. Ein großer Chat macht keinen anderen langsam, und beim Öffnen lädt Minimap zuerst nur das Ende.

**Type:** task

**Status:** needs-triage

**Blocked by:** 371

Verwandt: agent-providers/08 (Speicher mit SQLite) und 09 (Übernahme), daten-und-persistenz/07 (Wachstum)

Plan: [Eigene Daten zuerst](../specs/eigene-daten-zuerst.md)

## Befund

Alle Chats stehen in einer Datei und ganz im Speicher. Der Umfang wächst mit jeder Antwort, ohne Grenze. Für die Ablösung gibt es schon Vorarbeit: Ein Speicher mit SQLite und die rücksetzbare Übernahme sind laut agent-providers/08 und 09 gebaut und an künstlichen Profilen geprüft, normale Profile bleiben bei JSON.

## Vorher zu klären

- Passt die Vorarbeit noch zum heutigen Stand der Chats, und wer führt den Bereich: Remote Control oder die Zielarchitektur der Cloud?
- Ausgaben von Werkzeugen und Ziele von Dateiänderungen belegen zusammen rund 12 MB. Was davon braucht der Verlauf, was genügt gekürzt oder auf Abruf?
- Grenze für alte Chats: nichts ohne Zustimmung des Nutzers löschen.

## Abnahmekriterien

- [ ] Die offenen Punkte sind entschieden, danach folgen prüfbare Kriterien zu Übernahme, Rückweg, Öffnen eines großen Chats und Speicherbedarf.
  - Prüfung: critical · review

## Comments

- 29.12.2026, Projektleitung: Vorschlag: nach 0.1.0. Ein Wechsel des Speichers fasst alle Gespräche des Nutzers an; das gehört nicht kurz vor ein Release. 371 nimmt bis dahin den spürbaren Teil weg.
