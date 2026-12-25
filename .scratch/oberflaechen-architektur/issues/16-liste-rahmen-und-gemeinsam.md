# 16: Die Liste für Rahmen und gemeinsam

**What to build:** Eine gepflegte Liste ordnet Stores, Composables und die Dateien in `components/dialogs/` den Klassen Rahmen und gemeinsam zu; was nicht gelistet ist, gilt als Bereich.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 0 · Entscheidungen 6, 9, 20, 27, 39, 57

**Anforderungen:** A13

Grundlage: [Zuordnung](../research/zuordnung-stores-composables.md) mit Nachtrag zu Entscheidung 57; die Nachzählung nennt 7 Stores und 13 Composables, die dort noch fehlen.

## Abnahmekriterien

- [ ] Eine Datei im Repo (Ort nach `docs/architecture.md`, „welches Werkzeug prüft welche Regel“) listet jede Datei aus `stores/`, `composables/` und `components/dialogs/`, die Rahmen oder gemeinsam ist, mit ihrer Klasse; die zwölf Fälle aus Entscheidung 57 und die 10 app-weiten Dialoge stehen darin wie entschieden.
  - Prüfung: standard · Liste gegen Entscheidungen 27 und 57 abgeglichen · manual
- [ ] Ein Test scheitert, wenn eine gelistete Datei fehlt, wenn eine als „gemeinsam“ gelistete Datei einen Bereich importiert, oder wenn der Rahmen einen Store oder ein Composable importiert, das weder gelistet noch auf der Erlaubnisliste steht.
  - Prüfung: standard · Unit-Test unter `tests/lint/` oder `tests/unit/scripts/`, rot bei jedem der drei Fälle · test
- [ ] Die 7 Stores und 13 Composables ohne Klasse aus der Nachzählung haben eine; wo das Kriterium aus Entscheidung 39 nicht entscheidet, steht der Fall als Frage im Kommentar und nicht geraten in der Liste.
  - Prüfung: review · Kommentar nennt jede der 20 Dateien mit Klasse oder Frage · manual
