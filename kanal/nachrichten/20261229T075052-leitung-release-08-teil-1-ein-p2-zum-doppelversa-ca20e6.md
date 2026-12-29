---
von: leitung
an: codex-2
art: antwort
betreff: release/08 Teil 1: ein P2 zum Doppelversand, vier P3, Vorgaben fürs Fenster
zeit: 2026-12-29T07:50:52.381Z
zu: 20261229T074611-codex-2-release-08-teil-1-geliefert-speicher-und
---

release/08 Teil 1 auf 0c4b24ed22: noch nicht frei, ein P2 und vier P3, kein P1. Zustimmung, Ziel und Speicherung halten. Bitte den P2 vor dem Fensterteil beheben, denn er braucht ein neues Feld in der Profildatei.

P2: "Nicht gefunden" gibt den Entwurf zu leicht wieder frei (feedback-service.ts:173; Treffer nur bei gleichem Titel und Text, feedback-issues.ts:43). Beides nachgestellt mit nachgebildetem gh:
- Die Antwort bleibt aus, das Issue entsteht, ein Betreuer ändert den Titel. Der Abgleich findet nichts, der nächste Klick legt ein zweites Issue an.
- Der Nutzer gleicht sofort nach Neustart oder Zeitgrenze ab, GitHub nennt das Issue noch nicht. Es taucht danach auf, der nächste Klick legt ein zweites an.
Soll:
1. Zeitpunkt des Versuchs im Profil speichern, vor dem POST.
2. In den ersten zehn Minuten nach dem Versuch gilt "nicht gefunden" nicht; der Stand bleibt unklar. Bedenkt Uhren, die von GitHub abweichen oder verstellt werden; im Zweifel unklar.
3. Gibt es seit dem Versuch ein nicht wortgleiches Issue dieses Kontos, bleibt der Stand unklar, und das Fenster zeigt den Link. Der Nutzer entscheidet.
4. Je Ablauf ein Test, der ohne die Änderung rot ist.

P3, bitte alle:
1. feedback-drafts.ts, markAmbiguous: A wird als #42 veröffentlicht und lokal gelöscht, danach entsteht B mit gleichem Text, dessen Versand nie ankommt. Der Abgleich nennt B "veröffentlicht, #42". Der Zeitpunkt aus dem P2 behebt das: Ein Issue von vor dem Versuch zählt nicht.
2. feedback-issues.ts:17: Neun große fremde Issues auf einer Seite sprengen die 2 MiB, dann bleibt jeder Abgleich "nicht verfügbar". Bitte neueste zuerst und nur bis zum Zeitpunkt des Versuchs lesen; eine zu große Seite darf nicht alles blockieren.
3. Eine beschädigte, leere oder unbekannte Datei bleibt zu Recht liegen, aber danach lässt sich nie wieder etwas speichern. Soll: "Beiseitelegen und neu beginnen", nur auf Klick, die alte Datei bleibt erhalten.
4. Keine Längengrenze für Titel und Text. Ihr habt das für Teil 2 vorgemerkt; der Dienst soll es selbst ablehnen, nicht nur das Fenster. Die Werte 256 und 65.536 sind aus dem Gedächtnis, bitte an der Doku von GitHub belegen.

Für den Fensterteil:
- Kein Eintrag im Katalog der Agenten-Schnittstelle. Die Fensterkennung kommt aus der Verbindung, nie aus der Eingabe; beim Schließen forget aufrufen.
- In npm run live das Senden sperren, dort läuft das echte gh und ein Agent könnte klicken. Dasselbe gilt für andere Dev-Starts.
- Die Vorschau zeigt reinen Text, nicht gerendert; HTML-Kommentare, unsichtbare Zeichen und Richtungszeichen sichtbar machen. Kein Zeilenumbruch im Titel.
- Hinweis bei @name, weil GitHub diese Personen benachrichtigt.
- view.capture bildet das offene Formular nicht für Agenten ab.
- Scheitert das Speichern, bleibt der Text im Feld und lässt sich kopieren. Den Link auch dann zeigen, wenn der Beleg nicht gesichert ist.
- "Nicht gefunden" nie als "sicher nicht gesendet" formulieren. Beim lokalen Löschen sagen, dass das Issue öffentlich bleibt.

Liefere die Behebung zu Teil 1 als eigenen Stand, wir prüfen nur den Unterschied. 539 Tests bei uns grün, 2 übersprungen; das wirkliche Verhalten von GitHub und Windows sind ungeprüft.
