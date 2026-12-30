# 15: Ein Check liefert genau ein Ergebnis

**What to build:** Ein Check ist eine Behauptung, die stimmt oder nicht. Jeder abgeschlossene Lauf trägt genau ein Ergebnis, `passed` oder `failed`, in den Daten und im Ablauf.

Plan: [Lokale Checks](../spec.md), E8

**Type:** task

**Blocked by:** 04, 07

**Status:** ready-for-agent

## Hinweise

- Heute stehen Fortschritt und Ergebnis in einem Feld `state` (`running`, `held`, `passed`, `failed`, `cancelled`, `broken`; `src/shared/checks/results.ts`). Dass ein Lauf nur ein Ergebnis hat, folgt nur aus der Rechnung über den Exit-Code.
- Fortschritt und Ergebnis trennen: `result` gibt es nur bei einem abgeschlossenen Lauf. Abgebrochen, wartend und ohne Exit-Code beendet haben keines und gelten nie als bestanden.
- Eine Gruppe hat ein eigenes Ergebnis: bestanden, wenn alle ihre Checks bestanden sind. Die Ergebnisse der Teile bleiben bei den Teilen.
- Die Ausgabe eines Skripts ist Beleg, kein Ergebnis. Sie ändert es nie.
- Aufbewahrte Zeilen älterer Läufe bleiben lesbar.

## Abnahmekriterien

- [ ] Das Schema lässt kein Ergebnis bei einem offenen, abgebrochenen oder ungeklärten Lauf zu und bei einem abgeschlossenen genau eines.
  - Prüfung: critical · Unit-Test · manual
- [ ] Ein eingetragenes Ergebnis ändert sich nicht mehr. Wer erneut prüft, startet einen neuen Lauf.
  - Prüfung: critical · Unit-Test · manual
- [ ] Je Check, Fassung und Commit gilt genau ein Ergebnis, das des jüngsten Laufs. Übersicht, Pull Request, Pflicht, Handy und `checks.results` nennen dasselbe.
  - Prüfung: critical · Unit-Test · manual
- [ ] Eine Gruppe, auch eine verschachtelte, liefert ein Ergebnis nach außen. Fehlt das eines Teils, ist sie nicht bestanden.
  - Prüfung: critical · Unit-Test · manual

## Comments

- 2026-12-30 · Aus dem Wunsch des Nutzers geschnitten (Wortlaut in der Spec, E8 und E9).
