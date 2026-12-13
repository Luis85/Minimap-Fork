# 03: Erweiterungs-Host im Kern mit leerer Liste

**What to build:** Baut die Typen `definePlugin`, `defineMainPlugin`, `defineRendererPlugin` und den Host in Haupt und Renderer, der Vertrag, Routen, Seiten, Reiter, Befehle, Einstellungen und Texte aus der Liste der Kern-Erweiterungen ableitet; die Liste ist noch leer.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Mit leerer Liste verhält sich die App wie vorher; `npm run check` grün ohne geänderte Tests oder Regeln.
- [ ] Jede Erweiterung bekommt einen Kind-`Scope` im Haupt und einen Effekt-Bereich im Renderer; Abschalten gibt alles frei, was sie registriert hat (Unit-Test mit einer Probe-Erweiterung).
- [ ] Beiträge werden aus den Daten der Erweiterung gelesen, bevor ihr Code läuft; Code startet beim ersten Gebrauch (Q17).
- [ ] Befehle bekommen namensräumige IDs `<id>.<befehl>`, die für die CLI taugen (Q24); Einstellungsschlüssel `<id>.<key>`, Kollisionen scheitern an der Typprüfung.
- [ ] Texte: Kern-Erweiterungen ohne de oder en scheitern an der Typprüfung (Q19).
- [ ] `docs/architecture.md` beschreibt den Host; ein Rezept „Neue Kern-Erweiterung“ unter `docs/howto/`.

## Comments
