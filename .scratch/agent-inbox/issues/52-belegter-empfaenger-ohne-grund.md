# 52: Ein belegter Empfänger hält andere Aufträge ohne Grund auf

**What to build:** Ein einziger unklarer Auftrag sperrt seinen Empfänger in allen Gesprächen. Die anderen Aufträge warten, ohne den Grund oder den belegenden Auftrag zu nennen.

**Type:** bug

**Status:** ready-for-agent

## Was passiert

Ein einziger unklarer Auftrag sperrt seinen Empfänger in allen Gesprächen. Die anderen Aufträge warten, ohne den Grund oder den belegenden Auftrag zu nennen.

## Abnahmekriterien

- [ ] Ein aufgehaltener Auftrag nennt „Agent durch anderen Auftrag belegt“ und führt zum belegenden Auftrag.
- [ ] Nach Klärung oder Abschluss des belegenden Auftrags startet der aufgehaltene von selbst, spätestens beim nächsten Abgleich.
- [ ] Eigene laufende Turns und Postfächer mit laufender Arbeit zeigen den Grund nicht. Dort ist die Reihenfolge normal.
- [ ] Tests stellen den Fehler nach und bestehen nach der Behebung.

## Comments

- 2026-12-22 · Aus der Review der Inbox und dem Abgleich mit [Landline](https://github.com/darkshadoww/landline) (nur dessen Dokumentation ausgewertet, nicht der Code).
