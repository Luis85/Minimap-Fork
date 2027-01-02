# 569: Die Roadmap im Backlog zeigen

**What to build:** Im Backlog am Handy gibt es neben „Arbeit“ und „Features“ eine lesende Ansicht „Roadmap“: was als Nächstes erscheint, wie weit es ist und worauf es wartet.

**Type:** task

**Blocked by:** 570

**Status:** needs-info

Lesen und Rechnen baut 570. Verwandt: projektkarte/13 (Roadmap in der App, eigener Platz noch offen), 451 (Umschalter; behält den Rest), 325 (heutiger Umschalter „Arbeit“ und „Features“), workflow-board/101 (Folge einzelner Tickets).

**Entschieden vom Nutzer am 1. Januar 2027:** Die Ansicht gehört zum Factory-Ziel und hat Vorrang, in der ersten Fassung nur lesend. Umordnen kommt danach. Meilensteine, Pläne und Releases erscheinen nicht im Umschalter; der Platz für weitere Einträge muss reichen.

**Offen:** Der Clickdummy des UX Designers liegt seit dem 2. Januar 2027 beim Nutzer (`.scratch/remote-control/prototype/roadmap` auf `arbeit/ux-zielbild-session`, `4785ab711f`) und ist noch nicht bestätigt. Zu entscheiden ist auch, ob die Liste unter jedem Vorhaben Stand und „entschieden“ zeigt oder nur, was abweicht; UX empfiehlt das Zweite. Dann ändert sich das Kriterium dazu. Danach wird das Ticket baubar.

## Abnahmekriterien

- [ ] Der Umschalter hat „Arbeit“, „Features“ und „Roadmap“; auf 320 px Breite bleibt Platz für weitere Einträge.
  - Prüfung: standard · Komponententest und Bild bei 320 px
- [ ] Einzige Quelle ist `docs/ueberblick/roadmap.md`. Fehlt sie oder ist sie unlesbar, sagt die Ansicht es, und nichts wird geschrieben.
  - Prüfung: critical · Unit-Test je Fall
- [ ] Oben steht das nächste Release. Jedes Vorhaben zeigt Fortschritt, „entschieden“ oder „Vorschlag“ und, falls zutreffend, „wartet auf …“. „Nicht“ ist eingeklappt.
  - Prüfung: standard · Komponententest
- [ ] Es geht ohne GitHub und ohne Git-Repository.
  - Prüfung: critical · Test am Hauptprozess

## Comments

- 2027-01-02, angelegt von der Inbox der Factories aus den Antworten von Product Manager, Architekt und UX Designer.
