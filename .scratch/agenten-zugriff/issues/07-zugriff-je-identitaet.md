# 07: Zugriff je Identität: Stufen, Fristen, Widerruf

**What to build:** Ein Register der Zugriffe im Hauptprozess mit Stufen (Aus, Ansicht, Sehen, Steuern), Bindung an MCP-Sitzung oder Session-Token, Frist, Widerruf und geschlossenen Gründen, dazu Rückfrage, Statusleiste und Liste aus dem Clickdummy.

**Type:** task

**Blocked by:** 02, 04

**Status:** needs-triage

## Abnahmekriterien

- [ ] Reine Entscheidung in `src/shared/` (`accessFor`): Stufe, Frist, Umgebung und Werkzeug ergeben erlaubt oder einen Grund aus `no-access`, `access-expired`, `access-revoked`, `outside-scope`, `user-active`.
  - Prüfung: standard · Fälle unter `fixtures/agenten-zugriff/` und Test je Fall · manual
- [ ] Ein Aufruf über der Stufe stellt eine Rückfrage im Fenster (window-question) nach E2; ohne Antwort `no-access`, nie ein stiller Zugriff.
  - Prüfung: review · Komponententest der Rückfrage und Test „Frist abgelaufen ohne Antwort“ · manual
- [ ] Endet die Identität (MCP-Sitzung getrennt oder abgelaufen, Session beendet oder ersetzt), endet der Zugriff sofort.
  - Prüfung: standard · Test mit Fake-Endpunkt und Fake-Session · manual
- [ ] Die Statusleiste nennt als Wort, wer sieht oder steuert; die Liste beendet einzeln; dieselbe Liste steht in der Überwachung der Gruppe „MCP-Server“.
  - Prüfung: standard · E2E-Journey: erteilen, sehen, beenden · manual
- [ ] Während „Steuern“ unterbricht eine Eingabe des Nutzers den Zugriff für eine kurze Zeit (`user-active`).
  - Prüfung: standard · Live-Prüfung: Tippen während einer Aktion · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/de/` und `en/`.
  - Prüfung: standard · Lint ohne Befund · manual

## Comments
