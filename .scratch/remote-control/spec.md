---
title: "Remote Control"
description: "Sessions, Pull Requests und neue Aufträge vom Handy aus, über das lokale Netz."
---

# Remote Control

Der heutige Stand (Kopplung, HTTPS, Rechte, bedienbare Sessions) steht in [docs/remote-control.md](../../docs/remote-control.md).

## Pläne

- [User Feedback](specs/user-feedback.md) · [Clickdummy](prototype/user-feedback/README.md) für den Weg vom Feedback-Chat zum öffentlichen GitHub-Issue.
- [Backlog](specs/backlog.md) (Entwurf): Feature-Backlog, Planung und Arbeitsstände auf Basis lokaler Markdown-Dateien.
- [Ausbau](specs/ausbau.md): alle laufenden Sessions, Pull Requests mit Details, native Sessions starten, bessere Ansicht für Sessions, die nur lesbar sind.

## UI-Bibliothek für Remote Control

Entscheidung vom 26.12.2026 für [#386](https://github.com/MichaelKayos/Minimap/pull/386). Der mobile Client und der Clickdummy des Zielbilds verwenden [Nuxt UI für Vue](https://ui.nuxt.com/docs/getting-started/installation/vue) (`@nuxt/ui`). Der Styleguide beschreibt das gemeinsame Theme. Das Design-System zeigt, wie die Komponenten für Remote Control eingesetzt und bei Bedarf ergänzt werden.

Die Integration bleibt auf die Handyseite mit ihrem [eigenen Vite-Build](../../vite.config.phone.ts) und ihren Clickdummy begrenzt. Für die [Desktop-Komponentenbibliothek](../oberflaechen-architektur/specs/komponenten-bibliothek.md) gilt weiterhin Entscheidung 9.

## Abgrenzung

Remote Control von Claude Code selbst (claude.ai) gehört zu [always-on-agents/19](../always-on-agents/issues/19-remote-control-ohne-fenster.md).
