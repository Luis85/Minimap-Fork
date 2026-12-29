# 04: Doku am Release-Stand

**What to build:** README, `PRODUCT.md` und `docs/user-flows.md` beschreiben, was das Release wirklich ausliefert und wo seine Grenzen sind; Geplantes steht getrennt davon.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die README sagt nicht mehr, das Backlog sei nur geplant und die CI nicht bestätigt (heute Z. 13, 21 und 66 von `README.md`); `README.de.md` ebenso.
- [ ] Die README hat einen Quickstart, die Supportmatrix, die bekannten Einschränkungen und einen Hinweis, welche Daten lokal bleiben und was Claude Code an den Anbieter sendet.
- [ ] Die Bilder in `docs/screenshots/` zeigen den Release-Stand.
- [ ] Geplante Bereiche sind als geplant gekennzeichnet und nicht als Funktion beschrieben.

## Comments

- 2026-12-10, angelegt aus der Produktrecherche vom 2026-12-10, Research-ID R07. Die Recherche fand die veralteten Aussagen am Head von PR #20; am Stand `19cb6f65` stehen sie noch so in `README.md`.

- 29.12.2026 · Nach #372 prüfen: Chats je Datei und Fragen am Handy. Beide bleiben bis dahin aus der Release-Anleitung heraus. Die Bilder in `docs/screenshots/` aktualisiert die Leitung.
- Quellen für beide Sprachfassungen am Stand `a68c3067a3`:
  - Pakete, Herkunft und Prüfsummen in `scripts/lib/release-candidate.mjs`, `electron-builder.yml` und `.github/workflows/pakete.yml`. Entwicklungsstand und Lizenz in `package.json`, `LICENSE` und `src/main/adapters/claude-data/session-store.ts`.
  - Git und Startfreigabe in `src/shared/git/git-version.ts` und `src/main/providers/policy.ts`. Die Menüs und Kürzel stehen in `src/shared/app-menu-commands.ts`, die Anmeldung und Auswahl in `src/renderer/src/components/dialogs/AccountSignIn.vue` und `SessionTargetChoice.vue`. Übergabe des Kontexts in `src/shared/prompts/encode/claude.ts`.
  - Board in `docs/agents/issue-tracker.md`. Wortlaut und Grenzen in `src/shared/i18n/{de,en}/` (u. a. `remote.ts`, `costs.ts`, `git-discard.ts`, `feedback.ts`), Ziel in `src/shared/feedback.ts`, Kopplung in `src/renderer/src/components/sessions/RemotePanel.vue`.
  - Updates in `src/shared/settings.ts`, `src/main/updates/index.ts`, `src/main/adapters/electron-updater/index.ts` und `docs/howto/update-recovery.md`.
- Gegenprüfung unter Linux anhand der Quellen und der lokalen Linkziele. 204 gezielte Tests zu Pakettext, Menü, Anbieterwahl, Updates, Feedback und Auswahl der Dokumentationstests bestanden. Der Weg vom Download bis zur ersten Session wurde nicht mit einem veröffentlichten Paket durchgespielt. Bildabgleich und Prüfung nach #372 stehen noch aus.
- Der erste Lauf von `check:fast` brach beim Laden der Vitest-Konfiguration vor den Dokumentationstests mit `ENOSPC` ab. Alte Vitest-Cachedateien entfernt, erneuter Lauf auf demselben Dokumentationsstand.
- Zweiter Lauf von `check:fast` unter Linux: `tsgolint` mit SIGKILL beendet, Vue meldete beim Laden von `reorder.css` einen Fehler beim Lesen von `scoped`. Drei Fälle in `typecheck-vue.test.ts` und einer in `board-operations.test.ts` überschritten ihre Frist. Mit frischem Vitest-Cache und längerer Frist im Einzellauf 322 Tests bestanden. Keine Projektfristen geändert.
