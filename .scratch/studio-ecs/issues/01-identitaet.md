---
stage: build
---

# 01: Identität und Verweise je Umgebung

**What to build:** Ein Flow-Schritt bleibt über Umbenennung und Verschieben hinweg identifizierbar. Der Vertrag unterscheidet Objekt, Platzierung, Kopie und Revision.

**Type:** task

**Plan:** [Entscheidungen D2, D4, D11](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Status:** ready-for-agent

## Umsetzungsschnitt

Reine Typen und Valibot-Schemas unter src/shared/studio für Objekt-, Revisions- und Platzierungsverweise. Vorbild ist src/shared/studio/ids.ts. Der Test benennt S um, verschiebt A und löst B nach einem erneuten Laden auf. Keine Umstellung bestehender Dateien.

## Abnahmekriterien

- [ ] Zwei Platzierungen verweisen auf S. Eine folgt Revision 8, die andere bleibt bei 7. Eine unabhängige Kopie bekommt eine neue Kennung.
  - Prüfung: standard · A und B zeigen 8 und 7 bei unveränderter Schrittkennung · manual
- [ ] Entfernen und Wiederverbinden einer Quelle erhält beide Positionen. Gleichnamige Objekte aus zwei Umgebungen werden nie zusammengelegt.
  - Prüfung: standard · Die zweite Umgebung erhält keine Verknüpfung · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Tabellentests zu S, A und B mit zwei Umgebungen und einer fehlenden Revision · manual

## Comments

21.12.2026 · Übergabe an den Autopilot. Abgrenzung und zwei Fassungen sind prüfbar.

21.12.2026 · Umsetzung in 5d0e1f35b. Die Verweise werden im Speicher aufgelöst. Platzierungen enthalten keine Positionsdaten. Das aufrufende Modul liefert eine eindeutige Quelle je Umgebung, Typ und ID. Keine Änderung der bisherigen Speicherung. Die 17 neuen Tests bestanden einschließlich 8/7 nach Neuladen und der fehlenden Revision. Spezifikations- und Standardreview ohne P0/P1.

Lokaler Schnelllauf gegen b08253b41 mit drei Workern. Typen und oxlint bestanden. Vitest meldete „HookTimeoutError: Hook timed out in 10000ms“ für EnvironmentView.keys.test.ts:30, beforeAll(loadInbox). 1.391 von 1.392 Dateien bestanden. Einzellauf der betroffenen Datei mit einem Worker anschließend 19/19 bestanden. Keine Zeitgrenze geändert. Die abschließende Prüfung am PR steht noch aus.
