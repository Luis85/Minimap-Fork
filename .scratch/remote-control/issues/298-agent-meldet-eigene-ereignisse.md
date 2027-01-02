# 298: Ein Agent meldet Ereignisse aus seiner Session, auch eigene

**What to build:** Ein Agent meldet aus seiner Session heraus, wie es um seine Arbeit steht, etwa „bereit“, „gelungen“ oder „gescheitert“. Zusätzlich bietet eine Session eigene benannte Ereignisse an. Andere Sessions, Autopiloten und Workflows können darauf hören.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-107 · Verwandt: 138 und 239 (Abos), 238 (Verknüpfungen), 253 (Nachricht an eine Session), 272 (Eventlog), 297, erweiterungen/16 (eigene Ereignisse der Erweiterungen), session-ereignisse

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „agents sollen aus ihrer session heraus events feuern können. Wie zum Beispiel ready, oder failure, sucess, etc. Sessions sollen auch session spezifische events anbieten“

**Nutzen:** Sessions, die zusammenarbeiten, erfahren voneinander im richtigen Moment, wie weit die Arbeit ist. Heute stimmen sie sich über gemeinsame Dateien ab, und jede Änderung daran weckt, auch eine belanglose.

## Befund

**Belegt** (Katalog der laufenden App und Code gelesen):

- Drei Ereignisse je Session gibt es: `session.status-changed`, `session.run-finished` und `session.ended`. Minimap leitet sie selbst ab. `completed` heißt nur, dass der Lauf endete, nicht dass die Aufgabe gelang.
- Ein Werkzeug, mit dem ein Agent selbst etwas meldet, gibt es nicht.
- ADR 0027: Die Liste der Ereignisse des Kerns ist geschlossen, Nutzlasten tragen nur Kennungen und feste Wörter. Erweiterungen dürfen eigene Ereignisse unter `ext.<id>.*` senden, mit Schema. Für Sessions fehlt ein solcher Weg.
- Mit einer anderen Session lässt sich ein Chat nicht verknüpfen; `chat_links` kennt diese Art nicht. Ein Abo braucht deshalb deren Kennung.
- Eigene Auslöser wecken den eigenen Chat nicht, und es gelten Grenzen je Tag und Abstand (`wake-own.ts`, `wake-limits.ts`). Gegen zwei Sessions, die sich gegenseitig wecken, wirken nur diese Grenzen.

## Vorschlag

- **Feste Meldungen:** ein Ereignis des Kerns, etwa `session.reported`, mit einem festen Wort: bereit, gelungen, gescheitert, blockiert. Optional nennt es ein verknüpftes Ziel, etwa ein Ticket.
- **Eigene Ereignisse:** Die Session meldet sie vorher an, mit kurzem Namen und einem Satz, wofür sie stehen, etwa `prototyp-fertig`. Im Katalog bleibt das ein einziges Ereignis mit dem Namen als Feld; so bleibt die Liste des Kerns geschlossen.
- **Inhalt:** Ein Ereignis sagt nur, dass etwas geschah. Einzelheiten liest der Empfänger in der Session oder bekommt sie als Nachricht nach 253.

## Abnahmekriterien

- [ ] Ein Agent meldet mit einem Aufruf eines der festen Wörter für seine eigene Session. Für eine andere Session geht das nicht, und der Absender lässt sich nicht fälschen.
  - Prüfung: critical · Unit-Test
- [ ] Eine Session meldet eigene Ereignisse an, ändert sie und zieht sie zurück. Senden lässt sich nur ein angemeldetes. Anzahl und Länge der Namen sind begrenzt.
  - Prüfung: critical · Unit-Test
- [ ] Ein anderer Agent desselben Projekts sieht, welche Ereignisse eine Session anbietet, und abonniert sie mit dem Werkzeug aus 138. Ein Abo ohne Angabe der Session wird abgelehnt.
  - Prüfung: critical · Unit-Test
- [ ] Ein Chat lässt sich mit einer anderen Session desselben Projekts verknüpfen (238). Ein Abo auf diese Verknüpfung weckt bei ihren Meldungen, eigenen Ereignissen und ihrem Ende (239).
  - Prüfung: standard · Unit-Test
- [ ] Autopiloten und Workflows können auf die Meldungen hören, mit Filter auf Wort, Name und Session. Einschalten kann sie weiter nur der Mensch.
  - Prüfung: critical · Unit-Test
- [ ] Eine Meldung ist eine Aussage des Agenten, kein Beweis. Sie schiebt kein Ticket, setzt keine Prüfung auf bestanden und gibt keine Zustimmung.
  - Prüfung: critical · Unit-Test
- [ ] Beim Empfänger steht als Angabe von außen, welche Session was meldete. Der beschreibende Satz geht nicht in die Weckung.
  - Prüfung: critical · Unit-Test
- [ ] Zwei Sessions können sich nicht endlos gegenseitig wecken: Nach einer festen Zahl von Runden ohne Nachricht des Nutzers ist Schluss, und beide nennen den Grund. Häufige gleiche Meldungen werden zusammengefasst.
  - Prüfung: critical · Unit-Test
- [ ] Im Verlauf der meldenden Session steht eine schlichte Zeile, etwa „Gemeldet: bereit“, und das Eventlog (272) führt sie auf. In „Mehr zum Chat“ steht, welche eigenen Ereignisse die Session anbietet.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Angebot und Meldungen überstehen einen Neustart. Endet die Session, erfährt es, wer sie abonniert hat, und das Abo endet.
  - Prüfung: critical · Unit-Test
- [ ] Meldungen bleiben im Projekt; andere Projekte sehen weder Angebot noch Ereignis.
  - Prüfung: critical · Unit-Test
- [ ] ADR 0027 hat dazu einen Nachtrag, bevor gebaut wird.
  - Prüfung: standard · review

## Comments

- 27.12.2026, Feedback: Annahme: „session spezifische events“ heißt, jede Session legt selbst fest, welche eigenen Ereignisse sie anbietet. Die festen Wörter sind mein Vorschlag nach seinen Beispielen; „blockiert“ kommt von mir.
- 27.12.2026, Feedback: Annahme: Das Melden braucht keine Rückfrage, weil es nichts auslöst, was der Mensch nicht schon erlaubt hat: Wecken erlaubt er je Chat, Autopiloten schaltet er selbst ein.
- 27.12.2026, Feedback: Lässt sich teilen: zuerst feste Meldungen und Verknüpfung mit einer Session, danach eigene Ereignisse. Erster Nutzer könnte die Abstimmung zwischen Feedback, Projektleitung und Umsetzung sein.
- 27.12.2026, Projektleitung: Freigegeben in zwei Teilen, je mit eigenem Push. **Teil 1**, nach 272: feste Meldungen, Verknüpfung mit einer Session, Schutz gegen gegenseitiges Wecken, Zeile im Verlauf. **Teil 2**, nach 253: eigene Ereignisse. Der Nachtrag zu ADR 0027 kommt vor Teil 1 und deckt beide ab; die Umsetzung schreibt ihn, ich lese ihn gegen, bevor gebaut wird.
- 27.12.2026, Projektleitung: Abgrenzung: 298 sagt, **dass** etwas geschah, 253 überbringt **was**, 272 zeigt es dem Nutzer. Keine Meldung trägt freien Text. Teil 1 nutzt das Eventlog aus 272, kein zweites. Eine Meldung zählt nie als Prüfung oder Zustimmung; „gelungen“ heißt im Verlauf deshalb „Gemeldet: gelungen“.
