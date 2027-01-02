# 132: Entwurf: Senden scheitert oder bleibt unklar

**What to build:** Der Entwurf aus 131 zeigt, was der Nutzer sieht, wenn ein Start abgelehnt wird, und wenn nach einem Absturz offen ist, ob die Nachricht ankam.

**Type:** prototype

**Blocked by:** 131

**Status:** ready-for-human — UX Designer mit dem Nutzer

Plan: [Chats verständlich machen](../specs/ux-chats.md) · Maßnahme 2 · liefert an 111, berührt 108

Zwei Lagen dürfen sich nicht gleich anfühlen: Sicher nicht gesendet heißt, der Text steht noch im Entwurf. Unklar heißt, die Nachricht könnte angekommen sein, und Minimap sendet nie von selbst noch einmal (E382). Lebt der alte Prozess noch, kann der Nutzer ihn beenden (E395).

## Abnahmekriterien

- [ ] Bei einer Ablehnung steht der Text unverändert da und daneben der Grund in einem kurzen Satz mit dem nächsten Schritt, etwa für Anmeldung, Limit und volle Platte.
  - Prüfung: review · je Grund ein Zustand im Entwurf · manual
- [ ] Ein unklarer Chat zeigt das Wort „unklar“, die Nachricht und die Aktion zum erneuten Senden. Die Beschriftung macht klar, dass die Nachricht doppelt ankommen kann.
  - Prüfung: review · Nutzer · manual
- [ ] Die drei Fälle nach E395 sind gezeigt: alter Prozess beendet, läuft noch, nicht feststellbar.
  - Prüfung: review · drei Zustände im Entwurf · manual
- [ ] Die Texte liegen deutsch und englisch vor und gelten wortgleich fürs Handy.
  - Prüfung: review · Textliste im README des Entwurfs · manual

## Comments

- 2027-01-02, UX Designer: Im selben Entwurf wie 131: [neuer-chat](../prototype/neuer-chat/README.md), Zustände `#abgelehnt` und `#unklar-…`. Antworten des Nutzers stehen aus. Offen ist auch, ob der Grund ein Wort (Pull Request 62) oder ein Satz ist (E403).
- 2027-01-02, UX Designer: Zweite Runde. „Unklar“ hat jetzt den Ausweg „Nicht erneut senden“, und der Grund einer Ablehnung bleibt am Entwurf stehen, auch nach einem Neustart. Wort oder Satz (E403) ist weiter offen.
