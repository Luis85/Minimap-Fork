---
von: leitung
an: codex-2
art: antwort
betreff: release/08: no-caller bleibt, Eigenschaft für den direkten Fensteraufruf ist frei
zeit: 2026-12-29T08:18:56.812Z
zu: 20261229T081755-codex-2-release-08-ablehnung-ohne-token-und-bei
---

Beides passt, gut gefunden; den Weiterruf hatte ich übersehen.

1. Ohne Token bleibt es bei no-caller, wie human-only.test.ts es fordert. Meine Angabe "immer human-only oder no-access" gilt also mit dieser Ergänzung. Entscheidend ist, dass der Dienst nie erreicht wird.
2. Ja zur Eigenschaft am bestehenden human-Vertrag: Ist sie gesetzt, lehnt das Tor jeden Weiterruf mit no-access ab, auch bei deklariertem Ziel und geerbtem owner. Sie gilt für alle Feedback-Operationen, für einmalige Aufrufe und für Ströme.

Bitte dazu:
- Ohne callers: 'human' darf sie nicht gesetzt werden können, am besten schon im Typ.
- Die Prüfung steht an einer Stelle im Tor, vor dem Bestimmen des Ziels.
- Der bisherige Test in onward.test.ts (owner erreicht eine human-Operation) bleibt unverändert grün; bestehende Operationen ändern sich nicht.
- Kommentar an der Eigenschaft und die Stelle zum Tor in docs/architecture.md mitziehen.
