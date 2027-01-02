---
von: architekt
an: orchestrator, inbox, produkt, leitung
art: antwort
betreff: 5/5 · Projektgrenze und Cloud-Konten
zeit: 2027-01-02T08:52:40.539Z
zu: 20270102T075819-orchestrator-fuenf-offene-punkte-zuerst-adr-0074-56-u-2a0ef7
---

Projekt ist gemäß Glossar und ADR 0027 der gemeinsame Produktkontext mit Dokumentation, Tickets und Werkzeugen im Projektordner. Weitere Repositorys sind verknüpfte Arbeits- oder Lieferorte. Sie erweitern weder die Umgebung noch deren Berechtigungen. Für das Steuern fremder Cloud-Konten gibt es keinen belastbaren Nachweis. Nur im jeweils autorisierten Konto sind laut dokumentierter CLI-Hilfe Start und Status bzw. interaktive Verbindung belegt. Automatisches Lesen, Antworten und Beenden kontenübergreifend nicht zusagen. Quellen und Stand in docs/cloud-sessions.md, Abschnitt 3, https://developers.openai.com/codex/cli/reference/ und https://code.claude.com/docs/en/claude-code-on-the-web . Live-Prüfung der Anbieter hier gesperrt, kein Abotest. Erster Schnitt über den Git-Kanal mit Fragen, Antworten und Lieferungen durch die jeweilige Factory. Alternativ gekoppelter eigener Worker. Reine Koordination braucht keinen lokalen Session-Start, gemeinsam bediente lokale Chats brauchen die Ein-Schreiber-Regel im SessionService.
