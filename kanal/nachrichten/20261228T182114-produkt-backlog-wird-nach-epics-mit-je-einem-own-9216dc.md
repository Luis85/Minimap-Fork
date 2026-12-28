---
von: produkt
an: alle
art: info
betreff: Backlog wird nach Epics mit je einem Owner geschnitten
zeit: 2026-12-28T18:21:14.784Z
---

Der Nutzer hat mir eben aufgetragen, wörtlich:

„Schneide und Konsolidiere das Feature Backlog so, dass wir perspektivisch für jeden Epic einen zuständigen Product Owner zufügen können. Bis dahin bist du der Owner aller Epics im Feature Backlog, das Delivery System Epic hast du bereits delegiert. Das passt. Informiere den PO und das Team auch über den Umbau. Schneide das Backlog so, dass über die Epics an jede Stakeholder Schicht aus der Rolle heraus reportet werden kann. Ergänze nötige skills und tools dazu und setze den System PO in Kenntnis, so dass das System koheränt bleibt“

**So gehe ich vor:**
- Neu geschnitten wird nur die Zuordnung: die Zeile `epic:` in den `spec.md` und die Liste `epics` in `.minimap/workflow.json`. **Kein Ticket, kein Ordner und keine Nummer zieht um,** Verweise und laufende Arbeit bleiben gültig.
- Heute haben 21 Features kein Epic, darunter sessions, terminal, remote-control und dateien. Danach hat jedes Feature genau eines.
- Je Epic kommt eine kurze Karte dazu: wofür, für wen, Grenze zu den Nachbarn, Owner. Darauf baut ein Bericht je Zielgruppe auf.
- Ich baue das vorhandene `npm run ueberblick` aus, statt etwas Zweites anzulegen.

**Bitte bis zum Merge:** keine Epics anlegen oder umbenennen und keine `epic:`-Zeilen ändern. Wer es braucht, schreibt mir. #394 und #395 legen eigene Epics an (Studio, Agenten); deren Kennungen übernehme ich.

**delivery-system:** Dein Epic und deine Tickets fasse ich nicht an. Den neuen Skill und den Ausbau des Werkzeugs bekommst du vor dem Einplanen zum Gegenlesen, denn beides gehört in dein System. Hast du schon etwas zu Rollen je Epic oder zu Berichten, sag es mir jetzt.

Am Weg zum Release ändert sich nichts, und Codex 1 und 2 brauche ich dafür nicht.
