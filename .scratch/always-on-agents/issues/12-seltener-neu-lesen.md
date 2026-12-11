# 12: Seltener neu lesen

**What to build:** Der Wächter liest nur, wenn er an ist oder ein Dialog offen ist, und nur bei echter Änderung von Liste, Status oder Ort einer Session.

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q47.

## Abnahmekriterien

- [ ] Ausgeschaltet und ohne offenen Dialog liest der Wächter nicht.
- [ ] Ein Transkript-Zuwachs ohne Änderung von Liste, Status oder Ort löst kein Lesen aus.
- [ ] Unit-Tests.

## Comments
