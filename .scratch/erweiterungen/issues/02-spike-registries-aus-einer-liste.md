# 02: Spike: Registries aus einer Liste von Kern-Erweiterungen, mit der Inbox

**What to build:** Prüft auf einem Branch, ob Vertrag, Routen, Seiten, Befehle, Einstellungen und Texte aus einer statischen Liste von Kern-Erweiterungen abgeleitet werden können, ohne eine Prüfung zu verlieren (Research EXP-04, EXP-03).

**Type:** research

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Die Inbox ist über `definePlugin`, `defineMainPlugin` und `defineRendererPlugin` registriert ([Architektur](../specs/architektur.md) §2); `npm run check` läuft grün, ohne dass ein Test oder eine Lint-Regel geändert wurde (Vollständigkeit von `router.area`, `ContractApi`, `checkOutgoing`, Komponenten-Lint, Fake-API).
- [ ] Entfernen des Inbox-Eintrags aus der Liste entfernt Bereich, Routen, Seite, Befehle, Einstellungen und Texte, ohne eine andere gemeinsame Datei zu ändern.
- [ ] Ein zweiter kleiner Bereich ist zur Probe registriert; gezählt ist, wie viele gemeinsame Dateien sich dafür ändern (Ziel: höchstens eine, die Liste).
- [ ] Dauer der TypeScript-Prüfung vorher und nachher gemessen und notiert.
- [ ] Ergebnis unter `research/spike-02.md` mit Entscheidung: Plan aus der Architektur hält, oder was sich ändert. Der Spike-Branch wird nicht gemergt.

## Comments

Zeitrahmen ein bis anderthalb Tage. Scheitert eine Prüfung, gilt der Rückfall der Research: Registries je Rezept, Gerüst-Skill statt Host.
