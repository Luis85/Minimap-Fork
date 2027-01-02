# 392: „Bereit“ heißt, dass der Server auch antwortet

**What to build:** Ein Dienstverwalter und der Mensch erkennen, ob der Server lebt und ob er Anfragen rechtzeitig beantwortet.

**Type:** task

**Status:** needs-triage

Verwandt: 311, 313, 350, 366

Prüfung: [12-Factor, Server ohne Fenster](../../../docs/twelve-factor.md#server-ohne-fenster), Faktor VII und IX

## Befund

Gelesen auf `115c11bda4`, gemessen am 29.12.2026 am Rechner des Nutzers.

- „Bereit“ meldet der Kern, sobald Tür und Freigabe stehen (`served` in `src/main/app/phases/surface.ts`). Am 29.12. antwortete die Seite nach 8 bis 10 Sekunden; danach lag der Hauptthread je nach Stand 40 Sekunden bis zwei Minuten bei über 80 Prozent.
- `HEAD /health` antwortet immer mit 204, solange die Freigabe gilt (`respond` in `src/main/adapters/remote-control/index.ts`). Ob der Kern überlastet ist, sagt es nicht.
- `core.status` nennt Fassungen, Fenster und Zugriff, aber keine Laufzeit und keine Last.
- Ein Prozess, der hängt, aber nicht endet, startet deshalb nicht neu: `Restart=` von systemd bemerkt nur ein Ende.

## Abnahmekriterien

- [ ] `core.status` nennt Laufzeit, ob der Start abgeschlossen ist und ob der Hauptthread zuletzt blockiert war.
  - Prüfung: standard · Test im Kern ohne Fenster · manual
- [ ] Der Dienst erfährt regelmäßig, dass der Kern lebt, und startet ihn neu, wenn das ausbleibt. Eine Frist, die auch ein beschäftigter Start einhält, ist gemessen und begründet.
  - Prüfung: critical · Hauptthread im Test anhalten, Neustart abwarten · manual
- [ ] Ein Neustart wegen eines Hängers ist im Protokoll als solcher zu erkennen und wiederholt sich nicht endlos.
  - Prüfung: critical · Test mit dauerhaftem Hänger · manual
- [ ] Der Weg ohne Kopplung verrät nichts über Projekte, Chats oder Last.
  - Prüfung: critical · Antwort ohne Token prüfen · manual

## Comments
