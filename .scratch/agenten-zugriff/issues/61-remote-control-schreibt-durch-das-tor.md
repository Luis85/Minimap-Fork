# 61: Remote Control schreibt durch das Tor

**What to build:** Die schreibenden Wege der Handyseite rufen Operationen des Katalogs als Art `device`; kein Weg von Remote Control ruft mehr einen Dienst am Tor vorbei.

**Type:** task

**Blocked by:** 53, 60, agent-harness/12, sessions/73, sessions/81

**Status:** needs-info — der Entwurf hat die zweite Prüfung nicht bestanden

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 92, 99, 148, 149, 167, 168

**Anforderungen:** A3, A11, A24

Regeln, die heute im Adapter entschieden werden: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 6.5. Rechte je Adresse: Teil 13. Vorschlag des Entwurfs, vom Nutzer nicht eigens entschieden: das Lesen vor einem Start unter „Sessions starten“ (Kriterium 1) und die Regel beim Abbruch der Verbindung (Kriterium 5). Stand je Befund der ersten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die Kriterien können sich noch ändern; gebaut wird erst, wenn die Befunde geklärt und erneut geprüft sind oder der Nutzer das Gate überspringt.

**Offene Frage aus der zweiten Prüfung:** Was gilt, wenn Fenster und Gerät oder zwei Geräte in derselben Session schreiben (vormerken, lenken oder `session-busy`)?

## Abnahmekriterien

- [ ] Auftrag, Lenken, Unterbrechen, Antwort auf eine Freigabe, Start einer nativen Session und Eingabe ins Terminal rufen `sessions.send`, `steer`, `interrupt`, `answer`, `start` und `remote.input`. Was die Seite vor einem Start liest (offene Projekte, Angebot je Projekt), kommt aus den lesenden Operationen aus sessions/81 und verlangt „Sessions starten“.
  - Prüfung: standard · Suche im Code: kein Aufruf von `startNative`, `item.steer`, `item.interrupt` oder `item.answer` im Adapter · manual
- [ ] Für die Art `device` gilt im Handler: Der erste Auftrag und der erste nach einem unbeaufsichtigten Profil laufen im Lesemodus; das Gerät lenkt nie in einen unbeaufsichtigten Lauf; ein Start vom Gerät kennt nur „Nur lesen“ und „Mit Freigabe“.
  - Prüfung: critical · Test je Regel · manual
- [ ] Die Rechte stimmen mit E148 und E168: Die Kopplung erlaubt Aufträge, auch in eine freie Terminal-Session; „Zusatzrechte“ erlaubt Freigaben, Tasten und Text; „Sessions starten“ den Start; Unterbrechen verlangt eines der zwei Rechte.
  - Prüfung: critical · Test: jede schreibende Adresse direkt mit und ohne ihr Recht · manual
- [ ] Bei der Schreibreservierung zählt ein Gerät wie der Besitzer (E168): Das Register behandelt seinen Aufruf wie einen des Fensters. Hält ein `minimap-agent` oder ein `external` die Reservierung, antwortet das Tor `session-busy`; mit „Zusatzrechte“ oder „Sessions starten“ unterbricht das Gerät jeden Lauf und übernimmt die Reservierung. Nichts wird still verworfen (A24).
  - Prüfung: critical · Test je Fall: Lauf des Fensters, Lauf eines Agenten, Unterbrechen mit und ohne Recht · manual
- [ ] Bricht die Verbindung des Handys im Aufruf ab, läuft ein begonnener Auftrag weiter; die Reservierung fällt mit dem Ende des Handlers, nicht mit der Verbindung.
  - Prüfung: standard · Test: Verbindung im Aufruf trennen, Reservierung danach frei · manual
- [ ] `docs/remote-control.md` und ADR `0053` nennen die Folge aus E167: Ein Auftrag in eine Terminal-Session ohne Rückfragen führt Befehle im Konto des Nutzers aus, geschützt durch den Einmalcode und das Gerätetoken; er zählt als Eingabe des Nutzers, nicht als autonomer Lauf. Der Absatz „Offen“ von ADR `0053` nennt E149.
  - Prüfung: review · Beide Dokumente im Diff · manual
- [ ] Die Paketprobe für Remote Control läuft gegen die neuen Wege.
  - Prüfung: standard · Lauf der Probe in der CI · manual

## Comments
