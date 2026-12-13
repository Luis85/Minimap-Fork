# 05: Routen und Zusammenbau je Erweiterung

**What to build:** Verdrahtet Routen und Teile im Zusammenbau je Kern-Erweiterung über `uses`/`provides` statt über die Sammelstellen `src/main/ipc/routes/all.ts` und `src/main/app/compose.ts`, damit parallele Arbeit dort nicht mehr kollidiert.

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Eine neue Kern-Erweiterung ändert `routes/all.ts` und `compose.ts` nicht; nachgewiesen mit einer Probe-Erweiterung im Test.
- [ ] Abhängigkeiten zwischen Erweiterungen sind typisiert, starten in Abhängigkeitsfolge, Zyklen scheitern (Q22); fehlt eine, steht die Erweiterung als „braucht X“.
- [ ] fallow: eine Zone je Erweiterung, keine neuen Zyklen; `npm run quality:change` ohne neuen Befund.

## Comments
