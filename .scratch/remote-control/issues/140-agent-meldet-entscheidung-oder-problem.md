# 140: Ein Agent meldet „Entscheidung nötig“ oder „Problem“ ans Handy

**What to build:** Ein Agent kann den Nutzer aus seinem Chat heraus gezielt rufen. Alles andere bleibt still im Chat.

**Type:** task

**Blocked by:** None

**Status:** needs-triage

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A6

## Vorgaben

- Werkzeug des `minimap`-Servers, nur für den eigenen Chat, mit genau zwei Arten: Entscheidung nötig, Problem. Dazu eine Zeile Text.
- Die vorhandenen Benachrichtigungen nutzen (`use-notifications.ts`, 40). Der Text steht nur in der App. Die Mitteilung des Systems nennt wie bisher keine Inhalte, nur die Art.
- Der Nutzer erlaubt es je Chat und kann es dort abschalten.
- Dieses Ticket gilt, solange die Handyseite verbunden ist. Bei geschlossener Seite: 141.

## Abnahmekriterien

- [ ] Der Chat steht nach der Meldung unter „Braucht dich“, mit Art und Text, bis der Nutzer schreibt oder die Meldung erledigt.
  - Prüfung: standard · Unit-Test und Komponententest
- [ ] Ein Tipp auf die Mitteilung öffnet den Chat.
  - Prüfung: standard · Komponententest
- [ ] Die Mitteilung des Systems enthält weder den Text noch den Namen des Chats.
  - Prüfung: critical · Unit-Test
- [ ] Ohne Erlaubnis lehnt das Werkzeug ab. Je Chat ist höchstens eine Meldung offen und höchstens eine in zehn Minuten möglich; eine neue ersetzt die offene.
  - Prüfung: critical · Unit-Test
- [ ] War das Handy getrennt, steht die Meldung beim nächsten Verbinden da.
  - Prüfung: standard · Unit-Test
- [ ] Am iPhone des Nutzers angekommen.
  - Prüfung: review · am Gerät · Nutzer

## Comments

- 26.12.2026, Projektleitung: Vom Nutzer angenommen.
- 26.12.2026, Projektleitung: Vom Nutzer zurückgestellt; 138, 142 und 139 gehen vor.
