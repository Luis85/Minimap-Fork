---
title: "Remote Control"
description: "Sessions, Pull Requests und neue Aufträge vom Handy aus, über das lokale Netz."
epic: "remote-control"
---

# Remote Control

Der heutige Stand (Kopplung, HTTPS, Rechte, bedienbare Sessions) steht in [docs/remote-control.md](../../docs/remote-control.md).

## Pläne

- [Factories in Remote Control](specs/factory-am-handy.md) · Vom Anliegen am Handy bis zur Freigabe, auch ohne Git. Tickets 314, 560 und workflow-board/101.
- [Agentenzentrierte Chats](specs/zielbild/system-design/stand-09/implementierungsplan.md) · Hauptchat, gemeinsame Sessions und Archiv am Handy, Tickets 518 bis 526.

- [Remote Control per CLI](specs/cli-server.md) · Server im Kern von #369, Rechte je Projekt und Live-Updates.
- [Server als Engine](specs/server-als-engine.md): der Server als Kern, App, CLI, Terminals und Handy als Clients, interaktiv oder im Hintergrund.
- [Gemeinsames Terminal](specs/gemeinsames-terminal.md): eine Shell, die das Handy startet und die auch das Standardterminal am Rechner zeigt.
- [Zielbild](specs/zielbild/README.md) (Entwurf, #386): Sitemap, Informationsarchitektur und User Flows der Handyseite über alle Entwürfe.
- [User Feedback](specs/user-feedback.md) · [Clickdummy](prototype/user-feedback/README.md) für den Weg vom Feedback-Chat zum öffentlichen GitHub-Issue.
- [Backlog](specs/backlog.md) (Entwurf): Feature-Backlog, Planung und Arbeitsstände auf Basis lokaler Markdown-Dateien.
- [Ausbau](specs/ausbau.md): alle laufenden Sessions, Pull Requests mit Details, native Sessions starten, bessere Ansicht für Sessions, die nur lesbar sind.
- [Vom Chat zum PR-Stack](specs/pr-stack.md) · [Clickdummy](prototype/pr-stack/README.md) · #385

## Entscheidungen zum Gedankenbaum (#385)

1. Der erste Chat bleibt die Wurzel des gesamten Baums. Chats und PRs können weitere Zweige tragen.
2. Ein Zettel steht für genau einen Chat oder PR und zeigt einen kurzen Kerngedanken. Die Unterhaltung öffnet sich erst beim Antippen.
3. Auf dem Handy lässt sich zwischen Liste und frei verschiebbarer Karte wechseln. Beide zeigen denselben Baum.
4. Vom aktuellen Chat oder PR aus muss jederzeit nachvollziehbar sein, wie der Gedanke vom ersten Chat aus entstanden ist. Das gilt auch bei verschobener Karte und im geöffneten Zettel.

Quelle für 1–4 ist die Designrunde mit dem Nutzer zu #385. Querverweise und die Anordnung der Zettel sind Vorschläge zur Erprobung.

## UI-Bibliothek für Remote Control

Entscheidung vom 26.12.2026 für [#386](https://github.com/MichaelKayos/Minimap/pull/386). Der mobile Client und der Clickdummy des Zielbilds verwenden [Nuxt UI für Vue](https://ui.nuxt.com/docs/getting-started/installation/vue) (`@nuxt/ui`). Der Styleguide beschreibt das gemeinsame Theme. Das Design-System zeigt, wie die Komponenten für Remote Control eingesetzt und bei Bedarf ergänzt werden.

Die Integration bleibt auf die Handyseite mit ihrem [eigenen Vite-Build](../../vite.config.phone.ts) und ihren Clickdummy begrenzt. Für die [Desktop-Komponentenbibliothek](../oberflaechen-architektur/specs/komponenten-bibliothek.md) gilt weiterhin Entscheidung 9.

## Abgrenzung

Remote Control von Claude Code selbst (claude.ai) gehört zu [always-on-agents/19](../always-on-agents/issues/19-remote-control-ohne-fenster.md).
