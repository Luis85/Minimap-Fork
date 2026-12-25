# 61: Remote Control schreibt durch das Tor

**What to build:** Die schreibenden Wege der Handyseite rufen Operationen des Katalogs als Art `device`; hinter der Anmeldung ruft kein Weg von Remote Control mehr einen Dienst am Tor vorbei.

**Type:** task

**Blocked by:** 53, 60, agent-harness/12, sessions/73, sessions/81

**Status:** needs-info — der Entwurf hat die dritte Prüfung nicht bestanden (kein P0); offen sind nur Punkte zu Geräten am Tor

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 92, 99, 148, 149, 167, 168, 200, 201, 206, 208

**Anforderungen:** A3, A11, A24

Regeln, die heute im Adapter entschieden werden: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 6.5. Rechte je Adresse: Teil 13. Die Tabelle zu Kriterium 4 und 5 steht in ADR `0054`, „Fenster und Gerät in derselben Session“. Stand heute: Ein Auftrag vom Handy in einen aktiven Lauf wird gelenkt; kann der Anbieter nicht lenken, weist der Rechner ihn ab (`writable` und `send` in `src/main/remote-control/native-chat.ts`). E201 macht daraus Vormerken. Die Grenze je Gerät und Minute (E208) prüft 49, Kriterium 7. Ein Start vom Handy kann heute einen neuen Worktree anlegen und die Session mit einem Pull Request verknüpfen (`folder` in `remoteStart`, `src/shared/remote/index.ts`; `src/main/remote-control/session-start.ts`); beides sind Eingaben von `sessions.start`, keine eigenen Operationen der Liste. Vorschlag des Entwurfs, vom Nutzer nicht eigens entschieden (ADR `0054`, „Offen“): der Name `remote.projects`; dass Lenken und Antworten keine eigene Reservierung nehmen (Kriterium 5); die Regel beim Abbruch der Verbindung im LAN (Kriterium 6; E197 gilt für `/api/v1`); neuer Worktree und Verknüpfung als Teil des Starts. Stand je Befund der ersten und der zweiten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18 und 19.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die zweite Fassung des Entwurfs vom 25. Dezember 2026 (E195 bis E208) hat die dritte Prüfung nicht bestanden ([Bericht](../../architecture/research/einordnung/n-dritte-pruefung-http-remote-control.md)): kein P0; „HTTP auf Loopback“ ist ohne offenen P1, fünf P1 betreffen Geräte am Tor. Gebaut wird erst, wenn der Nutzer das Gate für dieses Ticket freigibt.

**Entschieden am 25. Dezember 2026:** Fenster und Gerät sind in einer Session derselbe Schreiber, zwei Geräte ebenso: Ein Auftrag in einen laufenden Lauf wird gelenkt, wenn der Anbieter das kann, sonst vorgemerkt; zwischen ihnen gibt es kein `session-busy` (E201). Tabelle je Halter, Rufendem und Operation: ADR `0054`.

**Zweite Fassung (25. Dezember 2026):** Die Kriterien sind nach den Befunden N1 bis N16 der [zweiten Prüfung](../../architecture/research/einordnung/l-zweite-pruefung-http-remote-control.md) und nach E195 bis E208 überarbeitet; welcher Befund wo steht, nennt die Erhebung in Teil 19. Die erneute Prüfung steht aus.

Aus der dritten Prüfung ([Bericht](../../architecture/research/einordnung/n-dritte-pruefung-http-remote-control.md), B4): Die Suche nach einzelnen Namen belegt die Grenze nicht; die Regel über Importe ersetzt sie.

## Abnahmekriterien

- [ ] Auftrag, Lenken, Unterbrechen, Antwort auf eine Freigabe, Start einer nativen Session und Eingabe ins Terminal rufen `sessions.send`, `steer`, `interrupt`, `answer`, `start` und `remote.input`. Was die Seite vor einem Start liest, kommt aus `remote.projects` (neu, nur für Geräte: Kennung und Name der offenen Projekte, ohne Pfad) und aus den Operationen der Einträge `native.connection` und `native.capabilities` aus sessions/81; alle drei verlangen „Sessions starten“ (E200). Kein Weg von Remote Control ruft `native.discover`, `native.folderFiles` oder `native.folderSkills`. `/pair`, `/health` und die Seite bleiben vor dem Tor (E206).
  - Prüfung: standard · Suche im Code: kein Aufruf von `startNative`, `item.steer`, `item.interrupt` oder `item.answer` im Adapter und unter `src/main/remote-control/`; Test: `/projects` und `/offer/<id>` ohne „Sessions starten“ weist das Tor ab · manual
- [ ] Für die Art `device` gilt im Handler: Der erste Auftrag und der erste nach einem unbeaufsichtigten Profil laufen im Lesemodus; das Gerät lenkt nie in einen unbeaufsichtigten Lauf; ein Start vom Gerät kennt nur „Nur lesen“ und „Mit Freigabe“.
  - Prüfung: critical · Test je Regel · manual
