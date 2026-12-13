---
stage: verify
---

# 27: Gemeinsamen Protokollkern und Migration bauen

**What to build:** V2.0 · V1-Fixtures bleiben lesbar, V2-Schemas und Beispiele werden gemeinsam validiert.

**Type:** task

**Blocked by:** 19, 20, 21, 22, 23, 24, 26

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q63,70,83,161,162,172,185,187,200 · [V2-27](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] V1-Fixtures bleiben lesbar, V2-Schemas und Beispiele werden gemeinsam validiert.
- [x] Abbruch, doppelter Schlüssel, falscher Hash und unbekannte Version erzeugen weder Überschreiben noch Zweitaktivierung.

## Comments

- 12.12.2026 · Für 20 gilt die gesonderte Baufreigabe nach Q202. Die übrigen Abhängigkeiten bleiben bestehen.

- 12.12.2026 · eedeb7fe, 64bc0b5e, b1551bb4, 21914b88, be39105d · Gebaut in Welle 1, Prüfung am Ende. Versionierte Leser, JSON-Schemas, Schutz vor V1-Aktivierung, atomare Publikation und Migration mit Sicherung. Gezielte Prüfungen für Lesen und Rechte (42), Schreiben und Dateiadapter (48, zusätzlich 3 POSIX-Fälle übersprungen) sowie Migration und Zustellung (24) bestanden. Die Sätze überschneiden sich.
- Ausgangsfehler im isolierten Lauf von `delivery-crash.test.ts:60` unter Last. Auf `e31303e0` und im Leserzweig jeweils `4 failed | 17 passed (21)`. Nach acht Sekunden fehlte `Persistenzgrenze erreicht`. Basis betroffen bei before-running, after-running, permission:before-approval und before-completed, im Leserzweig bei permission:after-awaiting_approval und drei Delegationsgrenzen. Zeitlimits und Assertions unverändert.

- 12.12.2026 · 3612a21e5 · Nachprüfung des ersten Integrationsstands. IPC-Routentest fand einen zu frühen Zugriff auf die Hashfunktion. Der Zugriff erfolgt nun erst bei Publikation. `EnvironmentView.drawer.test.ts` meldete `öffnet den Workspace-Umschalter aus einem Feld vor dessen Tastaturbehandlung`, auf der unveränderten Basis e31303e0 ebenfalls `1 failed | 12 passed (13)`, `AssertionError: expected null not to be null`.

- 12.12.2026 · 3cee8be2 · Zwischenprüfung unter hoher Last. Der integrierte Lauf `npm run check:fast -- 3e83b09e` erreichte Vitest. Unter erheblicher Nebenlast schlugen read-model (2/7), publication (2/7), delivery-crash (20/21), EnvironmentView.drawer, explorer/watch, setup sowie mehrere Workflow-Suiten fehl. Den überholten Lauf nach weiteren Integrationen abgebrochen, Protokoll lokal in `v2-fast-1.log`. Außer den separat verglichenen Fällen keine Zuordnung zur Basis. Erneute Prüfung am Ende.

- 12.12.2026 · 689bbff4e · Serielle Nachprüfung. `vitest run` mit einem Worker, 68 von 68 Tests in neun Dateien bestanden, darunter delivery-crash (21), read-model (7), publication (7) und Migration. Keine angepassten Fristen. Protokoll lokal in `v2-integrated-node.log`.

- 12.12.2026 · 2a1e9bef2, f0862d9c4 · Gesamtprüfung und Korrekturlauf. Elf Rückgabetypen folgen nun Refused. Der nächste Gesamtlauf meldete TS2322 in claims.ts:138. Den Rückgabetyp direkt an der Prüfung präzisiert. Node- und E2E-Typecheck bestanden danach.

- 13.12.2026 · V1/V2, Schemabeispiele, Manipulation, Abbruch, Sicherung und Wiederanlauf geprüft. Beim vorletzten Gesamtlauf liefen drei Kindprozesse in die Frist. Die gemeinsame Vorübersetzung spart den wiederholten Startaufwand, bei unveränderten Abbruchgrenzen und neuen Einzelprozessen. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
