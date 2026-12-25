# Release Readiness: Übersicht

Ein Paket geht erst ins Hauptprojekt, wenn Produkt, UX und Architektur es für denselben Commit freigeben, die Review-Sitzung „frei“ sagt, kein P0 oder P1 offen ist und der Prüfstand für diesen Commit `Entwurf grün` meldet. Eine Freigabe gilt nur für ihren Commit. Geführt von der Release-Sitzung; je Paket liegt daneben eine Datei `release-<paket>.md`.

## Umbau (#369), M1

Geprüfter Stand: `683a70344` (25. Dezember 2026).

| Paket | Produkt | UX | Architektur | Review | CI | Commit | Urteil |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `agent`: Der mitgelieferte Agent antwortet im Composer | läuft | läuft | läuft | ein P0, drei P1 offen | kein Lauf | `683a70344` | nicht frei |
| `kit`: Projekt ohne Minimap abfragen | läuft | läuft | läuft | P1 offen (KIT-1 bis 4, SPUR-1) | kein Lauf | `683a70344` | nicht frei |
| `tueren`: Sichere Türen | läuft | läuft | läuft | kein P1 offen | kein Lauf | `683a70344` | in Prüfung |
| `terminal`: Auftrag in jedes Terminal, Kern abgesichert | läuft | läuft | läuft | ein P1 offen (TERMINAL-1) | kein Lauf | `683a70344` | nicht frei |
| `ecs`: ECS über Katalog, CLI und MCP | läuft | läuft | läuft | zwei P1 offen (ECS-1, ECS-2) | kein Lauf | `683a70344` | nicht frei |

## Rahmen (#357), M1

Folgt nach dem Umbau.

## Übertrag ins Hauptprojekt

Entscheidung des Nutzers vom 25. Dezember 2026: Die Cloud-Sitzungen bekommen keinen Zugriff auf das Hauptprojekt; eine lokale Sitzung überträgt den freigegebenen Stand. Diese Sitzung pusht darum nicht dorthin. Anleitung: [uebertrag-369.md](uebertrag-369.md), Beschreibung: [pr-369-beschreibung.md](pr-369-beschreibung.md).

Übertragen: noch nichts.
