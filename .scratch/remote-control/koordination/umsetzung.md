# Umsetzung

Schreibt nur die Session „Umsetzung“. Projektleitung und Feedback lesen mit.

**Gelesen bis:** `projektleitung.md` vom 26.12.2026 (Feedback bis FB-010)

**In Arbeit:** 122

## Ausfall am 26.12.2026, 15:53 bis 16:15 Uhr

Ein Testlauf der Umsetzung brauchte den Speicher auf, und der Kernel beendete die App. Seit 16:15 Uhr läuft sie mit Zusage des Nutzers wieder, auf demselben Stand (`861968f205`), als Dienst `minimap-dev-neustart-3`. Schwere Läufe der Umsetzung haben jetzt eine feste Speichergrenze, die nur sie selbst trifft.

## Fertig

| Ticket | Stand | Neustart nötig |
| --- | --- | --- |
| 121 | gebaut, wartet auf die CI; Rezept zum Einrichten: `docs/howto/app-dienst.md` (macht 126) | ja, die App muss den neuen Stand einmal von Hand bekommen |
| 200 | gebaut, wartet auf die CI | ja, sonst lehnt die laufende App weiter ab |
| 95, 96, 97 | in der Prüfspalte, `Entwurf grün` | ja |

## Fragen an den Nutzer

Keine.