- [ ] Die Rechte stimmen mit E148 und E168: Die Kopplung erlaubt Aufträge, auch in eine freie Terminal-Session; „Zusatzrechte“ erlaubt Freigaben, Tasten und Text; „Sessions starten“ den Start; Unterbrechen verlangt eines der zwei Rechte.
  - Prüfung: critical · Test: jede schreibende Adresse direkt mit und ohne ihr Recht · manual
- [ ] Fenster und Geräte sind in einer Session derselbe Schreiber, der Besitzer (E168, E201); das Register führt für sie eine gemeinsame Reservierung. Läuft ein Lauf, den Fenster oder Gerät begonnen haben, wird ein weiterer Auftrag von Fenster oder Gerät gelenkt, wenn der Anbieter das kann, sonst vorgemerkt und nach dem Turn zugestellt. `session-busy` gibt es zwischen ihnen nicht, auch nicht zwischen zwei Geräten. Hält ein `minimap-agent` oder ein `external` die Reservierung, antwortet das Tor einem Gerät `session-busy`; mit „Zusatzrechte“ oder „Sessions starten“ unterbricht das Gerät jeden Lauf und übernimmt die Reservierung. Nichts wird still verworfen (A24).
  - Prüfung: critical · Test je Zeile der Tabelle „Halter, Rufender, Operation“ in ADR `0054` mit dem dort genannten Ergebnis: Lauf des Fensters und Auftrag vom Gerät (gelenkt; mit einem Anbieter ohne Lenken vorgemerkt und nach dem Turn zugestellt); Lauf des Geräts und Auftrag am Fenster (ebenso); zwei Geräte (ebenso); Lauf eines Agenten (`session-busy`); Unterbrechen mit und ohne Recht · manual
- [ ] `sessions.steer` und `sessions.answer` nehmen keine eigene Reservierung: Lenken wirkt auf den Lauf des Besitzers, eine Antwort auf die offene Freigabe. Ein Auftrag vom Gerät trägt die Folgenummer, die die Seite zuletzt gelesen hat, auch wenn er gelenkt wird: Die Kennung des Laufs sieht ein Gerät mit bloßer Kopplung nicht (53, Kriterium 4), der Handler für `device` prüft die Folgenummer und setzt die Kennung des laufenden Laufs selbst ein (agent-harness/11, Kriterium 5). Stimmt die Folgenummer nicht mehr, weil Fenster oder ein zweites Gerät dazwischen geschrieben haben, antwortet die Operation mit ihrem geschlossenen Grund für einen veralteten Stand und stellt nichts zu; das ist nie `session-busy`. Unterbrechen und Antworten tragen die Kennung des Laufs, die die Seite mit ihrem Recht sieht. Von zwei Antworten auf dieselbe Freigabe gilt die erste (agent-harness/12).
  - Prüfung: critical · Test: Auftrag vom Gerät mit veralteter Folgenummer nach einem Auftrag am Fenster; Test: gelenkter Auftrag vom Gerät mit veralteter Folgenummer; Test: Unterbrechen mit der Kennung eines beendeten Laufs; Test: Fenster und Gerät beantworten dieselbe Freigabe · manual
- [ ] Bricht die Verbindung des Handys im Aufruf ab, läuft ein begonnener Auftrag weiter; die Reservierung fällt mit dem Ende des Handlers, nicht mit der Verbindung.
  - Prüfung: standard · Test: Verbindung im Aufruf trennen, Reservierung danach frei · manual
- [ ] `docs/remote-control.md` und ADR `0053` nennen die Folge aus E167: Ein Auftrag in eine Terminal-Session ohne Rückfragen führt Befehle im Konto des Nutzers aus, geschützt durch den Einmalcode und das Gerätetoken; er zählt als Eingabe des Nutzers, nicht als autonomer Lauf. Der Absatz „Offen“ von ADR `0053` nennt E149 und die Aufteilung aus E208: ADR `0054` trägt die Seite des Tors, ADR `0053` Server, Kopplung und Adressen.
  - Prüfung: review · Beide Dokumente im Diff · manual
- [ ] Eine Regel hält, dass hinter der Anmeldung kein Weg am Tor vorbeiführt (E167): `src/main/remote-control/` und `src/main/adapters/remote-control/` importieren aus dem Hauptprozess nur noch das Tor, den Gerätebestand, das Protokoll der Geräte und ihre eigenen Dateien. Jede Ausnahme steht einzeln und begründet in der Liste der Regel; erlaubt sind dort nur die Wege vor der Anmeldung (`/pair`, `/health`, die Seite, E206). Die Paketprobe für Remote Control läuft gegen die neuen Wege.
  - Prüfung: critical · Regeltest mit Gegenprobe: Ein direkter Import eines Dienstes für Sessions, Terminals, Worktrees oder Pull Requests lässt ihn scheitern; Paketprobe · manual

## Comments
