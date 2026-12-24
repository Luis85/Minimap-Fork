# 72: Board und Workflows schreibend im Katalog

**What to build:** Jede Fähigkeit des Bereichs Board und Workflows, die die Einordnung als schreibend führt, ist eine Operation des Katalogs mit der Wirkung `write`.

**Type:** task

**Blocked by:** 71, agenten-zugriff/44

**Status:** needs-info — wartet auf die Einordnung (70)

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76

**Anforderungen:** A2, A4, A11, A23

## Abnahmekriterien

- [ ] Jede als schreibend eingeordnete Fähigkeit ist eine Operation mit Stufe `control` im Ordner der Wirkung; das Fenster ruft denselben Handler.
  - Prüfung: standard · Test je Operation über Fenster und CLI · manual
- [ ] Was nur der Mensch auslöst, trägt das Merkmal und wird für jeden anderen Aufrufer abgewiesen.
  - Prüfung: critical · Test je Operation mit Merkmal und je Art von Aufrufer · manual
- [ ] Ein Fehler antwortet mit einem geschlossenen Grund; nichts bleibt halb geschrieben.
  - Prüfung: critical · Test mit einem Abbruch mitten im Schreiben · manual
- [ ] Kriterien abhaken, Ticket bearbeiten, Feature anlegen und archivieren schreiben über denselben Weg wie das Fenster; zwei gleichzeitige Schreiber verlieren keine Änderung.
  - Prüfung: critical · Test mit zwei gleichzeitigen Schreibvorgängen · manual
- [ ] Eine Operation, die als Nebenwirkung eine Session startet (`ticketSession`, `workflow.create-feature` mit `startSession`), ruft dafür `sessions.start`.
  - Prüfung: standard · Test: Eintrag im Register · manual
- [ ] Der Abschnitt „Ziel“ des Plans führt den Bereich danach als „im Katalog“.
  - Prüfung: review · Zeile im Plan · manual

## Comments
