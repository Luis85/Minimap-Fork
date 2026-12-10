---
title: "Always on Agents"
description: "Let an agent loop automatically implement your ready tickets."
epic: "agentic-development"
---

# Always on Agents

Ein **Wächter** sieht die Tickets eines Ordners, die zur Umsetzung freigegeben sind, und übergibt sie einzeln an einen **Orchestrator**. Der setzt das Ticket in einem eigenen Worktree vollständig um, bis es in der Prüfspalte steht. Die Sessions, die dabei entstehen, sind normale Sessions: Sie erscheinen im Session-Raster, im Session-Baum und in der Worktree-Ansicht wie jede andere.

Stand: Entwurf vom 2026-12-10, vor dem Grilling. Was unter „Festgelegt“ steht, hat der Nutzer so vorgegeben; alles andere ist offen.

## Ausgangslage

- **Konzept außerhalb von Minimap:** `C:\Projects\always-on-agents\docs\concept` (Revision 0.2, 2026-11-17) beschreibt einen eigenständigen „Always-on Agent Workspace“: Docker-Host, Rust-Controller mit SQLite, Obsidian-Vault als Ein- und Ausgang, Codex, Claude Code und Ollama als Anbieter, ein Kostenbuch je Modellaufruf und ein nächtliches „Dreaming“. Dieser Bereich portiert die Idee auf Minimap und passt sie an.
- **In Minimap vorhanden:** Workflow-Board mit Spalten und Status (`.minimap/workflow.json`), Sessions an Tickets mit Zielspalte (`sessionTarget`, hier `build`), Session-Vorlagen (`.minimap/templates/`), die Prüfspalte (`verify`) als Ende einer Umsetzung (`docs/agents/issue-tracker.md`, „Closing implementation tickets“) und der Skill `implement-ticket`, der als Orchestrator mit Subagents ein Ticket in einem eigenen Worktree bis in die Prüfspalte bringt, dabei aber den Nutzer an mehreren Stellen fragt.
- **Geplant, nicht gebaut:** Worktrees aus der App (`worktree-management`, Tickets 04, 06, 07 und 12 sind `ready-for-agent`). Minimap legt Worktrees selbst an, merged nie und räumt nie von selbst auf.
- **Verwandt:** `dreaming-and-agentic-improvement` (das Projekt verbessert sich aus der Arbeit seiner Sessions), `kosten` (Tokens und geschätzte Kosten je Ticket, ausdrücklich ohne Budgets), `message-inbox` (Nachrichten von Agenten an den Nutzer), `the-minimap-cli`.

## Festgelegt (Vorgabe des Nutzers)

- **Auslöser:** Ein Ticket ist für die automatische Umsetzung vorbereitet, sobald es in einer bestimmten Spalte steht, je nach Konfiguration „Bereit“ (`ready`) oder „Bauen“ (`build`).
- **Wächter und Orchestrator:** Ein Wächter holt solche Tickets selbständig ab und gibt sie an einen Orchestrator. Der Orchestrator kümmert sich um die vollständige Umsetzung in einem Worktree.
- **Einstieg:** Ein neuer Knopf im Kopf des Session-Rasters („Alle Sessions“) öffnet die Konfiguration dieses Features in einem Dialog.
- **Sichtbarkeit:** Sessions, die darüber starten, erscheinen ganz normal in den Session-Übersichten.
- **Verwandtschaft:** Das Feature ist eng mit `dreaming-and-agentic-improvement` verwandt.

## Entscheidungen (Grilling 2026-12-10)

- **Auslöser** (Q1): eine einstellbare Auslöserspalte, ab Werk „Bereit“ (`ready`). Beim Abholen rückt das Ticket wie bei jedem Session-Start in die Zielspalte (`sessionTarget`, ab Werk „Bauen“); das ist zugleich der Anspruch.
- **Welche Tickets** (Q2): nur Typ `task` und `bug`, alle `Blocked by` `resolved`, keine laufende Session am Ticket. Wayfinding-Tickets (`research`, `prototype`, `grilling`) und `review` bleiben liegen, ebenso `needs-triage` und `needs-info`, auch wenn sie per `stage` in der Auslöserspalte stehen.
- **Geltungsbereich** (Q3): eingeschaltet je Ordner; ab Werk alle Features, im Dialog auf Features oder Epics einschränkbar.
- **Konfiguration** (Q4): nur lokal je Rechner im Benutzerdatenordner, nicht in `workflow.json`.
- **Orchestrator** (Q5): Minimap ruft selbst kein Modell auf. Sie beobachtet, beansprucht und startet eine normale Session mit einer Session-Vorlage; diese Session ist der Orchestrator. Eingebaute Vorlage „Automatisch umsetzen“ an einem neuen Einstieg `auto-ticket`, ersetzbar über `.minimap/templates/` (Minimap selbst: `/implement-ticket {{file}}`).
- **Ohne Nutzer entscheiden** (Q6): Basis ist der aktuelle `HEAD` des Hauptordners, das Ergebnis bleibt auf dem Worktree-Branch `minimap/<feature>/<nn-slug>`. Minimap legt den Worktree vor dem Start an; im Automatikbetrieb immer mit Worktree. Die Session fragt nur bei echter Unklarheit und steht dann auf *braucht dich*.
- **Ende eines Laufs** (Q7): Ticket in der Prüfspalte (`stage: verify`). Worktree und Branch bleiben, kein Merge, kein Aufräumen. Ist der Check rot, bleibt das Ticket in „Bauen“ mit Kommentar; kein automatischer neuer Versuch.
- **Gleichzeitigkeit** (Q8): ab Werk 1, einstellbar bis 4. Nur eine Session mit Status *läuft* belegt einen Platz; *braucht dich* und *frei* geben ihn frei.
- **Reihenfolge** (Q9): Epic-Reihenfolge, dann Feature alphabetisch, dann kleinste Ticketnummer.

