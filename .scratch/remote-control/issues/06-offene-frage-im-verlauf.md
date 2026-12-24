---
stage: build
---

# 06: Offene Frage im Verlauf zeigen

**What to build:** Wartet eine fremde Session auf eine Antwort, steht die Frage mit ihren Antworten am Ende des Verlaufs, nur lesbar.

**Type:** task

**Blocked by:** 05

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 9

**Anforderungen:** A4

## Hinweise zum Bau

- Entwurf: `prototype/ausbau/Anfrage.vue` (`locked`, `elsewhere`).
- Eine Freigabe lässt sich im Transkript nicht von einem laufenden Werkzeug unterscheiden; dafür gibt es nur `waitingFor` aus `claude agents --json`.
- Die Frage steht vor der Antwort im Transkript, belegt im Plan (Neu genutzte Fähigkeiten).

## Abnahmekriterien

- [ ] Eine offene Frage steht mit ihren Antworten am Ende des Verlaufs, ohne Eingabe, mit „Antworte dort, wo sie läuft.“
  - Prüfung: standard · Test mit Transkript ohne Ergebnis zur Frage · studio
- [ ] Ist sie beantwortet, verschwindet die Karte.
  - Prüfung: standard · Test mit Ergebnis · manual
- [ ] Kennt Minimap nur den Grund des Wartens, steht dieser Grund da und keine erfundene Frage.
  - Prüfung: standard · Test mit `waitingFor` ohne Frage im Transkript · manual

## Comments

- Gebaut in Welle 3 (f43e466b3, 2863c88e9, 687c7d7ab), Prüfung am Ende. Von Hand offen: eine echte wartende Session in der App.
