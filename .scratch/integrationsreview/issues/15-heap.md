# 15: Speicherabbruch der Typprüfung eingrenzen

**What to build:** Speicherspitze je Teilprojekt unter gleichen Bedingungen gegen main messen und die Ursache beheben.

**Type:** research

**Status:** needs-triage

[IR-15](../specs/befunde.md) · P1 · CI · Fehler im Prüflauf · 1–2 PT · Sicherheit hoch für Ausfall · Vor Merge ja

## Auswirkung

Auf macOS bricht die Prüfkette vor den Qualitätsnachweisen ab.

## Ziel

Speicherspitze je Teilprojekt unter gleichen Bedingungen gegen main messen und die Ursache beheben.

## Schritte zum Nachstellen

Job 151239606562 mit Node 24.23.0 auf macOS arm64 wiederholen. V8 meldet heap out of memory und Exit 134.

package.json, Skript typecheck und .github/workflows/checks.yml. Der Sammelbefehl enthält vier Compilerläufe. Das Protokoll grenzt den Teilschritt nicht eindeutig ein.

## Abnahmekriterien

- [ ] Zeit und maximale Speichernutzung je Teilprojekt für beide Stände protokolliert. Alle vier Prüfungen zweimal in Folge grün.
- [ ] Der gesamte Job besteht bei unverändertem Produktbudget und unveränderter Testauswahl.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Keine zwingende Vorarbeit innerhalb dieses Bereichs. [Prüfstand und Belege](../specs/pruefprotokoll.md).
