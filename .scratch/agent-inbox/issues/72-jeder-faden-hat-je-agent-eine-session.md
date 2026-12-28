# 72: Jeder Faden hat je Agent eine Session

**What to build:** Der erste Auftrag eines Fadens startet eine Session des Agenten, weitere Nachrichten gehen in dieselbe. Die Inbox zeigt Fäden, geantwortet wird aus der Session.

**Type:** task

**Blocked by:** 68, sessions/109, sessions/118, sessions/120

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 7 · Entscheidungen 366, 368, 384

**Anforderungen:** A9, A18, A24, A28

**Entwurf:** Der Entwurf kommt vom UX Designer, bevor gebaut wird.

Die Zustellung merkt sich die Kennung des Anbieters im Journal (`sessionId` je Zustellung, `src/main/agent-inbox/delivery-engine.ts`) und startet jeden Turn als Einzellauf ohne Session. In Fäden mit gemeinsamem Protokoll (`managed`) beginnt jeder Turn ein neues Gespräch, weil es keinen Nachweis über geerbte Startoptionen gibt. Das Glossar sagt zu diesen Sessions, sie erschienen nicht in Raster und Session-Baum.

Jede Session eines Fadens ist ein Chat und steht in der Liste der Chats, mit Herkunft „Inbox“ (E365).

E366 und E384 stehen in keinem Schritt von Paket 20. Dieses Ticket gehört zu Schritt 7, weil es den Agenten am Eintrag und den Lauf als Objekt braucht.

## Abnahmekriterien

- [ ] Je Faden und Agent gibt es genau eine Session im Register, angelegt vom Session-Dienst mit dem Agenten und der Herkunft „Inbox“. Bei zwei Agenten im Faden sind es zwei.
  - Prüfung: critical · Test mit einem und mit zwei Agenten, mit zwei Nachrichten zugleich · manual
- [ ] Die Session steht in der Liste der Chats im Fenster und am Handy, mit „Inbox“ als Herkunft.
  - Prüfung: standard · Test der Liste je Gesicht · manual
- [ ] Jede weitere Nachricht geht in dieselbe Session, auch nach Neustart, `/clear` und in einem Faden mit gemeinsamem Protokoll. Wechselt der Agent den Anbieter, entsteht ein Nachfolger.
  - Prüfung: critical · Test je Fall · manual
- [ ] Schreibt der Nutzer selbst in die Session, während eine Zustellung ansteht, wartet diese. Nie schreiben zwei zugleich.
  - Prüfung: critical · Test in beiden Reihenfolgen · manual
- [ ] Laufende Fäden behalten ihr Gespräch: Aus der gemerkten Kennung im Journal wird ein Eintrag, ohne Nachricht erneut zuzustellen. Dateien der Fäden ändern sich nicht, und eine ältere App stellt danach weiter zu.
  - Prüfung: critical · Test mit Journal der Vorversion, Abbruch und Rückweg · manual
- [ ] Eine Zustellung mit ungewissem Ausgang bleibt „unklar“ und wird nie still wiederholt.
  - Prüfung: critical · Bestehende Tests der Zustellung; Test mit Absturz · manual
- [ ] In der Oberfläche heißt das Gespräch der Inbox „Faden“ (en „Thread“), „Chat“ steht nur noch für eine Session.
  - Prüfung: review · Texte `src/shared/i18n/*/inbox*.ts` im Diff; Live-Prüfung · manual

## Comments

- 2026-12-28 (Entwurf des Session-Dienstes): Die Frage zur Liste beantwortet ADR 0066 (Architekt). Das Ticket rückt ans Ende des Pakets; „Faden“ als neues Wort parkt, solange die UX pausiert.
