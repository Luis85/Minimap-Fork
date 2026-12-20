---
title: "The Minimap CLI"
description: "Die gesamte App muss über eine CLI bedienbar sein, die App selber muss dazu nicht laufen. Ziel muss sein, dass Agents nahtlos mit der App interagieren können."
---

# The Minimap CLI

## Hinweise aus der Produktrecherche (nicht entschieden)

Aus der Produktrecherche vom 2026-12-10 (lokal unter `docs/research/`, nicht versioniert), Research-ID G18. Noch kein Grilling; die Punkte sind Vorschläge.

- **Erst lesen, dann gezielt schreiben:** zuerst `list` und `show` für Features, Tickets, Sessions und Worktrees, dann einzelne Operationen an Ticket und Session (Status setzen, Session starten).
- **Für Agenten gebaut:** Ausgabe als JSON, stabile Exitcodes, eine Version des Formats.
- **Keine zweite Logik:** Die CLI nutzt dieselben Module wie die App (`src/shared`, Ports), keine eigene Geschäftslogik daneben.
- **Autorisierung:** Schreibende Befehle brauchen eine klare Regel, wer sie aufrufen darf; Repo-Inhalte und Agentenausgaben gelten als nicht vertrauenswürdig (Recherche 5.2).
- **Verwandt:** Der Autopilot (`always-on-agents`) und ein Betrieb ohne Fenster (`always-on-agents/09`) würden davon profitieren.

## Entwurf der Agenten-API (2026-12-20, nicht entschieden)

Die CLI ist ein Gesicht der Agenten-API: ein Katalog von Operationen nach Anwendungsfällen, aus dem CLI-Befehle und MCP-Werkzeuge abgeleitet werden. Entwurf, Exitcodes, JSON-Hülle und offene Entscheidungen D1–D7 in [agenten-zugriff/specs/agenten-api.md](../agenten-zugriff/specs/agenten-api.md), Bau in [agenten-zugriff/16](../agenten-zugriff/issues/16-cli-gesicht-und-lokale-tuer.md).

## Tickets

[issues/](issues/)
