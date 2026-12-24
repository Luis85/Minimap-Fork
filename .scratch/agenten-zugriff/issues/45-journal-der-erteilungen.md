# 45: Journal der Erteilungen

**What to build:** Der Kern schreibt jede Erteilung, jede Hebung und jedes Ende einer Stufe und jedes Anlegen und Widerrufen eines Tokens in ein Journal im Profil; das Fenster zeigt es.

**Type:** task

**Blocked by:** 43

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 84

**Anforderungen:** A11, A23, A28

Das Journal macht eine erschlichene Stufe sichtbar; es verhindert sie nicht (E84).

## Abnahmekriterien

- [ ] Jeder Weg schreibt einen Eintrag mit Zeit, Halter, Ordner, Stufe und Weg: die Karte im Fenster, die Einstellungen (`agentApiAccess`), `minimap token create --level see` und die Rückfrage am Terminal.
  - Prüfung: critical · Test je Weg · manual
- [ ] Beim Start gleicht der Kern `agentApiAccess` mit dem Journal ab: Eine Erteilung in der Datei ohne Zeile im Journal wird als „außerhalb von Minimap geändert“ eingetragen und im Fenster als Wort gezeigt.
  - Prüfung: review · Test mit einer von Hand geänderten Datei · manual
- [ ] Das Journal wird nur angehängt, hat eine Grenze für seine Größe und wandert nur vorwärts (A28).
  - Prüfung: standard · Test: Drehen der Datei bei der Grenze, alte Datei bleibt · manual
- [ ] Das Lesen des Journals ist eine Operation mit dem Merkmal „nur der Mensch“.
  - Prüfung: standard · Test zusammen mit 44 · manual

## Comments