## Aus dem Konzept

Übernehmen (Kandidaten, im Grilling zu bestätigen):

- **Ein Weckvorgang ist begrenzt:** holen, Kontext aufbauen, arbeiten, Stand festhalten, zurückgeben. Wer nichts zu tun hat, ruft kein Modell auf („No inference runs solely to check the queue“): Der Wächter liest Dateien, nicht Claude.
- **Beanspruchen statt doppelt starten:** Ein abgeholtes Ticket ist sichtbar beansprucht, ein zweiter Wächter oder Neustart startet es nicht noch einmal. Im Konzept per Lease mit Ablauf; in Minimap naheliegend über `**Status:** claimed` und `stage`.
- **Gleichzeitigkeit:** Ab Werk eine Umsetzung zur Zeit, einstellbar.
- **Fragen statt raten:** Braucht der Orchestrator eine Entscheidung, hält er an und fragt (Konzept: `ask_owner`, Entscheidungskarte). In Minimap ist das der Status *braucht dich* der Session und, später, die `message-inbox`.
- **Grenzen je Lauf:** Zeit, Versuche, Wiederholungen bei Fehlern (Konzept: 3 Versuche, 10 Minuten, 12 Läufe je Tag).
- **Pause und Abbrechen:** Pausieren stoppt neue Abholungen, laufende Arbeit bleibt.
- **Wiederaufnahme nach Neustart:** beanspruchte, aber verwaiste Tickets werden erkannt, nicht stillschweigend neu gestartet.
- **Lernspur getrennt:** Abgeschlossene Läufe liefern Material für Dreaming; Dreaming löst sich nicht selbst aus.

Weglassen (Kandidaten):

- Docker-Host, Rust-Controller, SQLite-Warteschlange, signierte Ereignisse von außen, Obsidian-Vault: Minimap ist die App, die Tickets unter `.scratch/` sind die Warteschlange („Files are the truth“).
- Codex und Ollama: Minimap startet nur `claude`.
- Kostenbuch je Modellaufruf, OpenTelemetry-Empfänger, Budgets: `kosten` zeigt Summen je Ticket und sieht keine Budgets vor.
- Freigabe einzelner Schreibvorgänge mit Diff: Der Orchestrator arbeitet im Worktree auf eigenem Branch; zusammenführen tut weiter der Nutzer.

## Offene Fragen (für das Grilling)

1. **Auslöser genau:** Welche Spalte oder welcher Status, und wo wird das eingestellt? Welche Tickets sind ausgenommen (`Blocked by` offen, Typ `bug`, `research`, `grilling`, `prototype`, `review`, Status `needs-info`)? Nur bestimmte Features oder Epics?
2. **Beanspruchen:** Wohin schreibt der Wächter den Anspruch (Hauptordner oder Worktree), damit kein Ticket zweimal startet und der Merge keinen Konflikt bringt (`worktree-management` Q10)?
3. **Wächter:** Lebt er nur, solange Minimap läuft, oder auch ohne geöffnetes Fenster (Sessions laufen weiter, wenn das Fenster zu ist)? Wie verhält er sich nach einem Neustart?
4. **Orchestrator:** Eine Vorlage, die `implement-ticket` aufruft, oder ein eigener Ablauf? `implement-ticket` fragt nach Basis-Branch und Ziel des Ergebnisses und grillt offene Punkte. Was gilt, wenn niemand da ist?
5. **Form der Session:** interaktive Session im eingebetteten Terminal oder Hintergrund-Session (`claude --bg`)? Welcher Berechtigungsmodus? Woran erkennt man eine automatisch gestartete Session (Herkunft, Gestartet aus)?
6. **Ende eines Laufs:** in der Prüfspalte (`verify`), Worktree bleibt, kein Merge, kein Aufräumen? Was passiert bei rotem `npm run check`?
7. **Fragen und Fehler:** Session steht auf *braucht dich*: wartet der Wächter, startet er das nächste Ticket, oder gibt er das Ticket zurück? Wie erfährt der Nutzer davon, ohne dass es aufdringlich wird?
8. **Grenzen:** Wie viele Umsetzungen gleichzeitig (der Rechner hat 7 GB, nie zwei `npm run check` nebeneinander)? Zeit- oder Mengengrenzen je Tag? Ruhezeiten?
9. **Konfiguration:** lokal je Rechner oder in `workflow.json` fürs Team? Ein eingecheckter Schalter würde den Wächter bei allen einschalten.
10. **Der Dialog:** Was steht darin (an/aus, Spalte, Features, Gleichzeitigkeit, Vorlage, Modell, Effort, Berechtigungsmodus), und wie zeigt der Knopf den Zustand als Wort (etwa „Wächter läuft · 1 Ticket“)?
11. **Reihenfolge:** Welches Ticket zuerst: Nummer, Feature, Epic, Alter, Priorität?
12. **Abgrenzung zu Dreaming:** Was liefert ein Lauf an Dreaming (Transkript, Ergebnis, Korrekturen im Review)? Ist der Wächter derselbe Mechanismus, der nachts Dreaming startet?
13. **Abhängigkeiten:** Braucht dieser Bereich `worktree-management` 04, 06, 07 und 12 zuerst?

## Tickets

[issues/](issues/)
