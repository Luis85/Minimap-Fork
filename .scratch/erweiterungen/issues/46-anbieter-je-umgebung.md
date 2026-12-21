# 46: Anbieter nach Zielumgebung auswählen

**What to build:** Die globale Reihenfolge der Erweiterungen beeinflusst, welcher Anbieter in einem anderen Ordner gewählt wird.

**Type:** bug

**Plan:** [Umsetzungsplan · B](../../architecture/specs/plugin-app-core.md#b-aktivierung-und-anbieter) · [Review · B3](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** 35

**Status:** needs-triage

## Was passiert

Die globale Reihenfolge der Erweiterungen beeinflusst, welcher Anbieter in einem anderen Ordner gewählt wird.

## Erwartet

Bei A mit z und B mit a,z wird in B unabhängig von der Öffnungsreihenfolge a.B gewählt.

## Umfang

PR #289, zuletzt c7474ec88. An src/main/ipc/plugins/host-capabilities.ts, user-extensions.ts und src/main/app/extension-host-parts.ts die Auswahl nach zulässigen Instanzen vor der Deduplizierung durchführen. Dieselbe Regel für die Anzeige im Fenster und den Aufruf im Hauptprozess verwenden. Vertrag der Fähigkeit message-delivery beibehalten.

## Abnahmekriterien

- [ ] Bei A mit z und B mit a,z wird in B unabhängig von der Öffnungsreihenfolge a.B gewählt.
  - Prüfung: review · Fenster und Host nennen denselben Gewinner. Das Schließen von A ändert den Gewinner in B nicht. · manual
- [ ] Profilvorrang, gesperrte, fehlende und nicht vertrauenswürdige Instanzen werden pro Umgebung korrekt behandelt.
  - Prüfung: review · Ohne Zielumgebung kann keine Ordnerinstanz gewählt werden. Widerruf wirkt vor dem nächsten Aufruf. · manual
- [ ] Ist eine Zustellung bereits möglich gewesen, wird kein zweiter Anbieter automatisch beauftragt.
  - Prüfung: review · Nach einem Timeout nach Versand bleibt das Ergebnis uncertain und der Ersatzzusteller hat null Aufrufe. · manual

## Comments

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
