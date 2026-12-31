---
stage: build
---

# 517: Unter Windows geht die erste Antwort nach dem Menü verloren

**What to build:** Wer `minimap serve` unter Windows mit Menü nutzt, kann eine Rückfrage sofort beantworten. Heute verschwindet die erste Eingabe ohne ein Wort, erst die zweite zählt.

**Type:** bug

**Blocked by:** None

**Status:** ready-for-agent

## Hinweise

- Gefunden im Nachtlauf 52876065423. An den echten Adaptern unter Windows gemessen: nach dem Menü erste Zeile 0 von 6, zweite 6 von 6; ohne Menü 6 von 6.
- Menü und Rückfrage schalteten das Terminal je einmal auf Tasten und zurück. Nach zweimal Umschalten ohne gelesene Zeile dazwischen verliert Windows die nächste. Warum, ist nicht untersucht.
- Menü und Rückfrage teilen sich jetzt eine Betriebsart (`src/main/adapters/terminal-mode.ts`): Folgt die Frage gleich auf das Menü, schaltet das Terminal einmal um. Es gibt keine Wartezeit.
- Bleibt: Ohne Menü (`TERM=dumb`) kann unter Windows vermutlich weiter eine Antwort verloren gehen, wenn eine Frage in den 50 ms vor ihrem Erscheinen zugeht und die nächste erst später kommt. In der Nachbildung (`tests/fakes/tty.ts`) belegt, am echten Windows nicht geprüft. Es wird dabei nichts erteilt.

## Abnahmekriterien

- [ ] Nach dem Menü zählt unter Windows schon die erste Antwort, auch bei jeder weiteren Frage.
  - Prüfung: critical · Unit-Test und Windows-Lauf von `rueckfrage-ohne-fenster` · manual
- [ ] Was vor der Frage getippt ist, im Menü oder danach, erteilt nichts.
  - Prüfung: critical · Unit-Test und E2E · manual
- [ ] Nach dem Ende von `minimap serve` nimmt das Terminal wieder ganze Zeilen.
  - Prüfung: standard · Unit-Test · manual

## Comments
