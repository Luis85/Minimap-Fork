# 64: Hinweis, wenn der Kern das Abmelden am Mac aufhält

**What to build:** Meldet sich der Nutzer unter macOS ab, während der Kern ohne Fenster läuft und etwas arbeitet, hält Minimap das Abmelden auf und sagt, warum. Heute bricht es ohne ein Wort ab.

**Type:** task

**Blocked by:** 33

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 263, 274

**Anforderungen:** A25

Erst nach dem zweiten Meilenstein (E274). Die App mit Fenster fragt an dieser Stelle schon; der Kern ohne Fenster hat keines. Das Verhalten ist bisher nur aus dem Code gelesen, nicht auf einem Mac erprobt.

## Abnahmekriterien

- [ ] Läuft der Kern ohne Fenster und hält laufende oder ungespeicherte Arbeit ihn, nennt ein Hinweis beim Abmelden in beiden Sprachen, was ihn hält und was der Nutzer tun kann. Er erscheint, ohne dass vorher ein Fenster offen war.
  - Prüfung: critical · Von Hand auf einem Mac: abmelden mit laufender Session · manual
- [ ] Hält nichts den Kern, erscheint kein Hinweis, und das Abmelden geht durch.
  - Prüfung: critical · Test der Entscheidung ohne Electron; von Hand auf einem Mac · manual
- [ ] Der Hinweis beendet nichts von selbst: Laufende Arbeit endet nur, wenn der Nutzer es wählt.
  - Prüfung: critical · Test je Wahl · manual
- [ ] Mit offenem Fenster verhält sich die App wie bisher.
  - Prüfung: standard · Die bestehenden Tests zum Beenden laufen durch · manual

## Comments
