# 15: Kern-Plugins nur benötigte Ports übergeben

**What to build:** Die App übergibt jedem Kern-Plugin zur Laufzeit genau seine vereinbarten Operationen und Ressourcen.

**Type:** task

**Plan:** [Umsetzungsplan · C](../../architecture/specs/plugin-app-core.md#c-gemeinsamer-stand) · [Review · M2](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** erweiterungen/48

**Status:** needs-triage

## Umfang

Gemeinsamer Integrationsstand aus #288 und #289. In src/main/ipc/routes/all.ts und src/main/ipc/plugins/define.ts das gemeinsame Teile-Objekt durch explizite Projektionen ersetzen. Auch idle, Start bei Bedarf und Fehlerpfade einbeziehen. Vorhandene interne Zugriffe aus der Erlaubnisliste berücksichtigen. erweiterungen/38 entscheidet separat über die öffentliche API.

## Abnahmekriterien

- [ ] Zwei Test-Plugins mit verschiedenen Ports erhalten nur ihre eigenen Schlüssel. Ein schmaler TypeScript-Typ allein genügt nicht.
  - Prüfung: review · Der M2-Fall sieht nach der Umstellung nur needed. Ein nicht deklarierter Fremdport fehlt auch unter verschachtelten Eigenschaften. · manual
- [ ] Eine neue Erweiterung mit vorhandener Fähigkeit braucht keine Änderung an compose.ts und routes/all.ts.
  - Prüfung: review · Ein Testmodul lässt sich über den vorgesehenen Einstieg verdrahten und vollständig entfernen. · manual
- [ ] Startfehler, Abschalten und Austausch hinterlassen keine globalen Referenzen. Der öffentliche Vertrag bleibt frei von App-Interna.
  - Prüfung: review · M1 gibt Ressourcen einmal frei. Test und Typenpaket zeigen keine zusätzliche öffentliche Berechtigung. · manual

## Comments

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
