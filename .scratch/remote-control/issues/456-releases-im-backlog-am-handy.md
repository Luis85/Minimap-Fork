# 456: Releases als Ansicht im Backlog am Handy

**What to build:** Der Umschalter im Backlog am Handy bekommt die Ansicht „Releases“. Sie zeigt und ändert dieselben Releases, die es am Rechner schon gibt.

**Type:** task

**Blocked by:** 451, releases/14, releases/15

**Status:** needs-triage

Meldung: FB-163 · Verwandt: 451 (Umschalter), 452 (Meilensteine), 453 (Umsetzungspläne), 454 (Aufnahmeknopf je Ansicht), releases/04, 07, 08, 10 und 11 (Releases am Rechner)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Milestones sind etwas eigenes. Releases müssen dann auch eine Backlog View werden“

**Nutzen:** Unterwegs ist zu sehen, was in die nächste Version kommt und was dafür noch fehlt, und man plant gleich um.

## Befund

**Belegt** (nur gelesen):

- Am Rechner gibt es Releases mit Version, Name, Zieldatum, Status, Umfang, Fortschritt, Risiken, Freigabekriterien und Release Notes. Jedes ist eine Datei unter `.scratch/releases/plan/`; geschrieben wird erst nach einem Diff.
- Die Handyseite kennt diese Releases nicht.
- Lesen und Schreiben ohne Fenster kommt mit releases/14 und 15. Beide sind freigegeben, aber nicht als gebaut markiert. Ohne sie fehlt am Server ohne Fenster der Zugang.

## Abnahmekriterien

- [ ] Die Ansicht zeigt offene Releases mit Version, Name, Zieldatum, Status und Fortschritt als Wort; veröffentlichte und abgesagte sind eingeklappt.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ein geöffnetes Release zeigt zuerst, was es aufhält: Überfälliges, Blockiertes und offene Freigabekriterien. Danach kommt der Umfang aus Epics, Features und Tickets. Ein Tipp öffnet den Eintrag.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Fortschritt und Risiken stimmen mit der Ansicht am Rechner überein und kommen aus derselben Berechnung.
  - Prüfung: critical · Vergleichstest
- [ ] Anlegen und Ändern von Version, Name, Zieldatum und Status gehen am Handy.
  - Prüfung: critical · Komponententest, Test am Hauptprozess
- [ ] Einträge lassen sich einplanen, in ein anderes Release verschieben und herausnehmen, vom Release aus und vom Eintrag aus, auch ohne Ziehen.
  - Prüfung: critical · Komponententest, Test am Hauptprozess · Nutzer
- [ ] Vor dem Schreiben zeigt das Handy verständlich, was sich ändert. Hat sich die Datei inzwischen geändert, wird nichts überschrieben.
  - Prüfung: critical · Test am Hauptprozess mit gleichzeitiger Änderung
- [ ] Meilensteine, die zu einem Release gehören, stehen dort, und umgekehrt.
  - Prüfung: standard · Test am Hauptprozess
- [ ] „Als veröffentlicht festhalten“ geht in der ersten Fassung nur am Rechner; das Handy sagt das. Pakete oder Tags löst das Handy nie aus.
  - Prüfung: critical · Vertragstest
- [ ] Ändern vom Handy prüft der Rechner gegen die Rechte des Geräts, wie in 452.
  - Prüfung: critical · Vertragstest je Recht
- [ ] Es verhält sich in der App und am Server ohne Fenster gleich.
  - Prüfung: critical · Paritätstest

## Comments

- 30.12.2026, Feedback: Angelegt. Annahme: Das Veröffentlichen bleibt vorerst am Rechner, weil es ein Release endgültig festhält.
