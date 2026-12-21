---
stage: build
---

# 06: Laufzeiten erfassen und abgleichen

**What to build:** Ein Inventar ordnet Anbieter, Ausführungen und Host-Prozesse ihren Eigentümern zu. Die Laufzeit meldet Start, Ende und Geltungsbereich mit stabiler Instanzkennung.

**Type:** task

**Plan:** [Entscheidungen D8, D11](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 03

**Status:** ready-for-agent

## Umsetzungsschnitt

In src/main/app/compose.ts und den Eigentümern von Sessions, Terminal und Workflow den Lebenszyklus an der Quelle beobachten. Die gemeinsamen Eintrittsstellen instrumentieren, ohne Anbieter intern umzubauen. Eine Instanz pro Start, Ende genau einmal, unbekannt bei Verbindungsverlust. Kein Polling von Prozesslisten.

## Abnahmekriterien

- [ ] Claude Code, Codex, Gemini, lokale Anbieter, Terminal, Workflow und Erweiterungs-Host sind je nach Installation auffindbar. Ein fehlender Anbieter steht als nicht verfügbar da.
  - Prüfung: standard · Das Inventar unterscheidet nicht installiert und beendet · manual
- [ ] Ein Codefund allein gilt nie als laufende Instanz. Ein unerwartetes Ende wechselt auf unbekannt und wird beim nächsten Abgleich korrigiert.
  - Prüfung: standard · Nach Hostabbruch wird kein veralteter Aktivstatus gezeigt · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Zwei Testanbieter starten und beenden, Hostabbruch simulieren und Inventar nach Neustart vergleichen · manual

## Comments

21.12.2026 · Übergabe an den Autopilot. Registrierung je Start mit Testanbietern.
