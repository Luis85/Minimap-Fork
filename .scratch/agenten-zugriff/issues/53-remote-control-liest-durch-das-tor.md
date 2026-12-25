# 53: Remote Control liest durch das Tor

**What to build:** Die lesenden Wege der Handyseite (Liste, Session, Beiträge, Ströme, Pull Requests) rufen Operationen des Katalogs als Art `device`; die Adressen der Seite bleiben.

**Type:** task

**Blocked by:** 51, 49, sessions/72, agent-harness/11, 45, git/14, 60

**Status:** needs-info — der Entwurf hat die dritte Prüfung nicht bestanden (kein P0); offen sind nur Punkte zu Geräten am Tor

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 91, 92, 95, 148, 149, 167, 199, 200, 203, 206

**Anforderungen:** A3, A11

Abbildung der Routen: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 13, Tabelle „Adresse der Handyseite → Kennung“ (Teil 6.2 ist überholt). Lesende Aufrufe stehen in keinem Protokoll; sie setzen nur „zuletzt gesehen“ am Gerät (E203, 62). Zu Kriterium 4: Heute schützt die Ströme, dass der Adapter nur „geändert“ weitergibt (`src/main/adapters/remote-control/stream.ts`); am Tor tragen die Rahmen Daten. Zu Kriterium 6, am Code von heute geprüft: `/pull-sessions/<id>` liest die Arbeitsordner des Projekts (`sessions.folders` in `src/main/remote-control/pull-sessions.ts`) und den Ort des Pull Requests über die Fähigkeit `pull-request-sessions` und gibt nur Kennungen von Sessions und zwei Wahrheitswerte heraus; die Ansicht eines Pull Requests trägt Name und Spalte seiner Tickets (`read` in `src/main/ipc/plugins/pull-requests/view.ts`); das Angebot vor einem Start nennt, ob ein neuer Worktree möglich ist (`src/main/remote-control/starts.ts`). E200 nennt keine der drei. Stand je Befund der ersten und der zweiten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18 und 19.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die zweite Fassung des Entwurfs vom 25. Dezember 2026 (E195 bis E208) hat die dritte Prüfung nicht bestanden ([Bericht](../../architecture/research/einordnung/n-dritte-pruefung-http-remote-control.md)): kein P0; „HTTP auf Loopback“ ist ohne offenen P1, fünf P1 betreffen Geräte am Tor. Gebaut wird erst, wenn der Nutzer das Gate für dieses Ticket freigibt.

**Zweite Fassung (25. Dezember 2026):** Die Kriterien sind nach den Befunden N1 bis N16 der [zweiten Prüfung](../../architecture/research/einordnung/l-zweite-pruefung-http-remote-control.md) und nach E195 bis E208 überarbeitet; welcher Befund wo steht, nennt die Erhebung in Teil 19. Die erneute Prüfung steht aus.

Bildschirm und Änderungen eines Terminals kommen aus `remote.screen` (agenten-zugriff/60, letztes Kriterium); `sessions.timeline` weist Terminals ab.

## Abnahmekriterien

- [ ] Liste, Zustand, Beiträge, frühere Beiträge und die zwei Ströme der Handyseite kommen aus `sessions.list`, `get`, `read`, `watch` und `timeline`; kein lesender Weg ruft mehr `overview`, `nativeAccess` oder `history()` direkt.
  - Prüfung: standard · Suche im Code; bestehende Tests von Remote Control laufen · manual
- [ ] Adressen und Antworten der Handyseite bleiben, wie #358 sie in `src/shared/remote/` festlegt (E149); die Seite braucht keine Änderung. `/pair`, `/health` und die Seite selbst bleiben vor dem Tor (E206).
  - Prüfung: standard · Bestehende Tests der Seite laufen unverändert · manual
- [ ] Pull Requests liest das Gerät über `pullRequests.list` und `pullRequests.inspect`, mit Namen und Zustand der Checks (E200), und nur für offene Projekte. Kein Weg von Remote Control ruft `pullRequests.workflows`: Läufe und Protokolle der CI erreichen kein Gerät.
  - Prüfung: critical · Test mit einem gekoppelten Gerät; Suche im Code nach `pullRequests.workflows` unter `src/main/remote-control/` und im Adapter · manual
- [ ] Was ein Gerät ohne ein Recht nicht sieht, fehlt schon in der Antwort des Tors, nicht erst im Adapter: offene Freigaben ohne „Zusatzrechte“, die Kennung des Laufs ohne eines der zwei Rechte, Angebote zum Starten und Fortsetzen ohne „Sessions starten“. Dasselbe gilt für jeden Rahmen der Ströme `sessions.watch` und `sessions.timeline`, Momentaufnahme wie Änderung: Kein Rahmen für ein Gerät trägt ein Feld, das die Antwort von `sessions.get` oder `sessions.read` demselben Gerät verweigert.
  - Prüfung: critical · Test je Feld und je Recht am Tor, ohne den Adapter, für die Antwort und für die Rahmen beider Ströme; Test: „Zusatzrechte“ bei offenem Strom entziehen, kein späterer Rahmen trägt eine Freigabe · manual
- [ ] Liste und Lesen brauchen kein offenes Fenster; nur der Bildschirm eines Terminals braucht eines (60). Remote Control läuft, solange der Kern lebt und sein Schalter an ist, auch nachdem das letzte Fenster geschlossen ist; das Gerät liest dann nur (E203).
  - Prüfung: standard · Test im Zusammenbau ohne Fenster; Test: letztes Fenster schließen, Lesen geht weiter, ein Auftrag antwortet `no-window` · manual
- [ ] Drei Angaben der heutigen Seite haben in der festen Liste keine Kennung: die Sessions eines Pull Requests (`/pull-sessions/<id>`), Name und Spalte der Tickets in der Ansicht eines Pull Requests, und ob ein Start einen neuen Worktree anlegen kann. Vor dem Bau steht je Angabe die Entscheidung des Nutzers im Plan: welche Operation der Liste sie trägt, oder dass die Seite sie nicht mehr zeigt. Kein Weg liest sie am Tor vorbei.
  - Prüfung: review · Entscheidung im Plan; Kommentar im Ticket; Suche im Code nach `sessions.folders` und den Fähigkeiten `pull-request-view` und `pull-request-sessions` unter `src/main/remote-control/` · manual

## Comments
