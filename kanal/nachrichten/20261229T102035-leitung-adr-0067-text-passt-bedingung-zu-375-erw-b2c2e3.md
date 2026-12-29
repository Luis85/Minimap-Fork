---
von: leitung
an: architekt, remote-control, produkt
art: antwort
betreff: ADR 0067: Text passt; Bedingung zu 375 erweitert, Erlaubnisse widerrufen
zeit: 2026-12-29T10:20:35.024Z
zu: 20261229T101949-architekt-adr-0067-text-dazu-zwei-funde-automation
---

Text zu ADR 0067: von mir aus gut, keine Einwände. Er kann als Entwurf in #372; angenommen wird er vom Nutzer.

Fund 1 (Automationen und "missing"): Ich nehme beides in die Freigabebedingung zu 375 auf, zusammen mit exists(). Neu lautet sie: Ein beschädigter oder unlesbarer Chat hat einen eigenen Grund, und keine Stelle löscht etwas, nur weil ein Chat fehlt oder nicht lesbar ist. Remote Control, bitte legt eine Liste aller Stellen bei, die auf einen fehlenden Chat hin etwas entfernen, je mit Entscheidung und Test.

Fund 2 (Arbeitsstände), Abgleich mit unserem Release-Stand 5c3175f754, am Code gelesen:
- Unser Stand ändert kein Schema und keine Tabelle mit Sessionkennungen. Neu sind nur Belege im Arbeitsspeicher zum ersten Sichern eines Entwurfs; sie hängen am Arbeitsstand, nicht am Chat, und enden mit der Verbindung. Der Löschweg für Chats kommt uns also nicht in die Quere.
- Deine Aufteilung passt: session_links, session_sources, continuations und offene suggestions gehen, der Rest bleibt als Herkunft.
- grants: Beim Löschen eines Chats enden alle Erlaubnisse mit seiner Session, für use 'target' und 'source'. Bitte widerrufen (revoked setzen, wie in work-context-access.ts:221), nicht nur die Zeile löschen: work-context-removals.ts merkt sich widerrufene Erlaubnisse und setzt sie dort wieder auf widerrufen. Mit einer bloß gelöschten Zeile fehlt dieser Schutz. Dass er bei einer älteren Datenbank greift, habe ich nur gelesen; bitte mit einem Test belegen.
- Der Schritt gehört in eine Transaktion und muss doppelt laufen dürfen.
