# 02: MCP und CLI für Agenten verständlich und sparsam machen

**What to build:** Ein Agent, der nur Minimap hat, findet sich mit wenigen kurzen Aufrufen zurecht: ein kompakter Einstieg, knappe Beschreibungen, sparsame Antworten und Fehler, die den nächsten Schritt nennen. MCP und CLI verhalten sich gleich.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

Meldung: FB-164 · Früher: remote-control/458 · Verwandt: 01 (Messung), remote-control/252 und 444 (`view_show`), remote-control/311 (Fehler der App für Agenten), agentenrechte/05 bis 07, agenten-zugriff/14, 16 und 41, workflow-board/67 (Backlog abfragen)

## Anlass

Der Nutzer am 30.12.2026: „Gerade unser MCP und Server müssen so agentenfreundlich, bedienbar, wirtschaftlich, verständlich sein für AI-Agents wie nur irgend möglich.“ (ganzes Zitat in 01)

**Nutzen:** Agenten verbrauchen ihre Tokens für die Aufgabe statt für die Bedienung von Minimap, machen weniger Fehlgriffe und brauchen seltener Hilfe.

## Befund

**Belegt** (gelesen und in dieser Session benutzt):

- Beschreibungen einzelner Werkzeuge erklären jeden Ablehnungsgrund im Voraus und werden dadurch sehr lang, besonders `chat_subscribe`. Wer das Werkzeug nie braucht, bezahlt den Text trotzdem, sobald es in der Liste steht.
- `search-catalog` liefert bis zu zehn Treffer mit vollen Ein- und Ausgabeschemas; daher die großen Antworten aus 01.
- Gründe für Ablehnungen sind feste Wörter wie `no-window`. Was als Nächstes hilft, steht in der Beschreibung, nicht in der Antwort.

**Vermutet:** Die größten Gewinne liegen bei Werkzeugliste, Suche im Katalog und Einstieg. Das bestätigt oder widerlegt 01.

## Abnahmekriterien

- [ ] Ein einziger kurzer Aufruf sagt dem Agenten, wo er ist: Projekt, eigener Chat, Ordner und Branch, seine Rechte, verknüpfte Tickets und womit er üblicherweise weitermacht. Er bleibt unter der Obergrenze aus 01.
  - Prüfung: critical · Vertragstest, Messung aus 01
- [ ] In der Werkzeugliste steht nur, was für diesen Chat erlaubt und häufig ist, mit kurzer Beschreibung. Einzelheiten holt der Agent bei Bedarf.
  - Prüfung: critical · Test gegen die Obergrenzen
- [ ] Die Suche im Katalog antwortet zuerst knapp mit Kennung und einem Satz; Schemas kommen nur auf Verlangen und nur für das Gewählte.
  - Prüfung: critical · Vertragstest, Messung
- [ ] Antworten sind von sich aus kurz und nennen, wie man mehr bekommt. Listen haben Grenze, Filter, Feldauswahl und Fortsetzung; nichts wird stillschweigend abgeschnitten.
  - Prüfung: critical · Vertragstest je Liste
- [ ] Jede Ablehnung nennt den Grund, ob ein neuer Versuch hilft, und den nächsten sinnvollen Schritt. Fehlt ein Recht, steht da, welches und wer es geben kann; der Agent soll es nicht umgehen.
  - Prüfung: critical · Vertragstest über alle Gründe
- [ ] Häufige Aufgaben brauchen einen Aufruf statt einer Kette. Welche das sind, kommt aus der Messung.
  - Prüfung: review · Vergleich vorher und nachher
- [ ] Namen, Eingaben und Wörter sind überall gleich gebildet; gleiche Dinge heißen in jedem Werkzeug gleich.
  - Prüfung: review · Test der Benennung im Katalog
- [ ] MCP und CLI bieten dieselben Operationen, Gründe und Grenzen. Die CLI erklärt sich über ihre Hilfe selbst und gibt auf Wunsch JSON aus.
  - Prüfung: critical · Paritätstest
- [ ] Es geht ohne Fenster am Server genauso. Was ein Fenster braucht, sagt das vorher.
  - Prüfung: critical · Paritätstest
- [ ] Kürzere Texte schwächen keine Grenze: Alle Rechte und Rückfragen gelten unverändert. Inhalte aus Projekt und Netz bleiben für Agenten als fremde Daten erkennbar.
  - Prüfung: critical · vorhandene Tests, Sicherheitsprüfung
- [ ] Die Messung aus 01 zeigt gegenüber dem Ausgangswert mehr oder gleich viele gelöste Aufgaben bei weniger Tokens.
  - Prüfung: critical · Bericht · Nutzer

## Comments

- 30.12.2026, Feedback: Angelegt. Der Schnitt ist absichtlich grob: Nach der Messung sollte die Projektleitung ihn in kleinere Tickets teilen. Annahme: „Server“ meint den Server ohne Fenster samt seinem MCP-Zugang.
- 30.12.2026, Feedback: Die Suche im Katalog ist als 460 vorgezogen. Der Rest wird erst nach 457 geteilt.
- 01.01.2027, Product Manager: Umgezogen aus `remote-control/458`, Inhalt unverändert. Zahlen in älteren Kommentaren meinen die alten Nummern.
