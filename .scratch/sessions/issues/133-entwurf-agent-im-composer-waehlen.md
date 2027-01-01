# 133: Entwurf: Agent im Composer wählen

**What to build:** Der Composer aus 131 zeigt, wo der Nutzer vor dem ersten Senden einen eigenen Agenten wählt, ohne dass die Wahl jemanden aufhält, der keinen braucht.

**Type:** prototype

**Blocked by:** 131

**Status:** ready-for-human — UX Designer mit dem Nutzer

Plan: [Chats verständlich machen](../specs/ux-chats.md) · Maßnahme 2 · liefert an 120

Ohne Wahl arbeitet der Standardagent `minimap`; er wird nicht eigens genannt (120). Nach dem ersten Senden steht der Agent fest (E370). Im Composer stehen schon Ordner, Anbieter, Modell, Rechte und Delegation, und der Model-Router bringt den Aufgabentyp dazu (E409). Der Entwurf muss darum auch sagen, was davon immer sichtbar ist.

## Abnahmekriterien

- [ ] Ohne Wahl kostet der Agent keinen Klick und keine zusätzliche Zeile.
  - Prüfung: review · Vergleich vorher und nachher · manual
- [ ] Mit eigenem Agenten ist sichtbar, wer arbeitet, vor und nach dem Senden. Danach gibt es keine Wahl mehr, und der Grund ist erkennbar.
  - Prüfung: review · im Entwurf durchklicken · manual
- [ ] Ein eigener Agent und ein Start im Terminal schließen sich aus; der Composer sagt es, bevor der Nutzer sendet (E385).
  - Prüfung: review · Zustand im Entwurf · manual
- [ ] Bei 400 px Breite und mit langen Namen bleiben Eingabe und Senden erreichbar. Der Platz für den Aufgabentyp ist gezeigt, aber als später markiert.
  - Prüfung: review · Bilder hell und dunkel, breit und schmal, Deutsch und Englisch · manual

## Comments
