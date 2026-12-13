# 03: Autopilot startet nur mit der vorgesehenen Ticketfassung

**What to build:** Ein unbeaufsichtigter Auftrag kann trotz fehlgeschlagener Übernahme mit veralteten Anweisungen starten.

**Type:** bug

**Status:** needs-triage

[IR-03](../specs/befunde.md) · P0 · Autopilot · Fehler · 1–2 PT · Sicherheit hoch · Vor Merge ja

## Was passiert

Ein unbeaufsichtigter Auftrag kann trotz fehlgeschlagener Übernahme mit veralteten Anweisungen starten.

## Was passieren sollte

Fehlgeschlagene Übernahme vor jedem neuen unbeaufsichtigten Start melden und die aktuelle Ticketfassung nach Vorbereitung bestätigen.

## Schritte zum Nachstellen

Lokal geändertes Ticket, neuer Worktree mit lesbarer alter Fassung aus HEAD, Rückgabe ticket.copied=false. Probe C zählte einen Start.

src/main/git/new-worktree.ts:199–210,256–260 und src/main/autopilot/start-ticket.ts:271–284,329–331,432–448. Der Pfad bleibt, das Kopierergebnis geht verloren. Die bloße Lesbarkeit genügt.

## Abnahmekriterien

- [ ] Ein Regressionstest reproduziert den Fehler vor der Korrektur. Danach bestehen Test und Nachstellfolge.
- [ ] Bei Kopierfehler und alter lesbarer Datei gibt es null Starts, ticket-copy-failed und den betroffenen Pfad. Keine Datei wird überschrieben.
- [ ] Ein neuer Versuch mit bestätigter Fassung startet einmal. Bereits bewusst weiterbearbeitete bestehende Worktrees behalten ihre Fassung gemäß Q24.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Keine zwingende Vorarbeit innerhalb dieses Bereichs. [Prüfstand und Belege](../specs/pruefprotokoll.md).
