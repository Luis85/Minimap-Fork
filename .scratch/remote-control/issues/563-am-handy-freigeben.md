# 563: Einen geprüften Stand am Handy freigeben

**What to build:** Der Nutzer gibt am Handy den Stand frei, den er gesehen hat. Dafür gibt es ein eigenes Recht je Gerät.

**Type:** task

**Blocked by:** 562

**Status:** needs-triage

**Anforderungen:** A3, A5, A6

Plan: [Reviews und Mergen am Handy](../specs/reviews-und-mergen.md) · Verwandt: native-pull-requests/08, 366 und 148 (Rechte ohne Fenster), ADR 0039 und 0053

**Nutzen:** Die Entscheidung „das ist gut so“ braucht keinen Rechner mehr.

## Befund

- `approve` verlangt beide Commits, prüft offene Befunde, Blocker, Änderungen im Ordner und Pflichtprüfungen und merkt Zeit und Stand.
- Ein Recht für Freigabe oder Merge gibt es am Handy nicht.

## Abnahmekriterien

- [ ] „Pull Requests freigeben und übernehmen“ ist ein eigenes Recht je Gerät, anfangs aus, auch bei schon gekoppelten Geräten. Nur der Mensch am Rechner vergibt es, im Fenster und am Terminal des Servers. Es steht im Journal; ein Entzug wirkt sofort.
  - Prüfung: critical · Test je Weg und Aufrufer
- [ ] Das Handy schickt die beiden Commits mit, die es gezeigt hat. Hat sich einer geändert, gilt die Freigabe nicht, und das Handy zeigt, was neu ist.
  - Prüfung: critical · Test am Hauptprozess je Commit
- [ ] Geht die Freigabe nicht, steht vorher da, warum: offener Befund, fehlende oder rote Pflichtprüfung, Blocker, Änderungen im Ordner, Stand nicht lesbar.
  - Prüfung: critical · Komponententest je Grund
- [ ] Der Nutzer bestätigt einmal und sieht dabei Titel, Ziel-Branch und Zahl der geänderten Dateien.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Nach einem Abriss ist klar, ob die Freigabe gilt. Doppeltes Tippen ändert nichts.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Kein Agent, kein Autopilot, keine CLI und kein MCP kann über diesen Weg freigeben, auch nicht aus einem Chat, den das Gerät begonnen hat.
  - Prüfung: critical · Vertragstest je Aufrufer, unabhängige Sicherheitsprüfung
- [ ] Freigeben schließt kein Ticket und übernimmt nichts.
  - Prüfung: standard · Test am Hauptprozess
- [ ] App und Server ohne Fenster verhalten sich gleich.
  - Prüfung: critical · Paritätstest

## Comments

- 01.01.2027, Product Manager: Angelegt auf Auftrag des Nutzers. Der Name des Rechts ist ein Vorschlag.
- 01.01.2027, Product Manager: **Vom Nutzer entschieden („ja, eigenes recht je gerät“):** Freigeben und Übernehmen brauchen ein eigenes Recht je Gerät, anfangs aus. Offen ist nur noch der Clickdummy.
