---
stage: verify
---

# 35: Inbox-Navigation und Lesestand

**What to build:** V2.0 · Filter, Direktziele, Auswahl, Dichte, Fokus und Positionen bei vier Breiten prüfen.

**Type:** task

**Blocked by:** 19, 27

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q40–49,125,130–138,144,147–150 · [V2-35](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Filter, Direktziele, Auswahl, Dichte, Fokus und Positionen bei vier Breiten prüfen.
- [x] Sichtbarkeit, Hintergrundfenster und Neustart dürfen keine ungesehenen Nachrichten quittieren.

## Comments

- 12.12.2026 · 74c20419d, d56f73f57 · Gebaut in Welle 2, Prüfung am Ende. Navigation, Lesestand und Einstellungen samt Migration. Erste 19 DOM- und drei IPC-Tests bestanden. Die Prüfung aller Fenstergrößen folgt mit der integrierten Oberfläche.

- 12.12.2026 · 5e63339af, 8dc93b923 · Nachprüfung der zweiten Welle. Die typisierten API-Fakes sind berichtigt. `npm run check:fast` meldete `InboxView.vue:50:25 vue(return-in-computed-property)`. Der Rückgabepfad ist explizit, der gezielte Lintlauf bestanden.

- 12.12.2026 · 1d2eb60f0, 5f3aff937, 8a066159b · Erste vollständige Fake-Stufe. Gespeicherte Bereiche und Einzelansicht bei schmalem Fenster im Test berücksichtigt. Vor der Wiederherstellung darf ein Bedienelement nicht aus dem Dokument verschwinden.

- 12.12.2026 · b3bd82f98, b52d836d6 · Gesamtprüfung und Korrekturlauf. Ankerpositionierung samt echtem Rückfall zentralisiert. Die Katalogprüfung berücksichtigt einmalig die Node-Formatkennung `der` für Schlüssel (kein UI-Text). Isolierte Lintläufe grün.

- 13.12.2026 · f8d60a56c · Vier zusätzliche Electron-Fälle mit Größenwechsel, Tastatur und Scrollpositionen bestanden. Die erste Lastprobe auf dem noch gesperrten Reiter brach ab. Die vollständige Grundlinie bleibt Teil der Messung.
- 13.12.2026 · Filter, Direktziel, Dichte, Tastaturfokus und Positionen bei 1280, 1030, 700 und 390 px sowie sichtbarer Lesestand geprüft. Ein fehlender Rückfall für CSS-Anker wurde in der gemeinsamen Positionierung ergänzt. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
