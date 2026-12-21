---
stage: build
---

# 59: Workflow-Ereignisse auf ihre Herkunft begrenzen

**What to build:** Die Auslöserauswahl eines Ordners akzeptiert ein projektspezifisches Erweiterungsereignis aus einem anderen Ordner.

**Type:** bug

**Plan:** [Umsetzungsplan · A](../../architecture/specs/plugin-app-core.md#a-ereignisse-und-workflows) · [Review · A4](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** prozesse-und-zusammenbau/13

**Status:** ready-for-agent

## Was passiert

Die Auslöserauswahl eines Ordners akzeptiert ein projektspezifisches Erweiterungsereignis aus einem anderen Ordner.

## Erwartet

Nur das berechtigte Projekt reagiert auf ein Ereignis seiner vertrauten und aktiven Erweiterung.

## Umfang

PR #288, zuletzt 11c648cd7. Die vertrauenswürdige Herkunft bei der Veröffentlichung in src/main/ipc/plugins/extension-events.ts bestimmen. In Live-Verteilung, Journal und src/shared/workflows/trigger-events.ts dieselbe Zielprüfung benutzen. Kein Vertrauen in das frei benannte Feld environment. Alte Journalzeilen ohne entscheidbare Herkunft nicht zur Ausführung verwenden.

## Abnahmekriterien

- [ ] Nur das berechtigte Projekt reagiert auf ein Ereignis seiner vertrauten und aktiven Erweiterung.
  - Prüfung: critical · A und B sind offen. Bei identischem Ereignisnamen zählt A genau einen Startkandidaten und B keinen, auch bei widersprüchlicher Nutzlast. · manual
- [ ] Für Abmeldung, Entzug, fehlende Herkunft und ausdrücklich globale Ereignisse gibt es getrennte Ergebnisse.
  - Prüfung: critical · Ohne Herkunft keine Projektwirkung. Eine global deklarierte Tatsache bleibt auf zugelassene Empfänger begrenzt. · manual
- [ ] Start und Warteknoten prüfen dieselbe Herkunft vor einer Wirkung. Neue Vertragsfelder sind versioniert und dokumentiert.
  - Prüfung: critical · Eine alte Journalzeile ohne eindeutige Bindung bewirkt keine Freigabe und wird als nicht zuordenbar behandelt. · manual

## Comments

21.12.2026 · c8ec21431 · Ereignisse einer anderen Umgebung lösen hier keine Arbeit aus. Wenn der Host die konkrete Instanz nicht eindeutig nennt, wird die Meldung abgewiesen. Freigabe zur Umsetzung nach dem [Abgleich des Zielstands](../../architecture/research/plugin-app-core/ausgangsstand.md). Persönliche Abnahme von Prozesse und Zusammenbau 13 bleibt offen.

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
