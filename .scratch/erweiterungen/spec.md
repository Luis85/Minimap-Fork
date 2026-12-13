---
title: "Erweiterungen"
description: "Eine Plugin-API, über die Kern-Funktionen und Erweiterungen von Nutzern Befehle, Seiten, Einstellungen und eigene Logik in Minimap bringen."
epic: "feature-backlog"
---

# Erweiterungen

**Konzept nach dem Grilling vom 2026-12-13 · Grundlage für Spike und Umbau**

Minimap wird erweiterbar: Der Kern stellt eine Plugin-API bereit, über die eingebaute Funktionen (*Kern-Erweiterungen*) und Erweiterungen von Nutzern Befehle, Seiten, Bereiche, Einstellungen, Texte und eigene Logik beitragen. Vorbild für Lebenszyklus und Registrierung ist Obsidian (eine Einheit je Erweiterung, Beiträge, die beim Abschalten wieder freigegeben werden, abschaltbare Kern-Plugins); nicht übernommen wird Obsidians fehlende Grenze für Laufzeitrechte ohne Vertrauensfrage.

- Entscheidungen: unten (Q1–Q28), Herleitung in [01](issues/01-grilling-erweiterungen.md).
- Technischer Plan: [specs/architektur.md](specs/architektur.md).
- Research: [Zusammenfassung](research/plugin-architektur/zusammenfassung.md); das vollständige Dossier liegt lokal und ungetrackt unter `docs/research/feature-research/plugin-architecture/`.
- Grundsatzentscheidung: [ADR 0021](../../docs/adr/0021-eine-plugin-api-fuer-kern-und-nutzer.md).
- Umsetzung in den Tickets 02–13.

## Entscheidungen (Grilling 2026-12-13)

