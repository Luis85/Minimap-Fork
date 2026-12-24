# 53: Remote Control liest durch das Tor

**What to build:** Die lesenden Wege der Handyseite (Liste, Session, Beiträge, Ströme, Pull Requests) rufen Operationen des Katalogs als Art `device`; die Adressen der Seite bleiben.

**Type:** task

**Blocked by:** 51, 49, sessions/72, agent-harness/11, 45, git/14

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 91, 92, 95, 148, 149, 167

**Anforderungen:** A3, A11

Abbildung der Routen: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 6.2 und, für die Adressen aus #358, Teil 13. Lesende Aufrufe stehen in keinem Protokoll; ob Handlungen mit Wirkung protokolliert werden, ist eine eigene Frage (P2-2; Erhebung, Teil 16). Stand je Befund der ersten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18.

**Wartet auf:** Pull Request #358 (Remote Control ausbauen) in `main` (E143)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Liste, Zustand, Beiträge, frühere Beiträge und die zwei Ströme der Handyseite kommen aus `sessions.list`, `get`, `read`, `watch` und `timeline`; kein lesender Weg ruft mehr `overview`, `nativeAccess` oder `history()` direkt.
  - Prüfung: standard · Suche im Code; bestehende Tests von Remote Control laufen · manual
- [ ] Adressen und Antworten der Handyseite bleiben, wie #358 sie in `src/shared/remote/` festlegt (E149); die Seite braucht keine Änderung.
  - Prüfung: standard · Bestehende Tests der Seite laufen unverändert · manual
- [ ] Pull Requests liest das Gerät über die lesenden Operationen des Bereichs Git.
  - Prüfung: standard · Test mit einem gekoppelten Gerät · manual
- [ ] Was ein Gerät ohne ein Recht nicht sieht, fehlt schon in der Antwort des Tors, nicht erst im Adapter: offene Freigaben ohne „Zusatzrechte“, die Kennung des Laufs ohne eines der zwei Rechte, Angebote zum Starten und Fortsetzen ohne „Sessions starten“.
  - Prüfung: critical · Test je Feld und je Recht am Tor, ohne den Adapter · manual
- [ ] Liste und Lesen brauchen kein offenes Fenster; nur der Bildschirm eines Terminals braucht eines (60).
  - Prüfung: standard · Test im Zusammenbau ohne Fenster · manual

## Comments
