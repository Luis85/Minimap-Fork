# 123: Schlüsselbund-Port und die Art `secret`

**What to build:** Ein Port für den Schlüsselbund des Systems hält die Werte der Art `secret`; die Datei hält nur einen Verweis.

**Type:** task

**Blocked by:** 118

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 4, 82

**Anforderungen:** A14, A28

## Abnahmekriterien

- [ ] Schreiben legt den Wert im Schlüsselbund ab (Windows, macOS, Linux mit Anzeige); Lesen über jede Tür antwortet mit „gesetzt“ oder „nicht gesetzt“, nie mit dem Wert.
  - Prüfung: critical · Konformitätstest des Ports je System; Test der Operationen · manual
- [ ] Ohne Schlüsselbund (etwa Linux ohne Anzeige) antwortet Schreiben mit einem geschlossenen Grund; ein Klartext in einer Datei entsteht nie.
  - Prüfung: critical · Test mit einem Port, der „nicht verfügbar“ meldet · manual
- [ ] `ollamaMcpServers[].env` wandert einmal in den Schlüsselbund, mit Sicherung; scheitert das, bleibt der alte Wert unverändert liegen und das Fenster zeigt es als Wort.
  - Prüfung: critical · Test mit einem Profil alter Form · manual
- [ ] Ein Geheimnis erscheint in keinem Log, Journal oder Ereignis.
  - Prüfung: critical · Test sucht den Wert in allen drei · manual

## Comments
