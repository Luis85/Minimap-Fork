# Release Readiness: Übersicht

Ein Paket geht erst ins Hauptprojekt, wenn Produkt, UX und Architektur es für denselben Commit freigeben, die Review-Sitzung „frei“ sagt, kein P0 oder P1 offen ist und der Prüfstand für diesen Commit `Entwurf grün` meldet. Eine Freigabe gilt nur für ihren Commit. Ausnahme (Nutzer, 25. Dezember 2026): Ein P0 oder P1, der schon in `main` steckt, hält nicht auf; er bekommt ein eigenes Ticket, und die Freigabe nennt ihn als offen. Dass er in `main` steckt, wird dort nachgewiesen. Was der Umbau verursacht oder verschlimmert, hält weiter. Geführt von der Release-Sitzung; je Paket liegt daneben eine Datei `release-<paket>.md`.

## Umbau (#369), M1

Geprüfter Stand: `683a70344` (25. Dezember 2026).

| Paket | Produkt | UX | Architektur | Review | CI | Commit | Urteil |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [`agent`](release-agent.md): Der mitgelieferte Agent antwortet im Composer | nicht frei | nicht frei | nicht frei | P0 und P1 offen | kein Lauf | `683a70344` | **nicht frei** |
| [`kit`](release-kit.md): Projekt ohne Minimap abfragen | nicht frei | nicht frei | nicht frei | P1 offen | kein Lauf | `683a70344` | **nicht frei** |
| [`tueren`](release-tueren.md): Sichere Türen | nicht frei (nur der Lauf mit `::1` fehlt) | frei | frei | kein P1 offen | kein Lauf | `683a70344` | **nicht frei** |
| [`terminal`](release-terminal.md): Auftrag in jedes Terminal, Kern abgesichert | nicht frei | nicht frei | nicht frei | P1 offen | kein Lauf | `683a70344` | **nicht frei** |
| [`ecs`](release-ecs.md): ECS über Katalog, CLI und MCP | nicht frei | nicht frei | nicht frei | P1 offen | kein Lauf | `683a70344` | **nicht frei** |
| `factory`: Skill und Leitstand, ohne Ticket des Umbaus | offen | offen | offen | P1 offen (FACTORY-1 bis 3) | grün auf `f093c737e` | keiner | **nicht frei** |

Was bis zur Freigabe fehlt, über alle Pakete:

- **P0:** AGENT-1 (Ausfall nach 150 bis 700 Nachrichten) und REL-3 (mit angemeldetem Claude scheitert jede Nachricht an den Agenten; auf `f7767b3a0` am Code nachgelesen, noch offen).
- **P1:** AGENT-2, AGENT-3, REL-4; KIT-1, KIT-2 und die Befunde 1 bis 3 der Leser; ECS-1, ECS-2; STATIK-1. AGENT-6 widerspricht E250. TERMINAL-1, KIT-3, KIT-4, SPUR-1, AGENT-4, AGENT-5 und REL-44 sind seither in `pr-369/stand` gemergt; hier nicht nachgeprüft.
- **Gemeinsamer Stand:** `main` mit #333 und #378 mergen (REL-10, 23 Dateien im Konflikt), die Fassung der Agenten-API auf 1.3 setzen (REL-48, Git meldet dort keinen Konflikt), das Typenpaket neu schreiben (REL-9).
- **Prüfstand:** `Entwurf grün` für den gemeinsamen Commit, darin die drei Fälle mit `::1` nicht übersprungen (REL-26) und der Lauf `kern` mit seiner Dauer (REL-46).

Danach prüfen frische Prüfer den Unterschied zu `683a70344` und jedes betroffene Paket neu.

## Rahmen (#357), M1

Geprüfter Stand: `68afc9ecd9849fea345002b5f8a559ef90aae82c` (25. Dezember 2026), geprüft als Unterschied zu `f7e1724df`: [Nachprüfung](release-rahmen-m1-nachpruefung.md). Prüfstand #3: `Entwurf grün`, Lauf 51795536321.

| Paket | Produkt | UX | Architektur | Review | CI | Urteil |
| --- | --- | --- | --- | --- | --- | --- |
| [`regeln`](release-rahmen-regeln.md): Regel und Listen (16 bis 20) | frei | frei | frei | frei | grün | **frei** auf `68afc9ecd` |
| [`module`](release-rahmen-module.md): Module mit einer Aufgabe (03, 04, 07) | frei | frei | frei | frei | grün | **frei** auf `68afc9ecd` |
| [`dialoge`](release-rahmen-dialoge.md): Ansage, Ladezustand, Fokus (73 bis 75) | frei | frei | frei | frei | grün | **frei** auf `68afc9ecd` |

**Gesamtbeschau:** Stimmig und der Zielarchitektur näher als `main`: Der Rahmen importiert 356-mal in Bereiche statt 395-mal, keine Liste ist gewachsen, neue Verflechtungen fallen auf. Für den Nutzer ändert sich nichts außer dem Fokus nach Dialogen, der jetzt öfter dort landet, wo er war.

**Freigegeben, aber dieser Commit wird nicht übertragen** (darum gibt es noch keinen Branch `pr-357/freigegeben`): `main` ab #333 fehlt, und #369 geht zuerst. Nach dem Abgleich mit `main` und dem Umbau gilt die Freigabe nicht mehr; dann wird der Abgleich geprüft, vor allem REL-63 und REL-77.

## Übertrag ins Hauptprojekt

Entscheidung des Nutzers vom 25. Dezember 2026: Die Cloud-Sitzungen bekommen keinen Zugriff auf das Hauptprojekt; eine lokale Sitzung überträgt den freigegebenen Stand. Diese Sitzung pusht darum nicht dorthin. Anleitung: [uebertrag-369.md](uebertrag-369.md), Beschreibung: [pr-369-beschreibung.md](pr-369-beschreibung.md).

Die Idee „Page Widgets“ (`.scratch/page-widgets/`, nur Dokumente) geht mit #369 (Nutzer, 25. Dezember 2026); #357 enthält dieselben Dateien.

Zwischenstand des Rahmens: `1e693326ddcdea2cac214b92d387f2ffd2b2636b`, Code gleich `68afc9ecd`.

Übertragen: noch nichts.
