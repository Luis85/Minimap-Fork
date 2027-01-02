# 08: Auftrag und Vorgehen ohne Technikwissen klären

**What to build:** Der Nutzer wählt, worum es geht, welches Ergebnis er will und wie der Agent vorgeht. Sinnvolle Vorgaben sind schon gesetzt.

**Type:** task

**Blocked by:** 07

**Status:** needs-triage

Plan: [Ein Composer, ein Verlauf](../specs/ein-composer.md)

Die Texte an den Agenten kommen aus dem Katalog der Prompttexte und lassen sich dort anpassen. „Erst planen“ nutzt den Planmodus des Anbieters, wo es ihn gibt.

## Abnahmekriterien

- [ ] Jede Auftragsart setzt Ergebnis und Vorgehen und zeigt höchstens zwei Angaben. Ein Wechsel behält Ausgefülltes und was der Nutzer selbst gewählt hat.
  - Prüfung: critical · Unit-Test
- [ ] Vor dem Senden zeigt das Menü den Wortlaut, danach die gesendete Nachricht. Beide stimmen mit dem überein, was der Anbieter bekam.
  - Prüfung: critical · Test mit Transport-Fake
- [ ] Braucht ein Auftrag Schreibrechte, die fehlen, steht der Weg daneben. Rechte ändern sich nie ohne Klick.
  - Prüfung: critical · Komponententest
- [ ] Nach dem Senden gelten wieder die Vorgaben.
  - Prüfung: standard · Komponententest
- [ ] Kein Auftrag ändert die Rechte. Passt „Nur lesen“ nicht zum Auftrag, steht es da, mit dem Knopf „Mit Freigabe ändern“.
  - Prüfung: critical · Komponententest

## Comments
