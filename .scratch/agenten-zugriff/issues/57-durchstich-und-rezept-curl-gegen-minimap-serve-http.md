# 57: Durchstich und Rezept: `curl` gegen `minimap serve --http`

**What to build:** Eine Journey ruft über HTTP eine Operation und einen Strom gegen einen Kern ohne Fenster, und ein Rezept zeigt den Weg für Skripte.

**Type:** task

**Blocked by:** 56, 34, 35

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 150, 170, 171

**Anforderungen:** A3, A4

Stand je Befund der ersten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Die Journey startet `minimap serve --http --folder` gegen ein eigenes Profil, legt ein Client-Token an, ruft `core.status` und liest drei Rahmen eines Stroms. Ein zweites `minimap serve --http` gegen den laufenden Kern ändert nichts.
  - Prüfung: standard · E2E unter Linux; nach `docs/howto/e2e-journey.md` · manual
- [ ] Ein Rezept unter `docs/howto/` zeigt Aufruf, Katalog und Strom mit `curl`, mit `127.0.0.1` in jedem Beispiel. Es nennt die Grenze des Rumpfs (32 768 Bytes; größere Eingaben gehen über die CLI), die Wörter des Zustands aus `core.status` und die Regel bei belegtem Port: kein Token senden, bevor `minimap core status` über die lokale Tür `running` nennt.
  - Prüfung: standard · Dokument im Diff · manual
- [ ] `docs/architecture.md` und der Abschnitt „Ziel“ des Plans führen HTTP danach als Gesicht.
  - Prüfung: review · Zeilen im Diff · manual

## Comments
