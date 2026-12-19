# 04: Fundament: Anbieter-ID, Verfügbarkeit, Modelle und Fähigkeiten

**What to build:** Den Anbieter `ollama` in Register, Vertrag und Katalog aufnehmen und im Adapter Verfügbarkeit, Version, Modelle und ihre Fähigkeiten ohne Modellanfrage lesen.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

[Spec](../spec.md) · [ADR 0029](../../../docs/adr/0029-ollama-als-eigener-anbieter.md)

## Abnahmekriterien

- [ ] `ollama` steht in `AGENT_PROVIDER_IDS`, mit deutschen und englischen Katalogeinträgen, barrierefreiem Namen und neutralem Symbol (G9).
- [ ] Der Adapter unterscheidet „nicht installiert“, „läuft nicht“ und „bereit“ auf macOS, Windows und Linux nach den Befunden aus 01; die Probe lädt kein Modell.
- [ ] Modelle mit `tools`, `thinking` und Kontextlänge kommen aus `/api/tags` und `/api/show`, mit Valibot geprüft; unbekannte Werte bleiben gesperrt.
- [ ] Konto fest „local“, `unavailable` mit Grund bei unerreichbarem Server; Anmelden und Abmelden liefern nur den Zustand (G11).
- [ ] Ollama-Fake unter `tests/fakes/` mit bereinigten Aufzeichnungen unter `fixtures/ollama/` (G24); die Konformitätsprüfung läuft gegen Fake und Adapter.

## Comments