- [ ] `docs/architecture.md` nennt die Liste, ihr Kriterium und das Werkzeug, das sie prüft.
  - Prüfung: standard · Abschnitt gegen A13 abgeglichen · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, gebaut und neu gezählt auf dem Stand mit `main` (`9b82e546e`).
  - **Ort:** Liste `scripts/quality/app-frame/classes.json` (`frame`: 27 Stores, 50 Composables, 10 Dialoge; `common`: 1 Store, 11 Composables). Ausgangslisten je Zielbereich `scripts/quality/app-frame/imports/<bereich>.txt`, Zeile `<von> → <nach>`. Leser und Rechnung `tests/lint/rahmen-liste.ts`, Test `tests/lint/rahmen-liste.test.ts`.
  - **Ausgangswert:** 73 Importe in 39 Dateien des Rahmens in Stores und Composables ohne Eintrag, davon 18 in `ohne-bereich.txt`. Zum Rahmen zählen hier die Dateien der „Einteilung“, nicht die Stores und Composables der Klasse Rahmen; deren eigene Importe in Bereiche (etwa `right-sidebar`, `use-environment-followers`) stehen auf keiner Liste.
  - **Die 7 Stores der Nachzählung:** `editing` Bereich (Vorschau), `extension-development` Bereich (die Kern-Erweiterung), `workflow-board` Bereich (Board). `git-branch` Frage 3, `sandbox` und `setup` Frage 1, `extension-trust` Frage 2.
  - **Die 13 Composables der Nachzählung:** `use-popup-menu` gemeinsam (vier Bereiche, importiert keinen). `use-start-actions`, `use-start-cards`, `use-start-environments`, `use-start-focus`, `use-start-overviews`, `use-folder-actions`, `use-setup-plan`, `use-setup-run`, `use-app-search`, `use-file-feed` Frage 1. `use-combobox` und `use-investigation` Frage 4.
  - **Neu seit der Erhebung, vom Rahmen importiert:** `view-tabs` und `view-panes` Rahmen (Teile von `view`), `use-start-i18n` gemeinsam (`use-i18n` baut darauf auf, beide sind die Sprache).
  - **Vom Rahmen nicht importiert, aber nach dem Wortlaut des Kriteriums gelistet:** Rahmen: `layout-memory`, `leave-guards`, `page-filters`, `view-frame`, `view-open`, `use-closing-pane-kinds`, `use-environment-scope`, `use-file-jumps`, `use-new-terminal-key`, `use-overlay-escape`, `use-overlay-pane`, `use-page-filter`, `use-project-start`, `use-session-search-key`, `use-sidebar-drag-source`, `use-slot-drag`, `use-tab-keys`, `use-view-history`, `use-workspace-restore`, `use-workspace-switcher`. Gemeinsam: `capabilities`, `use-busy`, `use-full-confirmation`, `use-menu-focus`, `use-now`, `use-save-soon`.
  - **Frage 1:** Welche Klasse hat, was nur Startseite, Einrichtung und Suche nutzen (die Ordner sind Rahmen, Entscheidung 9), aber keinen Zustand der Hülle hält? Betroffen sind die 12 oben, dazu ohne Import aus dem Rahmen `recent-items`, `app-commands`, `use-orphans`, `use-sandbox-changes`, `use-sandbox-removal`, `use-search-sources`, `use-environment-search-sources`, `use-file-source`, `use-recent-search`, `use-recent-opens`, `use-text-search`, `use-text-links`. Vorschlag: Rahmen, wie ihr Ordner und wie `use-sandbox-moving` (Entscheidung 57).
  - **Frage 2:** Gehört die Verwaltung der Erweiterungen im Fenster zum Rahmen wie `plugin-register` und `user-extensions` (Entscheidung 57)? `extension-trust`, dazu `plugin-failures`, `user-extension-parts`, `user-extension-status`, `use-plugin-states`, `use-plugin-scopes`, `use-pane-kind-view`, `use-extension-list`. Vorschlag: Rahmen.
  - **Frage 3:** `git-branch` ist nach dem Wortlaut gemeinsam (Git-Leiste und Sessions nutzen es, es importiert keinen Bereich), dem Inhalt nach Git; bei `git-bar` entschied 57 nach dem Inhalt. Was gilt? Ebenso `prompt-texts`, `use-pr-messages`, `use-cli-call-messages`, `use-agent-defaults`, `use-offered-models`, `use-row-centers`. Vorschlag: der Inhalt, also Bereich.
  - **Frage 4:** `use-combobox` nutzen nur die Ordnersuche und ein Bereich (Sessions): gemeinsam wie `use-row-menu`? `use-investigation` hält einen Sprung auf eine Seite (Navigation), importiert aber Arbeitsstände und Pull Requests: Rahmen oder Bereich? Vorschlag: gemeinsam; Bereich (Arbeitsstände).
  - Weiter ungelistet und damit Bereich, obwohl der Name an den Rahmen denken lässt: `reading-positions`, `session-window-focus`, `page-context`, `use-page-exists`, `use-page-key`, `use-quick-start-here`, `use-follow-language`.
- 2026-12-25, die vier Fragen entschieden (Entscheidung 78 im Plan): Luis hat geantwortet „ja, übernimm die vier Vorschläge so“.
  - **Frage 1, Rahmen:** 1 Store (`setup`) und 19 Composables eingetragen; ihre Importeure sind nur `components/start`, `components/setup`, `components/search` und einander.
  - **Nicht eingetragen, weil der Code dem Satz „nutzen nur Startseite, Einrichtung und Suche“ widerspricht** (Importeure außerhalb davon): `sandbox` (`SandboxMovingDialog.vue`), `recent-items` (`use-inbox-frame`, `use-open-file`, `use-recent-opens`, `use-show-alone`, `use-sidebar-actions`), `app-commands` (`use-go-commands`), `use-recent-opens` (nur `use-environment-followers`). **Vorschlag:** `sandbox` und `app-commands` Rahmen, denn jeder Importeur ist Rahmen; `recent-items` und `use-recent-opens` Rahmen, denn sie halten den Verlauf der geöffneten Dinge, auch wenn zwei Composables eines Bereichs hineinschreiben. Bis dahin gelten sie als Bereich und stehen in `ohne-bereich.txt`.
  - **Frage 2, Rahmen:** 3 weitere Stores neben `extension-trust` und 4 Composables eingetragen, zusammen 8.
  - **Frage 3, Bereich:** die sieben Dateien bleiben ungelistet. `FolderSwitcher.vue` → `git-branch` steht jetzt in `git-bar.txt`.
  - **Frage 4:** `use-combobox` gemeinsam. `use-investigation` Bereich; `AppSearch.vue` → `use-investigation` steht in `work-contexts.txt`.
