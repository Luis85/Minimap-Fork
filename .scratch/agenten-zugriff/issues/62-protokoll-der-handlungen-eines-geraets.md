# 62: Protokoll der Handlungen eines Geräts

**What to build:** Der Kern hält fest, was ein gekoppeltes Gerät mit Wirkung getan hat, und das Fenster zeigt es je Gerät.

**Type:** task

**Blocked by:** 49, 45

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 84, 149, 167, 188

**Anforderungen:** A11, A23, A28

Entschieden mit E188; Abwägung in der [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 16: eigenes Protokoll, nur Handlungen mit Wirkung. Heute hält nichts fest, was ein Gerät getan hat.

**Wartet auf:** Pull Request #358 (Remote Control ausbauen) in `main` (E143)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befund P2-2, entschieden mit E188. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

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
