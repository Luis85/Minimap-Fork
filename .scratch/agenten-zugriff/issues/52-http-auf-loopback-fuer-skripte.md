# 52: HTTP auf Loopback für Skripte

**What to build:** Ein Skript ruft die Operationen des Katalogs über HTTP auf Loopback mit einem Client-Token, durch dasselbe Tor wie die CLI.

**Type:** task

**Blocked by:** 51, 43, app-rahmen/119

**Status:** needs-info — wartet auf den Entwurf des HTTP-Gesichts

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 71

**Anforderungen:** A3, A11

## Abnahmekriterien

- [ ] Ein Aufruf über HTTP antwortet mit derselben Hülle und denselben Gründen wie die CLI mit `--json`; ein Strom kommt als fortlaufende Antwort.
  - Prüfung: standard · Test: gleiche Operation über beide Wege · manual
- [ ] Der Server bindet nur an Loopback und ist ab Werk aus; ein Aufruf mit fremdem `Host` oder `Origin` wird abgewiesen.
  - Prüfung: critical · Test mit gefälschten Kopfzeilen · manual
- [ ] Der Schalter ist eine Einstellung, die Rechte trägt.
  - Prüfung: critical · Test: Schreiben nur als `owner` · manual

## Comments
