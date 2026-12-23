# 102: Leichte Prüfung vor dem Push

**What to build:** `npm run check:push` prüft in der Vorgabe nur Format, oxlint, ESLint für Geändertes und die vier Regeltests; `-- --voll` prüft alles wie bisher.

**Type:** task

**Blocked by:** 101

**Status:** needs-triage

Plan: [Teststufen](../specs/teststufen.md) · Entscheidungen 5

**Anforderungen:** A7, A8

Baut auf infrastructure/31 auf (PR 332).

## Abnahmekriterien

- [ ] Die Vorgabe startet weder Typprüfung, `quality:static` noch Build
  - Prüfung: standard · Test von `checkPushLanes` · manual
- [ ] `-- --voll` startet alle bisherigen Schritte
  - Prüfung: standard · derselbe Test · manual
- [ ] Der zweite leichte Lauf dauert auf einem Rechner ohne andere Last höchstens 60 s
  - Prüfung: standard · Messung unter Comments · manual
- [ ] `AGENTS.md` und die Skills verlangen vor dem Push die leichte Prüfung
  - Prüfung: review · keine Stelle verlangt die volle · manual

## Comments
