---
stage: build
---

# 95: Inbox nach einem Neustart des Rechners lesbar

**What to build:** Vergibt das System dem Laufwerk beim Start eine andere Gerätenummer, bleibt die Inbox des Projekts lesbar. Bisher hielt Minimap den Ordner für ausgetauscht; auf dem Handy stand „Inbox could not be read“.

**Type:** bug

**Blocked by:** —

**Status:** ready-for-agent


## Abnahmekriterien

- [ ] Mit anderer Gerätenummer und gleicher Inode behält das Projekt seine Inbox.
  - Prüfung: critical · tests/unit/main/adapters/app-data/inbox-host.test.ts
- [ ] Ein ausgetauschter Ordner bleibt gesperrt: andere Inode, oder jünger als die gemerkte Zuordnung.
  - Prüfung: critical · tests/unit/main/adapters/app-data/inbox-host.test.ts
- [ ] Die Journale der Inbox gehen nach dem Neustart weiter; ein verändertes bleibt gesperrt.
  - Prüfung: critical · tests/unit/main/adapters/app-data/inbox-host.test.ts
- [ ] Die Inbox erscheint in der echten App wieder.
  - Prüfung: review · von Hand · nach dem nächsten Start der App

## Comments
