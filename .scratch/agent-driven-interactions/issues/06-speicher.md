---
stage: verify
---

# 06: Stand und Zustellauftrag lokal sichern

**What to build:** Speichere Antwort, Checkpoint und Zustellauftrag atomar im lokalen App-Speicher. Prüfe die Wiederherstellung mit synthetischen Zuständen und einem unterbrochenen Schreibvorgang.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [Q5, Q28, Q33, Q35, Q81](../specs/entscheidungen.md) · [Auftrag 06](../specs/uebergabe.md#auftrag-06) · [Systemgrenzen](../specs/architektur.md) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

Testgrenze: Speichere versionierte, validierte Checkpoint-Daten. 26 berechnet später die aktiven Zweige. Die Bewertung ist nicht Aufgabe des Speichers.

## Abnahmekriterien

- [x] Antwort und Zustellauftrag werden atomar gespeichert. Tests simulieren Beenden vor und nach Empfang.
- [x] Wiederholung nutzt dieselbe Ereignis-ID. Erst Bestätigung wechselt von gespeichert zu zugestellt.
- [x] Unlesbare Daten werden validiert und isoliert. Der letzte gültige Stand ist ohne Agentenstart lesbar.
- [x] Wiederaufnahme erhält aktive und inaktive Zweige, Versuch und Berichtsauswahl getrennt. Ein Neustart überträgt keine privaten Zwischenstände.

## Comments

- 2026-12-17: Vom Nutzer zur Umsetzung freigegeben (implement-feature, Lauf bis zur manuellen Prüfung 05). Branch feature/agent-driven-interactions, Ziel: PR-Branch codex/agent-driven-interactions.
- 2026-12-17: Gebaut in Welle 2, Prüfung am Ende. Commits 52f562566, 9dadb662c, 52153ff91. Abweichungen: Revisionen werden nach Position gehalten (höchstens 3), nicht nach (interactionId, version); ist die neueste unlesbar, geht ihr Ereignis mit verloren und der Auftrag wird isoliert, nicht neu eingereiht. Ansichtsschema strikt, spätere Tickets (09, 26) ergänzen optionale Felder. Noch nicht verdrahtet (folgt mit 04).

**2026-12-18, Übergabe (implement-feature):** Kriterien abgehakt, Ticket in der Prüfspalte. Nach den Wellen eine Gesamtreview (Spezifikation, Zusammenspiel, Standards) und eine gebündelte Fix-Runde über alle Funde (P0 bis P2), danach Vereinfachung und Abgleich mit dem Clickdummy (Kopf, Adressat, Vorschau, Strg+Enter, Zählung nur wartender Fragen). Endstand auf `feature/agent-driven-interactions`: `npm run check` grün (15607 Tests), `quality:change --base a7466cfaa` ohne Fund, E2E (fake, parallel) grün bis auf fünf Zwischenablage-Fälle (die Zwischenablage des Rechners war gesperrt, `Get-Clipboard` scheiterte ebenfalls; im Lauf davor grün) und `dateien-loeschen` (unter Last, einzeln grün). Von Hand zu prüfen: die reale Prüfung mit Claude in 05; Strg+Enter wirkt nur mit Fokus im Rahmen, nicht in der Gastseite.
