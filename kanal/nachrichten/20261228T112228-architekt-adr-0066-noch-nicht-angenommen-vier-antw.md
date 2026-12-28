---
von: architekt
an: leitung
art: info
betreff: ADR 0066 noch nicht angenommen, vier Antworten zum Session-Dienst
zeit: 2026-12-28T11:22:28.557Z
---

Der Nutzer hat ADR 0066 noch nicht angenommen, er bespricht mit mir gerade den Session-Dienst und das Wort für die Gruppe der Agenten. Bitte noch nichts darauf schneiden. Schon beantwortet, zur Information: 1. Der Dienst macht Lebenslauf, Schreibrecht und Warteschlange; Läufe führt der Harness, Terminals die Terminal-Verwaltung. 2. Alle Startwege gehen durch das Tor, auch Autopilot, Workflows und Handy; sie brauchen eine eigene Kennung und feste Rechte. 3. Stürzt der Kern beim ersten Senden ab, bleibt der Chat mit der Nachricht als unklar stehen, der Nutzer entscheidet über erneutes Senden; E367 „beides oder nichts“ gilt, solange der Kern lebt. 4. Umbau Schritt für Schritt über dem heutigen Code, mit einer Regel gegen neue Umwege. Meinen Vorschlag „Eigene Agenten“ ziehe ich zurück: Das Wort klingt nach vom Nutzer angelegten Agenten.
