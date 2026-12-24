# 05: Schnittstelle und ADR für Werkzeuge mit Code

**What to build:** Ein Entwurf legt fest, welche Schnittstelle ein Werkzeug mit Code von Minimap bekommt (Einstieg, Schema, Weg zum Tor), und ein ADR hält die Abweichung von H3 fest.

**Type:** research

**Status:** ready-for-human

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 8 · Entscheidungen 52, 56, 57, 58, 93, 103

**Anforderungen:** A21, A27

Vorarbeit: agentenwerkzeuge/01 (Spike deklaratives Werkzeug) und 02 (Rechte eines Werkzeugs).

## Abnahmekriterien

- [ ] Der Plan beschreibt den Einstieg eines Werkzeugs (Name, Schema, Funktion), die Form des Ordners und den einen Weg zu Minimap durch das Tor.
  - Prüfung: review · Abschnitt „Werkzeuge mit Code“ im Plan · manual
- [ ] Ein ADR unter `docs/adr/` nennt die Abweichung von H3 („aus Projektdateien wird kein Code ausgeführt“), ihren Grund und ihre Grenzen: Der eigene Prozess schützt vor Abstürzen, nicht vor böswilligem Code.
  - Prüfung: review · ADR mit Status „vorgeschlagen“; Regeltest der ADR-Nummern · manual
- [ ] Der Nutzer hat den ADR angenommen.
  - Prüfung: review · Status im ADR · manual

## Comments
