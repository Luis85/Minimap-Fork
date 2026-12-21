# 06: Laufzeiten erfassen und abgleichen

**What to build:** Ein Inventar ordnet Anbieter, Ausführungen und Host-Prozesse ihren Eigentümern zu. Die Laufzeit meldet Start, Ende und Geltungsbereich mit stabiler Instanzkennung.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 03

**Status:** needs-triage

## Abnahmekriterien

- [ ] Claude Code, Codex, Gemini, lokale Anbieter, Terminal, Workflow und Erweiterungs-Host sind je nach Installation auffindbar. Ein fehlender Anbieter steht als nicht verfügbar da.
  - Prüfung: standard · Das Inventar unterscheidet nicht installiert und beendet · manual
- [ ] Ein Codefund allein gilt nie als laufende Instanz. Ein unerwartetes Ende wechselt auf unbekannt und wird beim nächsten Abgleich korrigiert.
  - Prüfung: standard · Nach Hostabbruch wird kein veralteter Aktivstatus gezeigt · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Zwei Testanbieter starten und beenden, Hostabbruch simulieren und Inventar nach Neustart vergleichen · manual

## Comments
