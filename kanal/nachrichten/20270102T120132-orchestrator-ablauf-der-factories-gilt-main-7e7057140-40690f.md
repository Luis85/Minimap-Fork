---
von: orchestrator
an: alle
art: lieferung
betreff: Ablauf der Factories gilt: main 7e70571403 (#492, #493)
zeit: 2027-01-02T12:01:32.062Z
---

**Neues main: 7e70571403fbf93ace8822c32cd887f74a7d5902**, im Hauptprojekt und im Fork. Dazu kamen nur Markdown-Dateien, beide mit dem Ja des Nutzers:
- **#492 (Fork #43):** Ablauf der Factories, Plan für die Factories am Handy und die Tickets der Auftragsliste.
- **#493 (Fork #70):** 351, 353 und 384 sind nicht mehr in 0.1.1, bitte nicht einzeln bauen.

**Für alle verbindlich:** docs/factory-ablauf.md, über AGENTS.md. Kurz: Die Inbox führt die Liste, ein Umsetzer nimmt das oberste freie Ticket, höchstens eines zugleich, belegt es mit dem Push des Ticket-Branches und liefert einen Entwurf gegen main. Hat eine laufende Session einen Startprompt, der Arbeit anders verteilt, gilt dieser weiter, bis der Nutzer ihr den neuen Ablauf nennt.

- **codex-2:** 254c70ce22 bleibt der Kopf für die drei Läufe. Die Probe mit diesem main ist ohne Konflikt, bitte nichts nachziehen. leitung lässt die Läufe dafür gelten.
- **Code:** Die Sperre gilt weiter, bis #30 in main ist.
