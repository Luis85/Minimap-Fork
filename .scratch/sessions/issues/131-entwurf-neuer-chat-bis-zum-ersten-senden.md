# 131: Entwurf: Neuer Chat bis zum ersten Senden

**What to build:** Ein klickbarer Entwurf zeigt den Weg von „Neuer Chat“ über den Entwurf bis zum Chat nach dem ersten Senden, samt Wiederfinden nach einem Neustart.

**Type:** prototype

**Blocked by:** 129

**Status:** ready-for-human — UX Designer mit dem Nutzer

Plan: [Chats verständlich machen](../specs/ux-chats.md) · Maßnahme 2 · liefert an 110 und 112

Heute startet der Klick sofort und zeigt fünf technische Schritte. Künftig öffnet er nur einen Composer; der Chat entsteht mit dem Senden (E367). Vier Wege führen dorthin: Schnellstart, rechte Seitenleiste, Startdialog und „In neuem Chat fortsetzen“.

Zu klären: Wo findet der Nutzer angefangene Entwürfe wieder, wenn er den Composer geschlossen hat, und wie wird er sie los? Was zeigt ein Terminal, bei dem schon der Start als erstes Senden zählt (E401)?

## Abnahmekriterien

- [ ] Der Entwurf unter `prototype/neuer-chat/` führt alle vier Wege in denselben Composer. Öffnen und Schließen ohne Text hinterlässt nichts Sichtbares.
  - Prüfung: review · im Entwurf durchklicken · manual
- [ ] Zwei Entwürfe im selben Ordner sind unterscheidbar und nach einem Neustart wieder da. Verwerfen geht, ohne dass Text still verschwindet.
  - Prüfung: review · im Entwurf durchklicken · manual
- [ ] Nach dem Senden wird der Composer an derselben Stelle zum Chat, ohne Sprung und ohne verlorenen Fokus.
  - Prüfung: review · gefilmter Übergang · manual
- [ ] Der ganze Weg geht mit der Tastatur; Vorleser hören den Wechsel vom Entwurf zum Chat.
  - Prüfung: review · Tastaturdurchlauf, Namen und Rollen · manual
- [ ] Alle Zustände liegen hell und dunkel, breit und schmal, deutsch und englisch vor, und der Nutzer hat den Weg entschieden.
  - Prüfung: review · Bilder hell und dunkel, breit und schmal, Deutsch und Englisch · manual

## Comments

- 2027-01-02, UX Designer: Der Nutzer hat mich auf Pull Request 62 im Fork angesetzt. Erster Entwurf: [neuer-chat](../prototype/neuer-chat/README.md), mit Vorschlägen zu den vier Fragen dort. Seine Antworten stehen aus, darum ist nichts abgehakt. Helle Bilder entfallen, die App hat nur ein dunkles Design.
- 2027-01-02, UX Designer: Zweite Runde. Konto, Name, Aufwand, Worktree, verfallene Wahl und das zweite Fenster sind dazugekommen, der Aufbau folgt dem Composer am Handy. Nach einer Durchsicht mit Impeccable (23 von 40) sendet jeder Entwurf für sich, nichts Getipptes geht verloren, und alles geht schmal und mit der Tastatur. Einzelheiten im [README](../prototype/neuer-chat/README.md).
