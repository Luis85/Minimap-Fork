# 62: Protokoll der Handlungen eines Geräts

**What to build:** Der Kern hält fest, was ein gekoppeltes Gerät mit Wirkung getan hat, und das Fenster zeigt es je Gerät.

**Type:** task

**Blocked by:** 49, 45

**Status:** needs-info — der Entwurf hat die zweite Prüfung nicht bestanden

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 84, 149, 167, 188

**Anforderungen:** A11, A23, A28

Entschieden mit E188; Abwägung in der [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 16: eigenes Protokoll, nur Handlungen mit Wirkung. Heute hält nichts fest, was ein Gerät getan hat.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die Kriterien können sich noch ändern; gebaut wird erst, wenn die Befunde geklärt und erneut geprüft sind oder der Nutzer das Gate überspringt.

## Abnahmekriterien

- [ ] Jeder Aufruf eines Geräts mit Wirkung (`sessions.send`, `steer`, `interrupt`, `answer`, `start`, `remote.input`) schreibt eine Zeile: Zeit, Kennung des Geräts, Operation, Session und das Ergebnis als Wort. Nie stehen Text, Taste oder Token darin. Lesende Aufrufe schreiben nichts.
  - Prüfung: critical · Test je Operation; Test sucht Auftragstext und Token im Protokoll · manual
- [ ] Ein Aufruf, den das Tor mangels Recht abweist, steht ebenfalls darin.
  - Prüfung: standard · Test: Aufruf ohne „Zusatzrechte“ · manual
- [ ] Das Protokoll liegt im Profil neben dem Journal der Erteilungen, wird nur angehängt, hat eine Grenze für seine Größe und wandert nur vorwärts (A28).
  - Prüfung: standard · Test: Drehen der Datei bei der Grenze, alte Datei bleibt · manual
- [ ] Das Fenster zeigt je Gerät, wann es zuletzt etwas getan hat; das Lesen des Protokolls ist eine Operation mit dem Merkmal „nur der Mensch“. Texte nur aus dem Katalog `src/shared/i18n/`.
  - Prüfung: standard · Komponententest; Test je Art von Aufrufer · manual

## Comments
