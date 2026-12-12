---
stage: build
---

# 15: Portabilität und Dokumentation

**What to build:** Standard-XML und Minimap-Paket sind getrennte Exportwege. Das Paket enthält Manifest, Abhängigkeiten und Dokumentation ohne lokale Freigaben, Historie oder Geheimnisse.

**Type:** task

**Blocked by:** 07, 10

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q17–18, Q61–65, Q69 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Standard-XML und Minimap-Paket sind getrennte Exportwege. Das Paket enthält Manifest, Abhängigkeiten und Dokumentation ohne lokale Freigaben, Historie oder Geheimnisse.
- [ ] Import prüft Pfade und Zuordnungen vor Übernahme. Persönliche Vorlagen benötigen pro Projekt Aktivierung.
- [ ] Dokumentation und Versionsvergleich enthalten Ein- und Ausgaben, Aufgaben, Rechte, Regeln, Abhängigkeiten und Änderungen. Markdown-Export ist geprüft.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · c66677d4f · gebaut in Welle 5, Prüfung am Ende.
