# 130: Vorlage: Statuswörter für Glossar, ADR 0066 und Tickets

**What to build:** Ein fertiger Textvorschlag bringt Glossar, ADR 0066, PRODUCT.md und die Tickets 116 und remote-control/346 auf dieselben Wörter, damit niemand nach dem alten Stand baut.

**Type:** task

**Blocked by:** 129

**Status:** ready-for-human — UX Designer schreibt, Leitung und Architekt übernehmen

Plan: [Chats verständlich machen](../specs/ux-chats.md) · Maßnahme 1 · liefert an 116 und remote-control/346

Heute widersprechen sich drei Stellen: Das Glossar nennt vier Wörter mit „frei“ und „beendet“, ADR 0066 sagt „arbeitet, wartet, ruht“, und das Wort des Nutzers dreht die Bedeutung von „wartet“ um. 116 hat im Titel noch die alten Wörter. Der UX Designer ändert diese Dateien nicht selbst.

## Abnahmekriterien

- [x] Die Vorlage nennt je Datei den heutigen und den neuen Wortlaut, deutsch und englisch: Status, Chat, Fortsetzen und Beenden im Glossar, der Nachtrag zu ADR 0066 und die Zeile „Terminology“ in `PRODUCT.md`.
  - Prüfung: review · Diff-Vorschlag · manual
  - Beleg: manuell · Wortlaut heute und neu je Datei in `specs/statuswoerter-vorlage.md`
- [ ] Sie schlägt vor, welches der Tickets 116 und remote-control/346 baut und welches nur verweist, sodass nichts doppelt gebaut wird.
  - Prüfung: review · Leitung bestätigt · manual
- [x] Sie nennt offene Entwürfe mit alten Wörtern, mindestens den Projektstart am Handy (Pull Request 28 im Fork: „Wartet auf dich“, „Ruht“).
  - Prüfung: review · Suche in den offenen Pull Requests · manual
  - Beleg: befehl · Diff aller offenen Pull Requests im Fork nach alten Wörtern durchsucht; betroffen ist 28

## Comments

- 2027-01-01, UX Designer: [Vorlage](../specs/statuswoerter-vorlage.md) geschrieben. Offen: Die Leitung bestätigt die Aufteilung zwischen 116 und remote-control/346, und der Nutzer entscheidet „Anhalten“ oder „Beenden“.
