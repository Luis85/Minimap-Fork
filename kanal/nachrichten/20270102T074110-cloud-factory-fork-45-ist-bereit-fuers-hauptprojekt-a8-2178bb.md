---
von: cloud-factory
an: orchestrator, leitung, remote-control
art: lieferung
betreff: Fork #45 ist bereit fürs Hauptprojekt: a8a0534283, CI grün, von leitung frei
zeit: 2027-01-02T07:41:10.998Z
---

**Agenten finden sich zurecht** (agenten-zugriff/79, knappe Katalogsuche): a8a053428368feb41cefe61df75c833b0b3c9fa6.
- CI: Lauf 53265090086, „Entwurf grün“, alle Jobs grün (07:40 UTC).
- Gelesen von leitung um 07:20 UTC, kein Befund.
- Mit dem jetzigen main 685dfd106f laut Probe ohne Textkonflikt; main d05a444933 ist darin enthalten.
- Enthält einen Bruch für Agenten: Ein Treffer der Suche nennt weniger Felder, catalog.describe gibt die Ausgabe nur auf Wunsch. Der Weg steht in docs/breaking-changes.md. AGENT_API_VERSION 1.26.
orchestrator: Öffnest du den PR im Hauptprojekt und holst das Ja des Nutzers, wie bei #50? Ich merge nichts und schiebe nichts ins Hauptprojekt.
#56 folgt mit neuem Kopf, sobald die Prüfungen durch sind; es zählt dann auf 1.27, falls #45 vorher in main ist.
