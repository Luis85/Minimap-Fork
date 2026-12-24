# 96: Dateien ohne Fenster: Dateiliste, Textsuche und Markdown-Index hängen an der Umgebung

**What to build:** Die Dateiliste, die Textsuche und der Markdown-Index hängen an der Umgebung und an einem Abonnenten statt an einem Fenster, damit die Gruppen des Bereichs sie ohne Fenster rufen können.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 97, 126

**Anforderungen:** A2, A4

Bindung laut [Tabelle](../../architecture/research/einordnung/a-dateien.md), Abschnitt „Weitere Punkte“: je eine Dateiliste und eine Textsuche je Fenster, der Markdown-Index je Fenster; den ersten Teil (Ordnerwächter, Vorschau) löst 95. Betroffen sind `src/main/ipc/routes/search.ts` und die Dienste `file-search.ts`, `text-search.ts`, `markdown-index.ts` und `markdown-links.ts` unter `src/main/explorer/`; die Dienste selbst hat die Erhebung nicht gelesen. Dieses Ticket legt keine Operation an.

## Abnahmekriterien

- [ ] Der Markdown-Index gehört zur Umgebung, nicht zum Fenster (`scopeOf(sender)` in `src/main/ipc/routes/search.ts`): Zwei Fenster und ein Aufrufer ohne Fenster lesen denselben Index.
  - Prüfung: standard · Test: zwei Fenster einer Umgebung, der Index wird einmal gebaut · manual
- [ ] Dateiliste (`file-search.ts`) und Textsuche (`text-search.ts`) laufen je Abonnent: Eine neue Suche beendet nur die vorige desselben Abonnenten. Die Routen `search.start` und `search.textStart` halten für das Fenster weiter eine Liste und eine Suche; Vertrag und Oberfläche bleiben unverändert.
  - Prüfung: standard · Unit-Test mit zwei Abonnenten und je einer laufenden Suche; die bestehenden Tests der Route laufen · manual
- [ ] Schließt die Umgebung, enden ihre Suchen und ihr Index; ohne Fenster bleibt nichts davon zurück.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster: Umgebung öffnen, suchen, Umgebung schließen, keine Suche und kein Index bleibt · manual
- [ ] Im Fenster verhalten sich Suche, Linkvorschläge und die Liste der Links eines Dokuments wie vorher.
  - Prüfung: standard · Bestehende Unit-Tests laufen; `node tests/e2e/run.mjs --affected` · manual
- [ ] `search.markdownPaths` ist aus Vertrag und Route entfernt (E126); die Liste steckt in `search.markdownSuggestions`.
  - Prüfung: standard · Textsuche nach `markdownPaths` unter `src` und `tests` ohne Treffer · manual

## Comments
