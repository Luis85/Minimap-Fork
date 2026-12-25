# 08: Whiteboards lesen: Liste und Zeichnung

**What to build:** Die gespeicherten Whiteboards einer Umgebung, am Speicherort und im ganzen Projekt, und die Zeichnung eines Whiteboards sind über Fenster, CLI und MCP lesbar.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 97, 107, 267

**Anforderungen:** A2, A4, A5

Einträge (3): `whiteboards.list`, `whiteboards.listProject` (seit Pull Request #79), `whiteboards.open`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/c-whiteboards.md), Gruppe WH-1.

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
- [ ] `whiteboards.open` erreicht nur eine `.canvas` innerhalb der Umgebung des Aufrufers; ein Pfad nach außen oder ohne die Endung `.canvas` antwortet mit `outside`.
  - Prüfung: critical · Test mit Pfaden nach außen und einer Datei anderer Endung · manual
- [ ] `whiteboards.list` nennt eine `.canvas`, die sich nicht als Whiteboard lesen lässt, mit ihrem Grund daneben, statt die Liste scheitern zu lassen.
  - Prüfung: standard · Test gegen einen Ordner unter `fixtures/` mit einer unlesbaren Datei · manual
- [ ] `whiteboards.listProject` nennt die Whiteboards des ganzen Projekts ohne Vorlagen, mit `folder` nur für eine Datei außerhalb des Speicherorts, und meldet mit `truncated`, wenn die Suche an ihre Grenze stieß. Was sich nicht lesen lässt, steht mit seinem Grund daneben.
  - Prüfung: standard · Test mit Dateien am Speicherort, in einem anderen Ordner und im Ordner der Vorlagen und mit einer unlesbaren Datei; Test an der Grenze der Suche · manual
- [ ] Enthält die Umgebung das Profil von Minimap, nennen `whiteboards.list` und `whiteboards.listProject` keine Datei aus dem Profil, und `whiteboards.open` antwortet darauf mit `outside`, auch hinter einem Verweis: Persönliche Whiteboards liest nur der Besitzer über die Bibliothek (E267, whiteboards/12).
  - Prüfung: critical · Test mit einer Umgebung, die das Profil enthält, und mit einem Verweis ins Profil · manual
- [ ] Liegt die Umgebung selbst im Profil von Minimap, gilt derselbe Schutz: `whiteboards.list` und `whiteboards.listProject` nennen kein persönliches Whiteboard, und `whiteboards.open` antwortet darauf mit `outside`, auch hinter einem Verweis (E267). Die eigenen Whiteboards einer Sandbox, deren Ordner im Profil liegt, bleiben lesbar.
  - Prüfung: critical · Test mit dem Ordner `whiteboards/` des Profils und einem Ordner darunter als Umgebung: Listen leer, `open` antwortet `outside`; Test mit einer Sandbox im Profil: ihre Whiteboards stehen in der Liste, ein Verweis zu einem persönlichen nicht · manual

## Comments

- 2026-12-25 (Prüfung der Einordnung, PLAN79-3): Der Fall „die Umgebung liegt selbst im Profil“ kam als letztes Kriterium dazu. Die Sandbox ist genannt, weil ihr Ordner unter macOS und mit eigenem `--user-data-dir` im Profil liegt (`src/main/sandbox/place.ts`).
- 2026-12-25 (zweite Prüfung der Einordnung von #79): Ob ein Ziel zu den persönlichen Whiteboards gehört, beantwortet dieselbe Funktion wie in dateien/96 (letztes Kriterium dort). Wer zuerst drankommt, baut sie; 09 ruft sie.