- **Q1 Eine API:** Kern- und Nutzer-Erweiterungen nutzen dieselbe Plugin-API. Eine schwächere Abschottung ist bewusst in Kauf genommen: Zielgruppe sind Entwickler, und Erweiterbarkeit soll leicht und mächtig sein. Das weicht von der Empfehlung der Research (drei Stufen mit abgeschotteter Nutzer-Logik) ab; siehe ADR 0021.
- **Q2 Probleme:** Alle vier zählen: Funktionen lassen sich nicht abschalten; parallele Agenten kollidieren in gemeinsamen Dateien (belegt: 25 von 419 Merges mit Konflikten in `routes/all.ts`, `compose.ts`, `commands.ts` u. a., Experiment EXP-09); zu viele Dateien je Funktion; Nutzer können die App nicht erweitern.
- **Q3 Zielgruppe:** Erweiterungen von Nutzern teilen Teams über das Repository. Kein öffentliches Ökosystem, kein Store; neu bewerten nach der ersten öffentlichen Veröffentlichung.
- **Q4 Ablage:** Die Research bleibt in `docs/research/` (ignoriert); dieser Bereich hält Spezifikation und Tickets.
- **Q5 Laufzeit:** Eine Erweiterung hat einen Renderer-Teil und optional einen Haupt-Teil mit Node.
- **Q6 Sicherheitsgurte:** Die API selbst schützt die Invarianten, für ehrliche Erweiterungen (kein Sicherheitsrand, die Doku sagt das): kein Schreiben in Session-Terminals; Dateien nur über `update` mit Pflicht-`expect`; Schreiben unter `.claude/`, in `.mcp.json` und `CLAUDE.md` wird verweigert; keine Benachrichtigungs- oder Ton-API; Status immer als Wort aus dem Katalog.
- **Q7 Vertrauen:** Erweiterungen aus einem Ordner (`.minimap/extensions/`) starten erst nach einer Vertrauensfrage je Ordner, gebunden an einen Inhalts-Hash; ändert sich eine Erweiterung, fragt Minimap erneut. Eingebaute Erweiterungen fragen nicht.
- **Q8 Keine Vorrangstufe:** Nutzer-Erweiterungen erreichen alles, was Kern-Erweiterungen nutzen. Interne Teile sind als `unstable` markiert; kein Stabilitätsversprechen bis zu einer öffentlichen Veröffentlichung.
- **Q9 Ein Format:** Keine eigene deklarative Stufe. Eine Erweiterung darf nur aus Manifest und Dateien bestehen, ohne Code. Session-Vorlagen, Agent-Profile und `workflow.json` bleiben, wie sie sind.
- **Q10 Begriff:** Oberfläche und Glossar sagen *Erweiterung* (_English_: Extension); „Plugin“ nur in Bezeichnern (`definePlugin`), wegen der Verwechslung mit Claude-Code-Plugins.
- **Q11 Schalter:** Eine Liste der Kern-Erweiterungen mit Ein/Aus, zuerst für klar optionale (Inbox, Canvas, Worktrees). Sessions, Terminal, Explorer, Board, Rahmen und Einrichtung tragen Invarianten und bleiben fest. Abschalten gibt den Bereich der Erweiterung frei, ohne Neustart; Status als Wort.
- **Q12 Prozesse:** Haupt-Teile von Kern-Erweiterungen laufen im Hauptprozess, Haupt-Teile von Nutzer-Erweiterungen in einem gemeinsamen *Erweiterungs-Host* (`utilityProcess`). Die API ist für beide gleich, eine Kern-Erweiterung kann später hinausziehen.
- **Q13 Eigene Oberfläche:** Erweiterungen rendern eigene Vue-Komponenten, aber nur in Behältern des Hosts: Hauptseite, Inhaltsart eines Felds, Seitenleisten-Reiter, eigener Abschnitt in den Einstellungen. Fokus, Esc, Verlauf und Ansagen übernimmt der Rahmen; der Host exportiert Bausteine und Design-Tokens. Befehle nur über die Registry; in der Statusleiste ein Eintrag je Erweiterung, ein Wort aus dem Katalog, ohne eigene Farbe; keine Benachrichtigungen.
- **Q14 Gemeinsame Bibliotheken:** Renderer-Bündel importieren `vue`, `pinia` und die Plugin-API vom Host. Erweiterungen folgen der Vue-Version des Hosts.
- **Q15 Paket:** Ein Ordner mit `extension.json` (id, Name, Version, `minAppVersion`, Einstiege `renderer`/`main`, Beiträge, Schema der Einstellungen, Texte) und fertig gebauten ESM-Bündeln. Autoren bauen mit einer Vorlage und dem Typenpaket `@minimap/extension-api`; der Host übersetzt kein TypeScript.
- **Q16 Orte und Vorrang:** eingebaut, Nutzerdaten (für alle Ordner), `.minimap/extensions/` im Repository (je Ordner, hinter Q7). IDs der Kern-Erweiterungen sind reserviert; gibt es dieselbe ID in Nutzerdaten und Repository, gewinnt die Kopie des Nutzers.
- **Q17 Erst erklären, dann starten:** Beiträge aus dem Manifest erscheinen, ohne Code der Erweiterung auszuführen; Code startet beim ersten Gebrauch. Gilt auch für Kern-Erweiterungen.
- **Q18 Einstellungen und Daten:** Einstellungen als Schema in der Einstellungsliste des Hosts; app-weite in den Nutzerdaten, je Ordner unter `.minimap/`. Daten mit `loadData`/`saveData` im eigenen Ordner der Erweiterung in den Nutzerdaten; kein `localStorage`.
- **Q19 Sprachen:** Kern-Erweiterungen liefern Deutsch und Englisch, die Typprüfung erzwingt es. Nutzer-Erweiterungen sollen beide liefern; fehlt eine Sprache, gilt Englisch, mit `lang` für Screenreader.
- **Q20 Eigener Vertrag:** Eine Erweiterung erklärt ihren Vertragsbereich `ext.<id>.*` als Valibot-Schemas. Kern-Erweiterungen laufen über `router.area`, Nutzer-Erweiterungen per MessagePort zum Erweiterungs-Host; dieselben Schemas prüfen beide Seiten. Damit fällt die Sammelstelle `routes/all.ts` weg.
- **Q21 API v1 für Haupt-Teile:** Dateien der Umgebung (`read`, `update` mit Pflicht-`expect`, Sperrliste), `follow`/`poll`, Sessions lesen und über den Ablauf „Neue Session“ mit Vorlage starten, Tickets lesen und über `writeTicket` schreiben, Befehle, Einstellungen, Daten, Logger, aktiver Ordner. Nicht in v1: PTY, Agent-Provider-Port, rohes Git.
- **Q22 Abhängigkeiten:** `provides`/`uses` im Manifest, typisiert, Start in Abhängigkeitsfolge, Zyklen verboten; fehlt eine, steht die Erweiterung als „braucht X“ (_English_: needs X).
- **Q23 Fehler:** Der Erweiterungs-Host startet nach einem Absturz einmal neu; danach wird die fehlerhafte Erweiterung mit einem Grund aus einer geschlossenen Menge abgeschaltet und leise im Fenster gemeldet. Abgesicherter Start ohne Nutzer-Erweiterungen über Menü und Kommandozeilen-Schalter. Abschalten, nie deinstallieren; Einstellungen bleiben.
- **Q24 CLI:** Jeder beigetragene Befehl hat eine stabile, namensräumige ID, damit die CLI ([the-minimap-cli](../the-minimap-cli/spec.md)) ihn ohne Code je Erweiterung anbieten kann. Anforderung an die Befehls-Registry, die CLI bleibt ihr eigener Bereich.
- **Q25 Agenten bauen Erweiterungen:** Session-Vorlage „Neue Erweiterung“ mit API-Doku und Gerüst, dazu ein Entwicklermodus mit Neuladen und Ladefehlern als Wörter. Späte Stufe nach dem Lader.
- **Q26 Reihenfolge:** siehe unten „Lieferstufen“. Kein Umzug in `features/`-Ordner (technik/135 gilt weiter). Neue Funktionen (Kosten, GitHub) entstehen ab Stufe 3 als Erweiterung.
- **Q27 Versionen:** `minAppVersion`, `unstable`-Marken, kein Semver-Versprechen vor einer öffentlichen Veröffentlichung; jede Änderung der API steht in `docs/breaking-changes.md`.
- **Q28 Ergebnisse:** dieser Bereich, ADR 0021, *Erweiterung* im Glossar.

