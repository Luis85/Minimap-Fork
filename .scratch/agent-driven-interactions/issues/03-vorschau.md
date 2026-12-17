---
stage: build
---

# 03: Custom-Seite in einem eigenen Gast ausführen

**What to build:** Prüfe BrowserHost mit einer separaten Gast-Policy und einem lokalen Testpaket. Verweigere die Ausführung, falls die Isolation nicht hergestellt werden kann.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [Q1, Q30–31, Q72, Q81](../specs/entscheidungen.md) · [Auftrag 03](../specs/uebergabe.md#auftrag-03) · [Rechte und Isolation](../specs/sicherheit.md) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

Testgrenze: Nutze src/main/adapters/electron/browser-host.ts und einen eigenen Gast mit eigener Policy. Starte keine Entwicklungsseite des Nutzers.

## Abnahmekriterien

- [ ] Die Eignung von BrowserHost und Gast-Policy ist mit einem Versuch dokumentiert. Ein lokales HTML-Paket mit CSS und JavaScript funktioniert offline.
- [ ] Negative Tests belegen getrennte Partitionen, blockierte Navigation, Netz-, Datei-, Node- und App-Zugriffe.
- [ ] Ein Prüf-Gast kann eine Auswahl simulieren, aber keine produktive Antwort erzeugen.

## Comments

- 2026-12-17: Vom Nutzer zur Umsetzung freigegeben (implement-feature, Lauf bis zur manuellen Prüfung 05). Branch feature/agent-driven-interactions, Ziel: PR-Branch codex/agent-driven-interactions.
- 2026-12-17: Gebaut in Welle 2, Prüfung am Ende. Commits be342b32b, 956f90be1, dde32cdf2, 9be8fd4bc, 6354d2162, 3700b8a45. Versuch und Grenzen in `research/gast-isolation.md`. Eigene Policy und zweiter BrowserHost statt neuer Quellenart; SDK `minimap` nur mit `select` und `request`. Grenzen: Öffnen 4,6–5,7 s je Gast unter Windows, keine Rücklesung der `webPreferences` (Electron 45), Partitionen leben bis Programmende, App-Wächter kennen den zweiten Host noch nicht (04).
