---
title: "Remote Control"
description: "Sessions, Pull Requests und neue Aufträge vom Handy aus, über das lokale Netz."
epic: "remote-control"
---

# Remote Control

Der heutige Stand (Kopplung, HTTPS, Rechte, bedienbare Sessions) steht in [docs/remote-control.md](../../docs/remote-control.md).

## Pläne

- [Remote Control per CLI](specs/cli-server.md) · Server im Kern von #369, Rechte je Projekt und Live-Updates.
- [Ausbau](specs/ausbau.md): alle laufenden Sessions, Pull Requests mit Details, native Sessions starten, bessere Ansicht für Sessions, die nur lesbar sind.

## Abgrenzung

Remote Control von Claude Code selbst (claude.ai) gehört zu [always-on-agents/19](../always-on-agents/issues/19-remote-control-ohne-fenster.md).
