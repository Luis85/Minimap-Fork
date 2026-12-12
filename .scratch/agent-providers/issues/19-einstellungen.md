---
stage: build
---

# 19: Einrichtung und Anbietereinstellungen integrieren

**What to build:** Erkennung, überspringbare Einrichtung, Vorgaben, Status, Pfad, Versionshilfe und Verbindungen anbieten.

**Type:** task

**Blocked by:** 05, 13

**Status:** ready-for-agent

[Grundlage](../specs/bedienung.md) · [Lieferplan](../specs/lieferplan.md) · Codex-Terminal und Alltag

## Abnahmekriterien

- [ ] Eine fehlende Installation verhindert weder Explorer noch Board. Login und lokale Pfadprüfung sind getrennt je Art bedienbar.
- [ ] Deaktivierung bei laufender Arbeit verlangt eine Entscheidung. Ein geänderter Pfad beeinflusst nur neue Starts.

## Comments

12. Dezember 2026 · Bei konkurrierenden Einstellungen muss die erwartete Fassung noch aktuell sein. Getestet mit veralteter Speicheranfrage und neuen Sperren. Die Vorschau zeigt lokale Angaben. Die Prüfung des Direktstarts ist auf den Programmpfad begrenzt.

12. Dezember 2026 · Welle 4, 89b75f2b2 und 5c09faef7. 32 Node- und zwei DOM-Tests. Der eigene Pfad gilt für das direkte Terminal. Der native Adapter behält den qualifizierten Zugang. Gemeinsame Prüfung folgt.
