# 69: Interzeptoren als Dienst des Hosts: Der Plugin-Host importiert `workflows` nicht mehr

**What to build:** Das Register der Interzeptoren wird ein Port, den der Plugin-Host hält und `workflows` liest. Die Abhängigkeit des Plugin-Hosts von `workflows` fällt.

**Type:** task

**Blocked by:** 56, workflow-board/68

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 97

**Anforderungen:** A10

Kein Eintrag der Erlaubnisliste. Der Weg steht in Abschnitt 5 der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Unabhängig von den übrigen Diensten. agent-harness/17 baut die Eingriffspunkte des Harness als Interzeptoren auf demselben Register.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `Interceptor`, `InterceptReply` und `Interceptors` stehen in `src/main/ports/interceptors.ts` und nennen nur Typen aus `src/shared`.
  - Prüfung: standard · Typecheck; Grenztest der Ports · manual
- [ ] `createInterceptors` und `localInterceptor` liegen im Plugin-Host; `workflows` bekommt das Register im Zusammenbau als Port.
  - Prüfung: standard · Bestehende Tests des Registers laufen am neuen Ort · manual
- [ ] `"workflows"` steht nicht mehr in der Zeile `{ "from": "plugin-host", … }` von `.fallowrc.main.jsonc`.
  - Prüfung: standard · `npm run check:push -- --voll` ohne Befund an der Grenze · manual
- [ ] Für Erweiterungen ändert sich nichts: `workflows.intercept(level, handler)`, das Feld `intercepts` im Manifest und die Freigabe je Lauf (ADR `0040`) verhalten sich wie vorher.
  - Prüfung: critical · Bestehende Tests der Eingriffe laufen unverändert · manual

## Comments
