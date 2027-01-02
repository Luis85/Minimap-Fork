# 12: Entscheidungen im gemeinsamen Verlauf

**What to build:** Eine Entscheidung erscheint als Karte im Verlauf und lässt sich am Rechner und am Handy beantworten.

**Type:** task

**Blocked by:** 07, 09

**Status:** needs-triage

Plan: [Ein Composer, ein Verlauf](../specs/ein-composer.md) · Entwurf: [Rechner](../../sessions/prototype/neuer-chat/README.md), [Handy](../prototype/handy/README.md)

Am Rechner gibt es die Karte schon (`NativeInteractionCard.vue`), am Handy noch nicht. Zustand, Fassung und Entwurf bleiben im vorhandenen Store; Karte, Großansicht und die Seite „Entscheidungen“ zeigen denselben Stand ([Chatverlauf](../../agent-driven-interactions/specs/chatverlauf.md)).

## Abnahmekriterien

- [ ] Wählen ändert nur die Auswahl. Erst „Antwort senden“ antwortet, gebunden an die gezeigte Fassung. Danach bleibt eine Zeile mit dem Ergebnis.
  - Prüfung: critical · Komponententest, vorhandene Tests
- [ ] „Eigene Antwort“ und „Rückfrage“ belegen das Feld und nennen die Entscheidung. Der angefangene Text kommt nach Senden oder Abbrechen zurück.
  - Prüfung: critical · Komponententest
- [ ] Eine offene Entscheidung macht den Chat zu „braucht dich“. In der Reihe steht ihr Stand als Wort, und ein Klick führt zur Karte.
  - Prüfung: standard · Komponententest
- [ ] Das Handy bekommt die Karten über den Rechner. Quiz und Bericht führen dort in die Leseansicht, solange sie am Handy nicht bedienbar sind.
  - Prüfung: critical · Vertragstest
- [ ] Die Großansicht geht von der Karte aus auf und wieder zurück an dieselbe Stelle.
  - Prüfung: standard · Komponententest
- [ ] Der Chat bleibt „braucht dich“, bis die Entscheidung beantwortet ist, auch wenn inzwischen anderes gesendet wurde.
  - Prüfung: critical · Komponententest

## Comments
