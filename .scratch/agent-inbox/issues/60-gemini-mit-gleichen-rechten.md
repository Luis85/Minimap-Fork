# 60: Gemini in der Inbox mit denselben Rechten

**What to build:** Ein Agent mit Gemini kann in der Inbox dasselbe wie einer mit Claude Code, mit demselben Schutz je Profil, auch mit Schreibrechten.

**Type:** task

**Blocked by:** 17

**Status:** needs-triage

Tabelle „Gleichstand der Anbieter in der Inbox“ in [17](17-codex-als-zweiter-provider.md) · `src/main/adapters/gemini-provider/turns.ts` · `src/shared/cli-calls/profiles.ts` (`ANTIGRAVITY_PROFILES`) · `src/main/adapters/folder-tools/server-run.ts`

Heute setzt der Turn nur `agy --mode plan`, `accept-edits` oder `auto`. Was `agy` dabei außerhalb des Ordners liest oder schreibt, ist nicht gemessen, und die Werkzeuge der Inbox (Version 2) kommen nicht an.

## Abnahmekriterien

- [ ] Gemessen und im Ticket festgehalten: was `agy` je Modus im Ordner und außerhalb liest, schreibt und ausführt, auch über `../` und Verweise, und was eine Ablehnung meldet.
- [ ] „nur lesen“ liest, findet und sucht nur im Ordner, „bearbeiten“ ändert Dateien nur im Ordner, beide ohne Shell. Lässt sich ein Werkzeug von `agy` nicht begrenzen, ersetzt es Minimaps Server „folder“; schreiben kann er erst nach einer Wahl beim Start, die Vorgabe bleibt nur lesend.
- [ ] „eigene Einstellungen“ folgt den Regeln des Nutzers in `agy`; was sie nicht erlauben, wird abgelehnt.
- [ ] Was ein Turn nicht darf, endet als `permission-required`.
- [ ] Die Werkzeuge der Inbox (Version 2) laufen mit Gemini.
- [ ] Gemini steht in `tests/fakes/provider-turns.ts`; `provider-contract.test.ts`, `provider-profiles.test.ts` und `delivery-crash.test.ts` laufen mit seinem echten Adapter.
- [ ] Ein Turn ändert weder die Konfiguration von `agy` noch Dateien im Projekt, die nicht zum Auftrag gehören (ADR 0028).
- [ ] Was danach anders bleibt, steht in der Tabelle in 17 und als kurzes Wort im Profil.
