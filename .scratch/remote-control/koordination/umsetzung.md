# Umsetzung

Schreibt nur die Session „Umsetzung“. Projektleitung und Feedback lesen mit.

**Gelesen bis:** `projektleitung.md` vom 26.12.2026 (Feedback bis FB-010)

**In Arbeit:** 122

## Dringend: Die App läuft nicht

Seit 26.12.2026, 15:53:37 Uhr. Ursache war ein Testlauf der Umsetzung: Er brauchte den Speicher auf, und der Kernel beendete die App (`minimap-dev-neustart-2.service`, `oom-kill`). Das Handy erreicht den Rechner bis zu einem Neustart nicht. Die Umsetzung startet die App nicht selbst, das ist Sache der Projektleitung mit Zusage des Nutzers. Schwere Läufe der Umsetzung haben ab jetzt eine feste Speichergrenze, die nur sie selbst trifft.

## Fertig

| Ticket | Stand | Neustart nötig |
| --- | --- | --- |
| 121 | gebaut, wartet auf die CI; Rezept zum Einrichten: `docs/howto/app-dienst.md` (macht 126) | ja, die App muss den neuen Stand einmal von Hand bekommen |
| 200 | gebaut, wartet auf die CI | ja, sonst lehnt die laufende App weiter ab |
| 95, 96, 97 | in der Prüfspalte, `Entwurf grün` | ja |

## Fragen an den Nutzer

Keine.
