# 15: Inventar im Studio untersuchen

**What to build:** Die Inventaransicht trennt statische Hinweise, bestätigte Registrierungen und beobachtete Instanzen. Filter und Rückverweise funktionieren je Stand und Umgebung.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 07, 09

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die Wahl eines Watchers führt direkt zur richtigen Quelle und ihren Verbrauchern. Suchwechsel, leere Treffer und gelöschte Dateien lassen keine falsche Auswahl zurück.
  - Prüfung: standard · Bei identischen Dateinamen öffnet sich die richtige Revision · studio
- [ ] Eine Zuordnung zeigt vor der Übernahme den Unterschied. Ein fremder Branch verändert die lokale Fassung nicht.
  - Prüfung: standard · Die Modellrevision bleibt bei bloßer Ansicht unverändert · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Studio-Test mit zwei Ständen, gleichnamigen Dateien, abgelaufener Beobachtung und Filterwechsel · studio

## Comments
