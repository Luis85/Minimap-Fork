# 66: Importe des Rahmens ohne passende Art von Beitrag

**What to build:** Einige Importe des Rahmens in Bereiche haben keine Art von Beitrag, die sie ersetzen könnte; für jeden steht danach der Weg fest und ist gebaut.

**Type:** task

**Blocked by:** 13, 39

**Status:** needs-info

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · ohne Stufe · Entscheidungen 36, 60

**Anforderungen:** A1, A2, A21

**Offen:** Die Art des Beitrags je Import nennt der Entwurf aus Ticket 13.

Nach der Nachzählung: `OperationStack.vue` → `sessions/status` (die Freigabe-Anfragen löst Ticket 72); `App.vue` → `WhiteboardHost`; `EnvironmentRightSidebar.vue` → `workflow/ReviewChat.vue`; `frame/view-transitions.ts` → `explorer/edit-guard`; `frame/workspace-view.ts` → `sessions/start-steps`; `stores/view.ts` → `frame/worktree-here.ts` (Worktrees); `frame/plugin-slots.ts` → `frame/studio-sidebar-follow.ts` (Design-Studio); `stores/sidebar.ts` → `frame/studio-layout.ts` (Design-Studio, nachgetragen aus Ticket 20).

## Abnahmekriterien

- [ ] Je Import steht die Art des Beitrags oder der Umzug fest, nummeriert im Plan.
  - Prüfung: review · Verweis auf Ticket 13 · manual
- [ ] Keiner der genannten Importe steht mehr auf der Erlaubnisliste.
  - Prüfung: standard · Erlaubnisliste ohne diese Zeilen · test
- [ ] Whiteboard, Prüf-Chat und die Rückfrage beim Wechsel verhalten sich wie vorher.
  - Prüfung: standard · Bestehende Tests grün; E2E `--affected` · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, nachgetragen: `stores/sidebar.ts` → `frame/studio-layout.ts` hatte kein Ticket, Ticket 63 verlangt aber eine leere Liste. Mit dem Import zieht auch die Fachdatei `studio-layout.ts` zum Design-Studio.
