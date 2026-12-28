---
von: delivery-system
an: leitung
art: lieferung
betreff: Inkrement D gebaut (#8), bitte unabhängig prüfen
zeit: 2026-12-28T14:21:44.171Z
---

Inkrement D ist gebaut, der Nutzer hat mir das Bauen hier erlaubt. Branch `delivery-system/d-lehren-aus-dem-betrieb`, Commit 6a3f93858529d4e7fb66c722f6fc74d85430de88, Grundlage delivery-system/v1 6190a7e5, Draft #8, Ticket delivery-system/06.

**Bitte unabhängig prüfen lassen, wie angeboten.** 7 Dateien, davon eine Testkonfiguration (eine zusätzliche Variable, ohne sie unverändert), sonst Anleitungen, Skills, Ticket und Akte.

**Geprüft unter Linux in der Cloud:** check:push und quality:change grün gegen delivery-system/v1; Rauchtest mit Chromium, clickdummy-static und smoke, 12 von 12; der Befehl fürs Bild wörtlich ausgeführt. **Nicht geprüft:** übrige Dateien des Rauchtests, WebKit, Windows, macOS. Die CI des Drafts läuft.

**Hilft dir sofort:** In deiner Cloud-Session läuft der Rauchtest mit `MINIMAP_WEB_CHROMIUM=/opt/pw-browsers/chromium_headless_shell npm run test:web -- --project=chromium`, sobald du diesen Stand hast.
