# 24: Clickdummy: Prompttexte bearbeiten und zurücksetzen

**What to build:** Ein Clickdummy unter `prototype/prompttexte/` aus den echten Komponenten: Liste der Prompttexte, Bearbeiten je Sprache, gesperrte Platzhalter und Teile, Zustand als Wort, Zurücksetzen.

**Type:** prototype

**Blocked by:** 01

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Clickdummy mit `npm run clickdummy -- cli-aufrufe/prompttexte`; Ort nach Vorschlag der Spec in Einstellungen › Workflow › Vorlagen (Teil „Prompttexte“), mit einer Variante neben „Aufruf“ in Einstellungen › Anbieter zum Vergleich.
  - Prüfung: standard · beide Varianten erreichbar · studio
- [ ] Zustände: Vorgabe, geändert, „Vorgabe geändert“, `placeholder-missing`, `placeholder-unknown`, `locked-part`, `too-large`; gesperrte Teile sichtbar, aber nicht bearbeitbar.
  - Prüfung: standard · alle Zustände erreichbar · studio
- [ ] Kein erklärender Hinweistext; Status immer als Wort.
  - Prüfung: review · Impeccable-Kritik ohne Befund dazu · studio
- [ ] Der Nutzer hat den Clickdummy und den Ort abgenommen; die offene Frage zum Ort ist in der Spec beantwortet.
  - Prüfung: critical · Abnahme des Nutzers im Ticket vermerkt · manual

## Comments
