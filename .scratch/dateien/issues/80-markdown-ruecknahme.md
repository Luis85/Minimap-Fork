---
stage: build
---

# 80: Änderungen prüfen oder gezielt zurücknehmen

**What to build:** Sichtung, Sammelprüfung und Rücknahme sind getrennte Aktionen.

**Type:** task

**Blocked by:** 76, 79

**Status:** ready-for-agent

M5 · Dokumentänderungen · [Spezifikation, Q45](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Prüfen schreibt nichts in die Datei. Rücknahme prüft die aktuelle Version, erhält andere Änderungen und ist umkehrbar.
- [ ] Zwischenzeitlichen Schreibzugriff und Rückgängig testen. Nur die ausgewählte Änderung darf zurückgesetzt werden.

## Comments

- 6d16b39fc gebaut in Welle 10, Prüfung am Ende.
- 51 ausgeführte Tests bestanden, vier Windows-Skips. Rücknahme und Rückgängig arbeiten auf dem geprüften Stand im Entwurf. Prüfung erzeugt einen lokalen Prüfstand.
