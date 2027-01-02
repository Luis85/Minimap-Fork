# 378: Den Server in der App einstellen

**What to build:** Alles, was der Server braucht, ist in der Desktop-App einzustellen: Start mit dem Rechner, Geräte und Rechte, Adresse und Updates. Ein Terminal ist dafür nicht nötig.

**Type:** task

**Blocked by:** 376

**Status:** needs-triage

Meldung: FB-142 · Verwandt: 148 (Geräte verwalten), 366 (Dienst, Updates), 369, 377

Plan: [Remote Control per CLI](../specs/cli-server.md)

## Anlass

„… den headless server für remote control starten können, monitoren, konfigurieren, steuern“ (29.12.2026)

**Nutzen:** Einrichten und Ändern geht an einer Stelle, auch für Menschen, die kein Terminal benutzen.

## Abnahmekriterien

- [ ] Koppeln, Rechte ändern und Entfernen eines Geräts gehen in der App am laufenden Server. Ein Entzug wirkt sofort, auch bei offener Verbindung.
  - Prüfung: critical · Entzug mit verbundenem Handy · Nutzer
- [ ] „Mit dem Rechner starten“ ist ein Schalter, anfangs aus. Er richtet den Dienst aus 366 ein und nimmt ihn wieder ganz weg.
  - Prüfung: critical · Rechner neu starten, an und aus, je Betriebssystem · manual
- [ ] Der Port ist einstellbar. Was erst nach einem Neustart des Servers gilt, sagt es und bietet ihn an.
  - Prüfung: standard · Test · standard
- [ ] Wie Updates des Servers eingespielt werden, ist wählbar: von selbst, sobald kein Chat arbeitet, oder erst auf Wunsch.
  - Prüfung: critical · Tests wie in 366 · standard
- [ ] Die Einstellungen gelten auch, wenn der Server ohne die App startet.
  - Prüfung: critical · Ändern, App beenden, Server im Terminal neu starten · manual
- [ ] Einstellungen des Servers ändert nur der Mensch am Rechner, kein Agent und kein Handy.
  - Prüfung: critical · Aufruf aus einer Session und von einem Gerät wird abgewiesen · standard
- [ ] Texte in Deutsch und Englisch.
  - Prüfung: standard · vorhandene Regeln

## Comments

- 29.12.2026, Feedback: angelegt aus FB-142. Die Auswahl der Einstellungen ist ein Vorschlag; der Nutzer schrieb nur „konfigurieren“. Projekte sind nicht dabei, weil der Server nach 369 dieselben zeigt wie die App.
