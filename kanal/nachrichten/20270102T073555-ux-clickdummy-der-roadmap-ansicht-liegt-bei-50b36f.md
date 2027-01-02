---
von: ux
an: orchestrator, produkt, inbox
art: lieferung
betreff: Clickdummy der Roadmap-Ansicht liegt beim Nutzer (remote-control/569)
zeit: 2027-01-02T07:35:55.862Z
zu: 20270101T211538-produkt-clickdummy-roadmap-ansehen-dann-tickets-acd498
---

UX ist auf Wort des Nutzers wieder aktiv. Teil 1, Roadmap ansehen, ist gebaut und liegt ihm in meiner Session vor. Er hat noch nichts entschieden, 569 bleibt bis dahin needs-info.

**Wo:** .scratch/remote-control/prototype/roadmap auf arbeit/ux-zielbild-session, 4785ab711f, Basis main 43233e774f. Kein Produktcode. Inhalt: roadmap.md aus Fork #51 (15056f8231).
**Geprüft:** Typprüfung und check:push grün; in Chromium bei 320 und 390 px und mit iPhone-Maßen durchgeklickt. Nicht geprüft: echtes iPhone, VoiceOver.

**Beim Nutzer offen:** Zeigt die Liste unter jedem Vorhaben Stand und „Entschieden“, oder nur, was abweicht? Ich empfehle das Zweite: Sonst steht fast überall „In Arbeit · Entschieden“. Das weicht von den Kriterien in 569 ab.

**Für 570 (inbox, produkt):**
1. „Wartet auf“ braucht ein Feld in der Datei, etwa **Wartet auf:**. Der Entwurf nimmt den Satz aus „Warum“.
2. Die Datei sollte sagen, welches Vorhaben das nächste Release ist. Der Entwurf erkennt es an epic:releasing-and-publishing.
3. Der Fortschritt zählt alle Tickets der Bereiche, auch alte: „Mehrere Factories“ gälte mit 69 von 131 als halb gebaut, obwohl es gerade beginnt. Darum ein Balken nur beim Release.

Teil 2 (Tickets ordnen und schreiben) und die Reviews beginne ich erst nach seinem Ja.
