# 37: Lokale Factory oder Main-Factory mit Subfactories einrichten

**What to build:** Ein klickbarer Entwurf zeigt im Work Backlog zwei gleichwertige Wege. Lokal besetzt der Nutzer die Rollen für eigene Einsätze. Im Verbund verbindet er eine Main-Factory ohne Worker mit zwei Cloud-Factories. Er kann die Einrichtung vom Handy aus einsehen und im Rahmen der eingeräumten Rechte ändern.

**Type:** prototype

**Status:** needs-triage

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A1, A4, A12

Setzt auf der [Einrichtung](../specs/work-backlog-factory-konfiguration.md) aus Ticket 36 auf. Die Angaben je Factory folgen der Teamdatei aus [13](https://github.com/Luis85/Minimap-Fork/blob/f92b88967545893d023bfe72b1b71bb2c5cffc1e/.scratch/delivery-system/issues/13-teamdatei-mit-ort-und-rechten.md), damit es nur ein Format gibt. Die Ansicht am Handy entsteht zusammen mit [14](https://github.com/Luis85/Minimap-Fork/blob/f92b88967545893d023bfe72b1b71bb2c5cffc1e/.scratch/delivery-system/issues/14-clickdummy-factory.md).

Für denselben Beispielauftrag zeigt die Vorschau die [gemeinsamen Übergaben](../specs/work-backlog-factory-uebergaben.md) und wer jeweils ausführt.

## Abnahmekriterien

- [ ] Die lokale Einrichtung mit einem Orchestrator und einer Worker-Vorlage ist ohne Cloud-Konto vollständig. Die Vorschau zeigt dieselbe Ticketfolge und dieselben Rückfragen wie im Verbund.
  - Prüfung: review · Beide Wege am CSV-Beispiel vergleichen · manual
- [ ] Der Nutzer richtet eine Main-Factory ohne Worker und zwei Subfactories ein und hat den Entwurf am Tablet und am Handy abgenommen.
  - Prüfung: review · Nutzer klickt ihn durch · manual
- [ ] Je Subfactory sind Name, Ort, verbunden oder nicht, letzte Meldung und aktuelle Arbeit zu sehen. Ihr Inneres fragt die Einrichtung nicht ab.
  - Prüfung: review · Entwurf mit verbundener, neuer und verstummter Subfactory · manual
- [ ] Ohne Subfactory lässt sich die Main-Factory schon zum Entwerfen und Ordnen nutzen. Sie sagt, dass niemand baut.
  - Prüfung: review · Entwurf ohne Subfactory · manual
- [ ] Speichern startet nichts. Eine Subfactory zu entfernen zeigt vorher, was mit ihrer laufenden Arbeit geschieht.
  - Prüfung: critical · Weg im Entwurf nachvollziehen · manual

## Comments

- 2027-01-01 · Aus dem Auftrag des Nutzers angelegt.
- 2027-01-01 · Auf Main-Factory und Subfactories umgestellt, zweiter Auftrag. R1 ist entschieden.
- 2027-01-01 · [R5](../specs/work-backlog-factory-reise.md#entscheidungen) · Die Einrichtung zeigt den lokalen Betrieb und den Verbund gleichwertig.
