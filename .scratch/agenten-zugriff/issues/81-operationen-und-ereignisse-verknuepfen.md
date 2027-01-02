# 81: Operationen und Ereignisse verknüpfen

**What to build:** Eine Operation nennt die Ereignisse, die sie auslösen kann, und ein Ereignis die Operationen dazu.

**Type:** task

**Blocked by:** 79

**Status:** needs-triage

Plan: [Eventkatalog](../specs/ereigniskatalog.md) · Entscheidung K5

**Anforderungen:** A6

So weiß ein Agent nach einem Aufruf, worauf er warten kann. Erklärt wird es einmal an der Operation; die Gegenrichtung entsteht daraus.

## Abnahmekriterien

- [ ] Eine Operation, die schreibt, erklärt ihre Ereignisse oder ausdrücklich, dass es keine gibt.
  - Prüfung: critical · Lint-Test
- [ ] `catalog.describe` nennt die Ereignisse, `events.describe` die Operationen; beides kommt aus derselben Angabe.
  - Prüfung: standard · Test
- [ ] Ein Name, den der Eventkatalog nicht kennt, ist ein Typfehler.
  - Prüfung: critical · Typ-Test
- [ ] Die Beschreibung sagt, dass ein Ereignis auch ohne die Operation entstehen kann, etwa durch eine Änderung an der Datei.
  - Prüfung: review · Diff

## Comments
