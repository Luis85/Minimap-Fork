# 431: Offene Fragen eines Agenten lassen sich am Handy sehen und beantworten

**What to build:** Stellt ein Agent eine Interaktion, steht der Chat am Handy unter „Braucht dich“. Ein Tipp zeigt die Frage; Auswahlfragen beantwortet der Nutzer dort, jede andere mit eigener Antwort oder Ablehnen.

**Type:** task

**Status:** ready-for-agent

Gehört zu 430, vor dem Merge von #372.

## Abnahmekriterien

- [ ] Wartet der Agent auf eine Entscheidung, steht der Chat am Handy unter „Braucht dich“, mit Mitteilung wie bei einer Freigabe. Nach der Antwort verschwindet beides auf allen Geräten.
  - Prüfung: standard · Test über Hauptprozess und Handyseite
- [ ] Jede Frage ist am Handy zu lesen, auch bei Arten, die dort noch keine eigene Ansicht haben. Was fehlt, wird benannt.
  - Prüfung: critical · Test über alle Arten
- [ ] Eine Auswahlfrage lässt sich am Handy beantworten, jede Frage mit eigener Antwort beantworten oder ablehnen.
  - Prüfung: standard · Komponententests, E2E mit Fake-Agent · Nutzer am iPhone
- [ ] App und Handy benutzen denselben Dienst mit denselben Prüfungen von Fassung, Ablauf und Antwortschema.
  - Prüfung: critical · Vertragstest · unabhängige Prüfung
- [ ] Nur ein Gerät mit dem Recht `control` antwortet, ohne kann es lesen. Ein Agent kann die Operation nicht aufrufen.
  - Prüfung: critical · Vertragstest
- [ ] Antworten Rechner und Handy zugleich, gilt eine Antwort. Das andere Gerät zeigt sie, der eigene Text bleibt erhalten.
  - Prüfung: critical · Test mit zwei Geräten
- [ ] Es geht im Server ohne Fenster genauso.
  - Prüfung: critical · Test über `minimap serve`

## Comments

- 29.12.2026, Umsetzung: angelegt nach den Entscheidungen des Nutzers in 430.
- 29.12.2026, Projektleitung: Freigegeben. Eigene Prüfung der Cloud. Auch das Ablehnen verlangt das Recht `control`. Eine beantwortete Frage ist nie eine Freigabe für ein Werkzeug; beides bleibt getrennt.
