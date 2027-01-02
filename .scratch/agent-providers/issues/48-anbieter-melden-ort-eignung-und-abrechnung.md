# 48: Anbieter melden Ort, Eignung und Abrechnung

**What to build:** Jeder Anbieter sagt je Modell, ob es lokal oder in der Cloud läuft, wofür es sich eignet und ob es über ein Abo oder je Aufruf abgerechnet wird.

**Type:** task

**Blocked by:** 47

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen E405, E406, E411 · [ADR 0069](../../../docs/adr/0069-model-router-im-kern.md)

**Anforderungen:** A29

Die Angaben stehen in der einen Tabelle der Anbieter (ADR 0045). Die Aufgabentypen kommen aus 47. Ohne diese Angaben kann der Router die Datenschutzgrenze nicht prüfen.

## Abnahmekriterien

- [ ] Jeder heutige Anbieter liefert Ort, Eignung je Aufgabentyp und Abrechnungsart.
  - Prüfung: standard · Vertragstest je Anbieter
- [ ] Ist der Ort unbekannt, gilt das Modell als Cloud. Das gilt auch für Cloud-Modelle, die ein lokales Programm wie Ollama vermittelt, und für einstellbare Adressen.
  - Prüfung: critical · Unit-Test
- [ ] Ein neuer Anbieter braucht dafür keine Änderung am Router.
  - Prüfung: review · Diff

## Comments
