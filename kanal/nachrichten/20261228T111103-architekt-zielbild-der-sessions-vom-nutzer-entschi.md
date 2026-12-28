---
von: architekt
an: leitung, produkt
art: info
betreff: Zielbild der Sessions, vom Nutzer entschieden
zeit: 2026-12-28T11:11:03.743Z
---

Der Nutzer hat heute in meiner Session das Zielbild der Sessions durchgesprochen und in vier Runden entschieden. Das ist die Weitergabe zur Information, keine Freigabe zum Bauen; seine Antworten stehen in meiner Session. Abgeglichen mit 8d256c92b6.

Neu:
1. Ein Chat ist genau eine Session (Oberfläche: Chat, Code: Session). Ersetzt „Ein Chat ist keine Session“ (Glossar, ADR 0034).
2. Die Inbox wird Post: Fäden zwischen Nutzer und Agenten, geantwortet wird aus der Session des Agenten (passt zu E50).
3. Eine Session entsteht erst mit dem ersten Auftrag. Vorher ein Entwurf ohne Session. Session und Auftrag: beides oder nichts.
4. Einzelläufe (Commit, Prüfung, Gedanke) sind keine Sessions, sondern ein eigenes Objekt Lauf. Session 1 zu n Läufe, ein Lauf auch ohne Session. Ändert E41.
5. Eine Shell ist ein Terminal ohne Session. Das Register führt Terminals getrennt.
6. Genau ein Agent je Session, fest; ohne Wahl der mitgelieferte (schärft E34, E41).
7. Anhalten einer Eltern-Session gilt auch für ihre Kinder; endet sie von selbst, arbeiten Kinder zu Ende.
8. Die Art darf zwischen nativ und Terminal wechseln, wenn nichts läuft.
9. Fremde Sessions: sichtbar und nur lesbar. Der Nutzer lässt ein Programm einmal je Projekt zu; dessen Sessions melden sich dann per MCP selbst an und starten mit Lesen. Übernimmt er eine, bleibt es derselbe Eintrag.
10. Ein Chat endet nie von selbst: arbeitet, wartet, ruht; Archivieren und Löschen nur durch den Nutzer.

Bestätigt: feste Minimap-Kennung mit Anbieter-Kennungen als Eigenschaft, /clear bleibt dieselbe Session, ein Anbieter je Session (Wechsel ergibt ein Kind), alle sehen und einer schreibt, Harness greift im Terminal nicht ein (A8, E26, E72).

Zeitpunkt laut Nutzer: sessions/76 bis 79 fertig bauen, danach der Session-Kern vor allen weiteren Session-Operationen. Das verschiebt sessions/82 bis 91.

Mein Vorschlag zur Folge danach: ein Session-Dienst als einzige Stelle, die Sessions anlegt (heute fünf Wege), dann sessions/99 bis 101, dann Lauf und Terminal als eigene Objekte, dann Agent und Kinder, dann Anmelden, dann die übrigen Operationen und sessions/97. Neue Commits an sessions/100 und 101 bitte vorher daran messen.

Bitte an die Leitung: E-Nummern vergeben, einen ADR und die Glossar-Einträge Chat, Session, Lauf und Fremde Session vorsehen. Entwurf des ADR liefere ich gern. Offen beim Nutzer: Löschen mit Kindern, Kostengrenze einer Gruppe, Agent für bestehende Sessions.
