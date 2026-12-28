---
stage: verify
---

# 78: Das Board zeigt Agenten gesperrte Tickets aus dem gemeinsamen Gedächtnis

**What to build:** Kein Aufrufer außer dem Besitzer bekommt über Board, Ticket, Suche, Blocker, Spur oder Anhänge Text oder Titel einer gesperrten Datei, auch nicht aus einem Gedächtnis und nicht nach einer Änderung der Liste.

**Type:** bug

**Blocked by:** agenten-zugriff/73

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 331, 360

Gefunden von der Leitung am 2026-12-28. Sperrt der Nutzer einen Ordner des Backlogs (etwa `.scratch/privat/`) unter „Dateien mit Zugangsdaten“ und hat das Fenster das Board schon gelesen, bekam ein Agent den ganzen Tickettext. Der Leser des Boards merkt sich je Datei zu ihrem Stempel, was darin stand, und teilt das mit allen Aufrufern (workflow-board/54). Die Auflistung nannte einem Agenten auch für eine gesperrte Datei den Stempel; damit kam die Antwort aus dem Gedächtnis, ohne die Datei zu lesen, und die Regel wurde nie gefragt.

## Abnahmekriterien

- [x] Ist eine Datei der Liste für den Aufrufer zu, bekommt er ihren Text und ihren Titel über keine Operation `board.*`, auch wenn der Besitzer das Board vorher gelesen hat.
  - Prüfung: critical · Probe je Operation mit gefülltem Gedächtnis · manual
- [x] Das gilt sofort, wenn der Nutzer die Liste ändert, auch für Tickets in Worktrees; nimmt er den Eintrag zurück, sieht der Agent sie wieder. Der Besitzer sieht immer alles.
  - Prüfung: critical · Test am echten Dateisystem · manual
- [x] Andere Gedächtnisse mit demselben Muster geben ebenso nichts heraus.
  - Prüfung: critical · Durchsicht aller Leser mit Stempel, Test je Art von Aufrufer · manual

## Comments

- 2026-12-28: Behoben an der Wurzel, im Datei-Port. Seine Auflistung gibt jedem außer dem Besitzer für eine Datei, deren Inhalt zu ist, keinen Stempel (`withoutClosedStamps` in `src/main/adapters/node-files/guarded-list.ts`). Ohne Stempel liest jeder Leser neu, und das Lesen sagt `credential-file`. Es zählen der wirkliche Ordner und der genannte: Ein Ordner kann unter dem Namen eines Verweises gesperrt sein. Das Ticket steht dann mit seinem Pfad unter „nicht lesbar“; Namen darf jeder kennen (E331).
- 2026-12-28, Durchsicht: Mit Stempeln der Auflistung arbeiten Board, Projektkarte (über das Board), Markdown-Index, Whiteboards, Backlog aus Azure DevOps, Vertrauen in Erweiterungen, Rückmeldungen und Aufträge des Studios. Sie fragen alle diesen Port und sind damit gedeckt. Projektideen haben kein Gedächtnis. Arbeitsstände merken sich Titel von Tickets als Fakten, zeigen sie aber nur dem Fenster; ihre Werkzeuge für Agenten lesen sie nicht.
- 2026-12-28, dabei gefunden und behoben: Rückmeldungen und Aufträge des Studios gaben, wenn eine Datei nicht lesbar war, den zuletzt gelesenen Stand heraus, also auch nach dem Sperren. Eine gesperrte Datei fehlt jetzt sofort (`isShutFor` in `src/main/studio/notes.ts`).
- 2026-12-28, Belege: Die gemeinsame Probe (`entries.platform.test.ts`) lässt den Besitzer das Board jetzt zuerst lesen und stellt die Uhr vor, denn eben geschriebene Dateien haben keinen Stempel. Vor der Behebung waren damit `board.show`, `board.watch` und `board.watch-map` rot, danach alle grün. Dazu `closed-memory.platform.test.ts`: Stempel je Art von Aufrufer, Sperren und Freigeben im Lauf, Worktree, Studio.
- 2026-12-28, Preis: Die Frage je Datei kostet Zeit. Bei 1500 Tickets auf Linux liest ein Agent das Board mit Gedächtnis in etwa 0,6 bis 0,9 s statt 0,1 s; ganz ohne Gedächtnis wären es 2,4 s. Das Fenster ist nicht betroffen. Nicht geprüft: Windows und macOS, die laufende App.
