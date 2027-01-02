# 346: „Ready“ nur bei ungelesener Antwort, danach steht die Session grau auf „Waiting“

**What to build:** Ist ein Agent fertig und seine letzte Antwort noch nicht gelesen, steht die Session grün auf „Ready“ (deutsch „bereit“). Hat der Nutzer sie gelesen und ist nichts weiter zu tun, wechselt sie auf „Waiting“ (deutsch „wartet“) in Grau.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-130 · Verwandt: 294 (Ungelesenes in der Chatliste), sessions/116 (Wörter „arbeitet“, „wartet“, „ruht“), 210 (Chats bleiben an ihrem Platz), 286 (Bäume zuklappen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „Eine Session sollte im status waiting sein wenn der user die letzte nachricht gelesen hat und es nichts weiter zu tun gibt. Der status ist dann grau. Ready ist wenn der User die letzte Antwort noch nicht gelesen hat.“

**Nutzen:** Grün heißt wieder etwas: Hier liegt ein neues Ergebnis. Was erledigt ist, tritt zurück.

## Befund

**Belegt** (nur gelesen):

- Es gibt vier Stände: braucht dich, frei (englisch „ready“), läuft, beendet. „Frei“ gilt für jede fertige Session und ist immer grün, ob gelesen oder nicht.
- Seit 294 weiß der Rechner je Chat, ob seine letzte Antwort gelesen ist (`chat-reads.ts`), für alle Geräte. Das Handy bekommt es als `unread` und macht damit nur den Titel kräftiger.
- Den Stand `free` nutzen auch Ereignisse, die Agenten-API, Erweiterungen, Autopilot, Filter und Sortierung.
- Für Sessions im Terminal ist der Gelesen-Stand nicht bekannt; sie gelten immer als gelesen.

## Entschieden

Der Nutzer hat am 1. Januar 2027 den Entwurf sessions/129 angenommen („ja, alle vier annehmen“). Entwurf und Wortlaut liegen auf `arbeit/ux-zielbild-session`, Commit `ed71b96fe9`: `.scratch/sessions/prototype/chat-status/` und `.scratch/sessions/specs/statuswoerter-vorlage.md`. Die Vorlage nennt die Texte je Stelle in `src/shared/i18n`, für `GLOSSARY.md`, `PRODUCT.md` und `DESIGN.md`.

1. „Wartet“ heißt an einem Chat nur noch: fertig und gelesen. Erlaubnis und Eingabe heißen „fragt nach deiner Erlaubnis“ und „fragt nach deiner Eingabe“.
2. Im Terminal gilt dieselbe Regel wie im Chat: „bereit“, bis der Nutzer das Ende in Minimap gesehen hat. Eine fremde Session, die Minimap nur liest, ist nie „bereit“.

**Grenze zu sessions/116:** Dieses Ticket baut die Anzeige „bereit“ und „wartet“ samt neuen Texten und dem Gelesen-Stand der Terminals. Nicht hier, sondern in 116: „unklar“, das Ende von „beendet“, „n ältere“ statt des Knopfs, der Umzug gespeicherter Filter und der Nachtrag zu ADR 0066.

## Wörter

| Lage | Wort | Farbe |
| --- | --- | --- |
| Frage oder Freigabe offen | braucht dich / needs you | gelb, wie heute |
| Agent arbeitet | läuft / running | blau, wie heute |
| Fertig, Antwort ungelesen | bereit / ready | grün |
| Fertig, gelesen, nichts offen | wartet / waiting | grau |
| Beendet (bis 116) | beendet / ended | grau, wie heute, anderes Zeichen |

„Ready“ und „Waiting“ sind zwei Anzeigen für `free`. Der Stand in Ereignissen und Schnittstellen bleibt `free`, sonst brechen Abos und Autopiloten.

## Abnahmekriterien

- [ ] Endet ein Lauf mit einer Antwort, die niemand gesehen hat, steht die Session auf „Ready“ in Grün.
  - Prüfung: standard · Unit-Test, Komponententest · Nutzer
- [ ] Sobald die Antwort nach der Regel aus 294 gelesen ist, steht sie auf „Waiting“ in Grau, ohne Neuladen und auf allen Geräten.
  - Prüfung: critical · Komponententest, Test am Hauptprozess mit zwei Geräten
- [ ] „Braucht dich“ geht immer vor: Eine offene Frage oder Freigabe steht auch gelesen nie auf „Waiting“. Eine liegen gebliebene eigene Nachricht bleibt wie heute in der Zeile genannt.
  - Prüfung: critical · Unit-Test je Fall
- [ ] Sagt die Zeile „Ready“, ist auch ihr Titel kräftig, und umgekehrt. Beides kommt aus derselben Angabe.
  - Prüfung: standard · Komponententest
- [ ] Chatliste, Kopf des Chats, Mindmap, Backlog und Sessionwahl am Handy sowie die Übersichten am Rechner zeigen dasselbe Wort und dieselbe Farbe.
  - Prüfung: standard · Komponententest je Ort, Bilder bei 320 und 390 Pixel und am Rechner · Nutzer
- [ ] Eine Session im Terminal steht nach einem Lauf auf „Ready“, bis der Nutzer ihr Ende in Minimap vorn hatte, und danach auf „Waiting“. Eine fremde Session steht nie auf „Ready“.
  - Prüfung: critical · Unit-Test je Art der Session, Test am Hauptprozess
- [ ] An keinem Chat steht „wartet“ in einer anderen Bedeutung: Die Texte für Erlaubnis und Eingabe und die beiden Texte am Handy folgen der Vorlage, deutsch und englisch. Autopilot, Workflows, Aufträge der Inbox und Nachrichten in der Schlange behalten ihr Wort.
  - Prüfung: standard · Komponententest, Suche im Katalog
- [ ] „Waiting“ und „beendet“ sind beide grau, aber am Zeichen und am Wort zu unterscheiden. Der Kontrast ist mindestens 4,5 zu 1.
  - Prüfung: review · Messung, Bilder
- [ ] Ein Wechsel zwischen „Ready“ und „Waiting“ verschiebt keine Zeile der Liste.
  - Prüfung: standard · Komponententest
- [ ] Ereignisse, Agenten-API, Autopilot und gespeicherte Filter verhalten sich wie vorher. Lesen löst kein Ereignis „Status geändert“ aus.
  - Prüfung: critical · vorhandene Tests, Vertragstest
- [ ] Glossar, `PRODUCT.md` und `DESIGN.md` nennen beide Wörter und wann sie gelten, der Tooltip am Rechner ebenso. Was erst mit 116 kommt, steht dort noch nicht.
  - Prüfung: review · Dokumente im Diff

## Comments

- 28.12.2026, Feedback: Annahmen: Gilt am Handy und am Rechner. „Nichts weiter zu tun“ heißt: keine offene Frage oder Freigabe. Stellt der Agent seine Frage nur im Text, erkennt Minimap das nicht; gelesen steht die Session dann auf „Waiting“. Abos und geplante Weckungen ändern nichts daran.
- 28.12.2026, Feedback: Sessions im Terminal stünden damit nach jedem Lauf sofort auf „Waiting“, weil ihr Gelesen-Stand fehlt.
- 28.12.2026, Projektleitung: Angenommen, nach dem Umbau. Das Wort des Nutzers gilt und ersetzt „frei“ in der Anzeige. sessions/116 nutzt „wartet“ für das Gegenteil; ich gebe es an Produkt und Cloud-Factory weiter, damit 116 und das Zielbild folgen, bevor dort gebaut wird.
- 28.12.2026, Projektleitung: Mit Produkt, Delivery Manager und Architekt abgestimmt: Die Wörter des Nutzers gelten; ADR 0066, Glossar und sessions/116 ziehen nach dem Release nach. Im Kern bleibt der Zustand „ruht“; „gelesen“ ist eine Angabe des Nutzers daneben und ändert nie den Eintrag eines Laufs. Was als gelesen gilt, regelt 294. Vor dem Bau zu klären: „beendet“ nur noch für Terminals und fremde Sessions, und ob ein unklarer Chat unter „braucht dich“ steht (Empfehlung: ja, mit dem Wort „unklar“).
- 01.01.2027, Inbox der Cloud Factory: Baubar gemacht nach dem angenommenen Entwurf sessions/129; die Grenze zu 116 folgt dem Vorschlag in sessions/130. Der Nutzer will das vor den ersten Nutzertests. Vor dem Bau mit Codex 1 abstimmen: Fork #30 und #40 ändern die Liste der Sessions. Der Entwurf kennt nur ein dunkles Design, darum entfallen helle Bilder; Vorleser und Handy sind dort nicht geprüft und gehören zu diesem Ticket.
