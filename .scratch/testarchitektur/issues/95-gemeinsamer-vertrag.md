# 95: Zusammenspiel von Host, Ereignissen und Workflows absichern

**What to build:** Die drei gemeinsamen Szenarien aus dem Architekturreview als wiederholbare Prüfung am integrierten Stand ausführen.

**Type:** task

**Plan:** [Umsetzungsplan · C](../../architecture/specs/plugin-app-core.md#c-gemeinsamer-stand) · [Review · Integration](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** 94, workflows/61

**Status:** needs-triage

## Umfang

Gemeinsamer Integrationsstand aus #288 und #289. Die vorhandenen Modulprüfungen um den Weg über echte Register und Testadapter erweitern. Für den sichtbaren Ablauf die bestehende Workflow-Journey aus #288 nutzen. Vor Änderungen an E2E die Teststrategie und das Journey-Rezept lesen. Keine echten Provider, Teamdienste oder externen Schreibvorgänge.

## Abnahmekriterien

- [ ] Zwei Umgebungen öffnen, Anbieter auswählen, eine schließen und den Zustellstand der anderen prüfen.
  - Prüfung: critical · Keine falsche Zuständigkeit und keine zweite Zustellung nach einem unklaren Ergebnis. · manual
- [ ] Bei verzögertem Start und Hostwechsel greift die erste Pflichtprüfung. Journal und Ansicht nennen den Wartegrund.
  - Prüfung: critical · Kein unbestätigter Start und keine Ausführung durch Nachlesen oder Wiedergabe einer Spur. · manual
- [ ] Beim Nachlesen mit zwei Seiten, parallelem Eingang und Abmeldung gilt dieselbe Reihenfolge wie live. Die Freigabe nennt den gemeinsamen Commit und alle Prüfergebnisse.
  - Prüfung: critical · M1–M3, A1–A7 und B1–B3 haben jeweils einen passenden laufenden Test. Der Zielstand enthält keine offenen Konflikte. · manual

## Comments

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
