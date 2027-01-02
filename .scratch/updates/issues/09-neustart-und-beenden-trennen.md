# 09: Ein abgelehnter Neustart darf beim Beenden nicht wiederkehren

**What to build:** Beim Zusammentreffen von Neustart und normalem Beenden darf eine Zustimmung nur für die zugehörige Frage gelten. Die Ablehnung hebt die zugehörige Vormerkung auf.

**Type:** bug

## Abnahmekriterien

- [ ] Eine abgelehnte Neustartfrage mit anschließender Zustimmung zum normalen Beenden startet die App nicht neu. Ein bereites Update wird wie beim normalen Beenden still installiert.
- [ ] Auch bei umgekehrter Reihenfolge löst die Antwort auf die erste Frage keinen unbestätigten Neustart aus.

## Nachweis

Am 29.12. auf `6826c0bcd6` mit echtem Update-Dienst und nachgebildetem Installer zunächst rot. Nach Ablehnung des Neustarts und Zustimmung zum Beenden über das Symbol im Infobereich erhielt der Installer `true` statt `false` für den Neustart.
