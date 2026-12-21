# 24: Clickdummy: Prompttexte bearbeiten und zurücksetzen

**What to build:** Ein Clickdummy unter `prototype/prompttexte/` aus den echten Komponenten, im Reiter „Prompt-Texte“ von Einstellungen › Workflow › Vorlagen (Q13): Liste der Prompttexte, Bearbeiten je Sprache, gesperrte Platzhalter und Teile, Zustand als Wort, Zurücksetzen.

**Type:** prototype

**Blocked by:** 01

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Clickdummy mit `npm run clickdummy -- cli-aufrufe/prompttexte`; Einstellungen › Workflow › Vorlagen mit den Reitern „Vorlagen“, „Prompt-Texte“, „Variablen“, der Reiter „Prompt-Texte“ ausgebaut.
  - Prüfung: standard · Reiter erreichbar und wechselbar · studio
- [ ] Zustände: Vorgabe, geändert, „Vorgabe geändert“, `placeholder-missing`, `placeholder-unknown`, `locked-part`, `too-large`; gesperrte Teile sichtbar, aber nicht bearbeitbar.
  - Prüfung: standard · alle Zustände erreichbar · studio
- [ ] Kein erklärender Hinweistext; Status immer als Wort.
  - Prüfung: review · Impeccable-Kritik ohne Befund dazu · studio
- [ ] Der Nutzer hat den Clickdummy abgenommen; Abweichungen stehen in der Spec.
  - Prüfung: critical · Abnahme des Nutzers im Ticket vermerkt · manual

## Comments
