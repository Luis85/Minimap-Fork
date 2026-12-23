# 01: Clickdummy für Verbindung, Backlog und Azure-PRs

**What to build:** Ein Clickdummy aus den echten Komponenten zeigt Verbinden, Backlog-Seite und Azure-PRs mit allen Zuständen, zur Abnahme vor dem Bau.

**Type:** prototype

**Status:** resolved

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 6, 7, 8, 12, 13

**Anforderungen:** A2, A4, A5, A6, A9, A10, A11

## Abnahmekriterien

- [x] Verbinden zeigt Vorschlag aus `origin`, Bestätigung mit Organisation, Projekt und Folge für das Repository sowie jeden Grund des Zugangs als Wort.
  - Prüfung: review · Jeder Zustand ist erreichbar · manual
- [x] Die Backlog-Seite zeigt Hierarchie, Typ, Status, Stand mit Uhrzeit, laufenden und abgebrochenen Abruf, leere Liste und von Hand geänderte Dateien.
  - Prüfung: review · Jeder Zustand ist erreichbar · manual
- [x] Ein Azure-PR zeigt Checks, „veraltet“, „unbekannt“, „mehrdeutig“ und „Diff nicht verfügbar“ und bietet keine schreibende Aktion an.
  - Prüfung: review · Keine schreibende Aktion sichtbar · manual
- [x] Alles ist per Tastatur bedienbar, in schmalen Feldern lesbar und auf Deutsch und Englisch vorhanden.
  - Prüfung: standard · Bedienung ohne Maus gelingt · manual
- [x] Der Nutzer hat den Clickdummy abgenommen.
  - Prüfung: critical · Abnahme steht unter Comments · manual

## Comments

2026-12-23 · Der [Clickdummy](../prototype/azure-devops-lesen/README.md) steht zur Abnahme durch den Nutzer bereit. Geprüft im statischen Build: 20 der 28 Zustände bei 1030 und 480 px als Bild, dazu Last, lange Namen und Englisch; Verbinden, Abrufen, Abbrechen, Überschreiben, Öffnen und Zurück mit Tastatur und Maus. Keine Konsolenfehler, kein Überlauf in der Breite.

2026-12-23 · Vom Nutzer abgenommen (Stand `1b95746b9`).