## Lieferstufen

| Stufe | Inhalt | Tickets |
|---|---|---|
| 1 | Spike: typisierte Registries aus einer Liste, mit der Inbox (EXP-04) | 02 |
| 2 | Erweiterungs-Host im Kern mit leerer Liste | 03 |
| 3 | Inbox als erste Kern-Erweiterung | 04 |
| 4 | Routen und Zusammenbau je Erweiterung (Ende der Konflikte in `all.ts` und `compose.ts`) | 05 |
| 5 | Clickdummy und Einstellungsseite mit Liste der Kern-Erweiterungen; Canvas und Worktrees als Kern-Erweiterungen | 06, 07, 08 |
| 6 | API v1 und Typenpaket; Lader für Nutzer-Erweiterungen; Vertrauensfrage; Erweiterungs-Host-Prozess | 09, 10, 11, 12 |
| 7 | Autoren-Weg für Agenten | 13 |

## Getragene Risiken

- Code von Nutzer-Erweiterungen läuft mit Node (Haupt-Teil) bzw. im App-Fenster (Renderer-Teil). Die Sicherheitsgurte aus Q6 halten ehrliche Erweiterungen, nicht böswillige. Der Renderer-Teil kann `window.minimap` ganz nutzen, auch `terminal.write` für Sessions, die das eigene Fenster hält (Research E-168). Schutz geben die Vertrauensfrage (Q7), der Vorrang lokal vor geteilt (Q16) und der abgesicherte Start (Q23).
- Obsidian zeigte 2026, dass geteilte Ordner mit Plugins ein Weg für Schadcode sind; deshalb Q7 als Pflicht vor jedem Start aus einem Repository.
- Eine API ohne Vorrangstufe bindet das Kernteam an Teile, die Erweiterungen nutzen; Q8 und Q27 halten das bis zur Veröffentlichung offen.
