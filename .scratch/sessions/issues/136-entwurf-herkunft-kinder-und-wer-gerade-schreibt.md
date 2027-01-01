# 136: Entwurf: Herkunft, Kinder und wer gerade schreibt

**What to build:** Ein klickbarer Entwurf ordnet die Chatliste, wenn neben eigenen Chats auch Kinder, Nachfolger und von Autopilot, Workflow, Automation oder Inbox gestartete darin stehen.

**Type:** prototype

**Blocked by:** 129

**Status:** ready-for-human — UX Designer mit dem Nutzer

Plan: [Chats verständlich machen](../specs/ux-chats.md) · Maßnahme 3 · liefert an 121, 122 und agent-inbox/72

Pull Request 40 im Fork bringt die Wörter für die Herkunft schon in den Session-Baum. Ohne Ordnung verdrängen automatische Chats die des Nutzers. Ein Chat kann zugleich ein Kind sein, aus der Inbox stammen und gerade von einem Agenten beschrieben werden; die Zeile trägt das nicht alles.

## Abnahmekriterien

- [ ] Kinder stehen unter ihrem Chat. Ein Nachfolger steht für sich und nennt seine Herkunft.
  - Prüfung: review · im Entwurf durchklicken · manual
- [ ] Herkunft ist ein Wort und ein Filter. Ein Chat, der den Nutzer braucht, bleibt auch gefiltert sichtbar oder wird gezählt.
  - Prüfung: review · Zustand mit Filter und 30 Chats · manual
- [ ] Vor dem Anhalten steht, wie viele Kinder mit anhalten.
  - Prüfung: review · Zustand im Entwurf · manual
- [ ] Der geöffnete Chat zeigt als Wort, wenn ein Agent oder ein anderes Gerät gerade schreibt, und wie der Nutzer übernimmt.
  - Prüfung: review · zwei Zustände · manual
- [ ] Es ist festgelegt, was eine Zeile bei 252 px Breite zeigt und was erst im Tooltip oder geöffnet steht.
  - Prüfung: review · Bilder hell und dunkel, breit und schmal, Deutsch und Englisch · manual

## Comments
