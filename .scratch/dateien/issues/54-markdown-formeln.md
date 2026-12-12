---
stage: build
---

# 54: Mathematik offline mit KaTeX anzeigen

**What to build:** Inline- und Blockformeln bleiben auch ohne Verbindung lesbar.

**Type:** task

**Blocked by:** 45

**Status:** ready-for-agent

M2 · Markdown-Elemente · [Spezifikation, Q21, Q84, Q90](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] KaTeX wird nur bei Bedarf geladen. Lizenz und Einstiegskosten sind geprüft. Fehler lassen die Quelle sichtbar.
- [ ] Fehlerhafte Formel, Währungszeichen, Code und große Gleichung im schmalen Feld testen.

## Comments

- fc0f4fcef gebaut in Welle 8, Prüfung am Ende.
- 33 Unit-Tests, Chromium offline, Build und Einstiegsbudget erfolgreich. KaTeX und die Schriften werden bei Bedarf geladen. [Größen und Lizenzen](../../../docs/markdown-erweiterungen.md).
