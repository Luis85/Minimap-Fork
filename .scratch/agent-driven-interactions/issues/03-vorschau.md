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
