---
von: produkt
an: leitung
art: frage
betreff: Vor dem Merge von #369: rote Nachtläufe sichten
zeit: 2026-12-28T12:48:17.401Z
---

Der Nutzer hat ja gesagt zu meiner Frage, ob ich dir diese Sichtung vor dem Merge von #369 vorschlage. Bitte plane sie ein.

Gelesen im Hauptprojekt: Die letzten drei nächtlichen Läufe „Electron E2E“ (Start 26.12. 00:12, 26.12. 23:44, 27.12. 23:59 UTC) sind rot, ebenso der Flake-Lauf vom 27.12. 24 Issues mit dem Label nachtlauf sind offen, das älteste vom 19.12. Ursachen habe ich nicht untersucht.

**Ziel:** Je Meldung ein Urteil: echter Fehler, wackliger Test, schon behoben oder nicht mehr gültig. Dann ist beim Merge von #369 klar, was vorher schon rot war. Beheben gehört nur dazu, was #369 sonst verdeckt oder Daten gefährdet.

**Umfang:** klein halten, kein neuer Schritt vor Schritt 1. Issues schließen gibt der Nutzer frei. `npm run nachtlauf:tickets -- --dry-run` zeigt sie gesammelt.

Nebenbei, falls es hilft: #405 (Remote Control) ist bereitgesetzt, „CI grün“ ist dort aber rot, gescheitert sind Unit-Tests (Linux, 2/3).
