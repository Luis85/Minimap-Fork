# 81: Ein Agent auf Autopilot

**What to build:** Ein Schalter je Agent und Umgebung, lokal je Rechner: An holt sich das Mini-Brain die nächste Arbeit aus dem Backlog des Agenten, aus reagiert der Agent nur, wenn er angesprochen wird.

**Type:** task

**Blocked by:** 80, 79, 78, sessions/74

**Status:** needs-info — wartet auf die Entscheidung zum Autopilot je Ordner (E39)

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 8 · Entscheidungen 39, 51, 72, 90, 105

**Anforderungen:** A20, A23, A25

## Abnahmekriterien

- [ ] Der Schalter liegt im Profil je Ordner und ist ab Werk aus. Einschalten ist eine Operation mit dem Merkmal „nur der Mensch“.
  - Prüfung: critical · Test über das Tor je Art von Aufrufer · manual
- [ ] Braucht der Agent eine Operation über seiner Stufe, landet eine Anfrage in der Inbox des Nutzers; er stellt die Arbeit zurück und nimmt die nächste (E51).
  - Prüfung: critical · Test: Anfrage in der Inbox, nächstes Ticket begonnen, kein Ausweichen auf einen anderen Weg · manual
- [ ] Nach einem Neustart des Kerns arbeitet er erst weiter, wenn jeder frühere Lauf abgeglichen ist (E105); `max_concurrent_runs` und 50 Läufe am Tag als Startwert begrenzen ihn (E90).
  - Prüfung: critical · Test mit `unclear`-Lauf und mit erreichter Grenze · manual
- [ ] Die Läufe sind native Läufe über den Harness (E72).
  - Prüfung: standard · Test: Eintrag im Register mit Herkunft Autopilot · manual

## Comments
