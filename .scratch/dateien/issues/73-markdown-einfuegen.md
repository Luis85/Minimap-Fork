---
stage: build
---

# 73: Bilder aus Zwischenablage und Ablage einfügen

**What to build:** Screenshots und abgelegte Bilder erhalten einen eindeutigen Namen und einen relativen Link.

**Type:** task

**Blocked by:** 48, 65

**Status:** ready-for-agent

M4 · Editor · [Spezifikation, Q56, Q83](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Konfigurierbarer Ordner mit sicherem Standard aus Q56. Keine Überschreibung, keine Bildlöschung beim Entfernen des Links.
- [ ] Kollision, unzulässigen Pfad und fehlgeschlagenen Schreibvorgang testen. Bei Fehler bleibt der Entwurf unverändert.

## Comments

- a07365c46 gebaut in Welle 9, Prüfung am Ende.
- 52c6ad251 und 155ba46bb. 29 gezielte Tests nach der Integration mit Entwürfen. Den Ordner merkt sich die offene Editorinstanz. Der Browsertest des Verlaufs mit Bild erreicht wieder 180 px.
