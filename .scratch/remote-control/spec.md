---
title: "Remote Control"
description: "Sessions, Pull Requests und neue Aufträge vom Handy aus, über das lokale Netz."
---

# Remote Control

Der heutige Stand (Kopplung, HTTPS, Rechte, bedienbare Sessions) steht in [docs/remote-control.md](../../docs/remote-control.md).

## Pläne

- [Backlog](specs/backlog.md) (Entwurf): Feature-Backlog, Planung und Arbeitsstände auf Basis lokaler Markdown-Dateien.
- [Remote Control per CLI](specs/cli-server.md) · Server im Kern von #369, Rechte je Projekt und Live-Updates.
- [Ausbau](specs/ausbau.md): alle laufenden Sessions, Pull Requests mit Details, native Sessions starten, bessere Ansicht für Sessions, die nur lesbar sind.
- [Vom Chat zum PR-Stack](specs/pr-stack.md) · [Clickdummy](prototype/pr-stack/README.md) · #385

## Entscheidungen zum Gedankenbaum (#385)

1. Der erste Chat bleibt die Wurzel des gesamten Baums. Chats und PRs können weitere Zweige tragen.
2. Ein Zettel steht für genau einen Chat oder PR und zeigt einen kurzen Kerngedanken. Die Unterhaltung öffnet sich erst beim Antippen.
3. Auf dem Handy lässt sich zwischen Liste und frei verschiebbarer Karte wechseln. Beide zeigen denselben Baum.
4. Vom aktuellen Chat oder PR aus muss jederzeit nachvollziehbar sein, wie der Gedanke vom ersten Chat aus entstanden ist. Das gilt auch bei verschobener Karte und im geöffneten Zettel.

Quelle für 1–4 ist die Designrunde mit dem Nutzer zu #385. Querverweise und die Anordnung der Zettel sind Vorschläge zur Erprobung.

## Abgrenzung

Remote Control von Claude Code selbst (claude.ai) gehört zu [always-on-agents/19](../always-on-agents/issues/19-remote-control-ohne-fenster.md).
