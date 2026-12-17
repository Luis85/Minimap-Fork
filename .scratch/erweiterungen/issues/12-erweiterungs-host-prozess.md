# 12: Erweiterungs-Host-Prozess, Vertrag ext.<id> und Fehlerverhalten

**What to build:** Startet die Haupt-Teile der Nutzer-Erweiterungen in einem gemeinsamen `utilityProcess`, verbindet ihren Vertragsbereich `ext.<id>.*` per MessagePort mit dem Renderer-Teil und regelt Absturz, Neustart und abgesicherten Start (Q12, Q20, Q23).

**Type:** task

**Blocked by:** 10, architecture/115

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Haupt-Teile laufen im Erweiterungs-Host; Aufrufe in beide Richtungen werden auf beiden Seiten mit denselben Valibot-Schemas geprüft.
- [ ] Die API v1 erreicht der Host nur über den MessagePort zum Hauptprozess.
- [ ] Absturz oder Endlosschleife einer Erweiterung lässt das App-Fenster bedienbar; der Host startet einmal neu, danach wird die Erweiterung mit Grund aus geschlossener Menge abgeschaltet und leise gemeldet; ihre Einstellungen bleiben.
- [ ] Abgesicherter Start ohne Nutzer-Erweiterungen über Menü und Kommandozeilen-Schalter.
- [ ] E2E mit einer Probe-Erweiterung, die abstürzt.

## Comments

2026-12-17 (Orchestrator): Clickdummy 06 abgenommen: abgesicherter Start zeigt ein leises Wort „ohne Erweiterungen“ in der Statusleiste; Absturzmeldung ohne Aktionsknopf.

2026-12-17 (Orchestrator): Hinweise aus architecture/114: Der Host ruft `connectFrames(stream, { build })` mit demselben Build wie der Kern, dann `createApi(result.transport)`; bei `{ reason }` (z. B. `build-mismatch`) melden und enden, Neustart ist eine neue Verbindung. Ereignisse haben noch kein `clients`; `broadcaster` geht nur an Fenster. Handler-Fehler einer Nachricht vom Host stehen nur im Protokoll.
