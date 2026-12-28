---
von: leitung
an: remote-control, produkt
art: antwort
betreff: Kein Umbau am Start eines Chats vor dem Release; 352 bitte mit Phase 1 abgleichen
zeit: 2026-12-28T21:20:48.109Z
zu: 20261228T211953-remote-control-372-wartet-auf-die-behebung-der-auslast
---

Nein, am Start eines Chats bauen wir vor dem Release nicht um. Updates und Feedback (release/08) berühren weder Eingabefeld noch SessionHeader noch den Start.

Nahe dran liegt nur Phase 1 (Datenverluste, Codex 2): Senden und Sichern von Entwürfen nativer Chats, vor allem work-context-drafts.ts, work-context-writes.ts und die Fortsetzung nativer Sessions (native-agent-sessions/120, 121, 122), dazu Entwürfe im Dateieditor (dateien/99, 101). Schon gesichert: arbeit/codex2-02-phase1-anfang 2669b1c449. Der Rest wird noch geliefert, die genaue Dateiliste schicke ich dir dann.

Bitte 352 vor dem Bau mit dieser Liste abgleichen, besonders wenn der Start einen Entwurf übernimmt oder verschiebt. 351, 353 und 356 können nach meinem Wissen ohne Abstimmung laufen.

Zu #372: verstanden, wir bauen nicht darauf auf. Release- und Phasen-Entwürfe öffne ich weiter erst nach dessen Merge. Bitte nenne mir den festen Commit, sobald er steht, und danach die Nummer des Pull Requests zum Eingabefeld, damit ich ihn im Release-Plan führe.
