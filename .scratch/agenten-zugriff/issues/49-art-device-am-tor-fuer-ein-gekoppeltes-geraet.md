# 49: Art `device` am Tor für ein gekoppeltes Gerät

**What to build:** Ein Aufruf eines gekoppelten Geräts kommt als Art `device` mit der Kennung des Geräts am Tor an und darf nur die feste Liste von Operationen aus E148 und E168 rufen. Für diese Art ist das Tor eine Sicherheitsgrenze, kein Gurt (E167).

**Type:** task

**Blocked by:** 43, 51, 59, 54

**Status:** needs-info — der Entwurf hat die zweite Prüfung nicht bestanden

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 91, 95, 107, 148, 167, 168, 169

**Anforderungen:** A3, A11, A23

Tabelle Operation → Recht, mit der heutigen Adresse der Handyseite: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 13. Die Schreibreservierung für Geräte (E168) prüfen 60 und 61, weil sie das Register aus sessions/71 brauchen. Vorschlag des Entwurfs, vom Nutzer nicht eigens entschieden: Das Lesen vor einem Start steht in Kriterium 2 unter „Sessions starten“; E148 nennt es nicht. Stand je Befund der ersten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18. Stand nach Pull Request #351: `no-window` ist ein eigener Grund von `view.show` und `view.capture` (`src/shared/agent-api/operations/see-what-the-human-sees.ts`), kein allgemeiner Grund des Tors. Antwortet das Tor damit, kommt er nach `AGENT_API_REASONS`.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die Kriterien können sich noch ändern; gebaut wird erst, wenn die Befunde geklärt und erneut geprüft sind oder der Nutzer das Gate überspringt.

**Offene Frage aus der zweiten Prüfung:** Woher nimmt der Aufruf eines Geräts seine Umgebung, und was gilt für einen Ordner ohne Fenster? Die feste Liste braucht Kennungen statt Verweise auf git/14 und sessions/81.

## Abnahmekriterien

- [ ] Ein Gerätetoken ergibt einen Aufrufer der Art `device` mit der Kennung des Geräts und seinen Rechten, gebunden an das Profil und an keinen Ordner. Ein abgelaufenes oder widerrufenes Token und ein Eintrag, der den Abgleich aus 59 nicht besteht, ergeben keinen Aufrufer.
  - Prüfung: critical · Test mit gültigem, abgelaufenem und widerrufenem Token und mit einem Eintrag ohne Zeile im Journal · manual
- [ ] Die feste Liste steht als Daten am Tor, je Operation mit dem Recht, das sie verlangt. Mit Kopplung: `sessions.list`, `sessions.get`, `sessions.read`, `sessions.watch`, `sessions.timeline`, `sessions.send`, `sessions.steer`, die lesenden Operationen für Pull Requests (git/14), `remote.screen` und `remote.input` mit einem Auftrag. Mit „Zusatzrechte“: `sessions.answer` und `remote.input` mit Taste oder Text; Strg+C ist eine Taste. Mit „Zusatzrechte“ oder „Sessions starten“: `sessions.interrupt`. Mit „Sessions starten“: `sessions.start` für native Sessions und, was die Handyseite vor einem Start liest (Fähigkeiten des Anbieters und Arbeitsordner aus sessions/81).
  - Prüfung: critical · Test: Die Daten am Tor stimmen mit der Tabelle der Erhebung überein; Test je Operation und je Recht · manual
- [ ] Jede Operation der Liste, direkt und ohne ihr Recht gerufen, wird abgewiesen: ohne Kopplung, ohne „Zusatzrechte“, ohne „Sessions starten“. Ein Test scheitert, wenn eine Operation der Liste keinen solchen Fall hat.
  - Prüfung: critical · Test je Operation ohne ihr Recht; Regeltest über die Liste · manual
- [ ] Eine Operation außerhalb der Liste weist das Tor für `device` mit einem geschlossenen Grund ab, mit jedem Recht.
  - Prüfung: critical · Test mit `settings.set`, `sessions.end`, `sessions.rename`, `catalog.list` und `core.status` · manual
- [ ] Ein Gerät liest die Sessions aller Ordner, die der Kern kennt. Schreiben und starten kann es nur in einer Umgebung, die in einem Fenster offen ist; sonst antwortet das Tor `no-window`. Unter `minimap serve` ohne Fenster bleibt es beim Lesen (E148).
  - Prüfung: critical · Test mit geschlossener Umgebung und ohne Fenster, je für eine lesende und eine schreibende Operation · manual
- [ ] Wird ein Recht entzogen oder das Gerät entfernt, gilt das für den nächsten Aufruf, auch für einen, der schon wartet.
  - Prüfung: critical · Test: Entzug zwischen Annahme und Ausführung eines Aufrufs · manual

## Comments
