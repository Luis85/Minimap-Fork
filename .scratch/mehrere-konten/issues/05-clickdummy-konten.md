---
description: "Clickdummy für die Kontenliste in den Einstellungen und die Kontowahl im Startdialog."
---
# 05: Clickdummy Kontenliste und Kontowahl

**What to build:** Ein Clickdummy aus den echten Komponenten zeigt die Kontenliste unter Einstellungen › Anbieter und die Kontowahl im Startdialog mit allen Kontozuständen.

**Type:** prototype

**Status:** ready-for-human

**Plan:** [Entwurf](../specs/konten.md) Q7, Q13, Q20, Kontozustände · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Die Kontenliste zeigt drei Claude-Konten, Codex mit zwei Zugängen und Ollama ohne Konto, jeweils mit Kontozustand als Wort und Kontingentfenstern, ohne E-Mail.
  - Prüfung: review · Szenen im Clickdummy · studio
- [ ] Alle sechs Kontozustände aus dem Entwurf sind als Szene zu sehen.
  - Prüfung: standard · Szenenliste vollständig · studio
- [ ] Hinzufügen, Umbenennen, Entfernen (auch abgelehnt bei laufender Session) und Anmelden sind als Ablauf klickbar.
  - Prüfung: review · Ablauf im Clickdummy · studio
- [ ] Der Startdialog zeigt die Kontowahl nur bei mehr als einem Konto, vorbelegt mit dem Standardkonto des Ordners. Nicht bereite Konten sind mit Zustand zu sehen und nicht wählbar.
  - Prüfung: review · Szene Startdialog · studio
- [ ] Der Clickdummy enthält keine erklärenden Hinweissätze.
  - Prüfung: review · Sichtung durch den Nutzer · manual

## Comments

2026-12-20: Prototyp, der Nutzer sichtet ihn; der Autopilot nimmt nur task und bug.
