# 16: MCP und Agenten-API schreibend im Katalog

**What to build:** Jede Fähigkeit des Bereichs MCP und Agenten-API, die die Einordnung als schreibend führt, ist eine Operation des Katalogs mit der Wirkung `write`.

**Type:** task

**Blocked by:** 15, agenten-zugriff/44

**Status:** needs-info — wartet auf die Einordnung (14)

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 107

**Anforderungen:** A2, A4, A11, A23

## Abnahmekriterien

- [ ] Jede als schreibend eingeordnete Fähigkeit ist eine Operation mit Stufe `control` im Ordner der Wirkung; das Fenster ruft denselben Handler.
  - Prüfung: standard · Test je Operation über Fenster und CLI · manual
- [ ] Was nur der Mensch auslöst, trägt das Merkmal und wird für jeden anderen Aufrufer abgewiesen.
  - Prüfung: critical · Test je Operation mit Merkmal und je Art von Aufrufer · manual
- [ ] Ein Fehler antwortet mit einem geschlossenen Grund; nichts bleibt halb geschrieben.
  - Prüfung: critical · Test mit einem Abbruch mitten im Schreiben · manual
- [ ] Einen MCP-Eintrag in eine Projektdatei schreiben bleibt eine Handlung auf Klick im Fenster (ADR `0028-eigene-eintraege-in-projektdateien-von-agenten`) und trägt das Merkmal „nur der Mensch“.
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Der Abschnitt „Ziel“ des Plans führt den Bereich danach als „im Katalog“.
  - Prüfung: review · Zeile im Plan · manual

## Comments
