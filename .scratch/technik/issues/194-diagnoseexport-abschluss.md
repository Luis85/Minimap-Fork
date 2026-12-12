# 194: Abschluss des Diagnoseexports prüfen

**What to build:** Im zweiten Lauf von PR 35 fehlte nach der Freigabe des Menüs chromium.pftrace. Ein Menüstatus allein belegt keinen vollständigen Export.

**Type:** task

**Status:** ready-for-agent

## Entscheidungen

1. Chromium darf bei einer Zeitüberschreitung die übrigen Daten nicht verlieren. 2. Die Tests unterscheiden laufenden, fehlgeschlagenen und vollständigen Export, ohne die Produktfrist zu erhöhen.

## Abnahmekriterien

- [ ] Der Zeitablauf lässt operations.jsonl lesbar und verhindert überlappende Aufnahmen.
- [ ] Erfolg verlangt einen lesbaren Chromium-Trace und die erwarteten Ereignisse.

## Comments

- 2026-12-12, Welle 0. Aus den Nachprüfungen von PR 35, Basis `47ca5910c`.
