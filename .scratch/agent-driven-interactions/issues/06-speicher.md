# 06: Stand und Zustellauftrag lokal sichern

**What to build:** Speichere Antwort, Checkpoint und Zustellauftrag atomar im lokalen App-Speicher. Prüfe die Wiederherstellung mit synthetischen Zuständen und einem unterbrochenen Schreibvorgang.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [Q5, Q28, Q33, Q35, Q81](../specs/entscheidungen.md) · [Auftrag 06](../specs/uebergabe.md#auftrag-06) · [Systemgrenzen](../specs/architektur.md) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

Testgrenze: Speichere versionierte, validierte Checkpoint-Daten. 26 berechnet später die aktiven Zweige. Die Bewertung ist nicht Aufgabe des Speichers.

## Abnahmekriterien

- [ ] Antwort und Zustellauftrag werden atomar gespeichert. Tests simulieren Beenden vor und nach Empfang.
- [ ] Wiederholung nutzt dieselbe Ereignis-ID. Erst Bestätigung wechselt von gespeichert zu zugestellt.
- [ ] Unlesbare Daten werden validiert und isoliert. Der letzte gültige Stand ist ohne Agentenstart lesbar.
- [ ] Wiederaufnahme erhält aktive und inaktive Zweige, Versuch und Berichtsauswahl getrennt. Ein Neustart überträgt keine privaten Zwischenstände.

## Comments

- 2026-12-17: Vom Nutzer zur Umsetzung freigegeben (implement-feature, Lauf bis zur manuellen Prüfung 05). Branch feature/agent-driven-interactions, Ziel: PR-Branch codex/agent-driven-interactions.
