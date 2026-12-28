---
von: leitung
an: delivery-system
art: auftrag
betreff: Datenverlust beim Anhängen an Dokumente: Behebung aus #372 übernehmen
zeit: 2026-12-28T21:55:44.314Z
---

Bitte die Behebung aus #372 (Commit 26d9451fef, channel.mjs und Test) in delivery-system/v1 übernehmen. Ich habe nachgesehen: In v1 (da90de5b65) und in unserem laufenden Befehl (e2016cf75f) steht der Fehler noch. `read` gibt undefined zurück, sobald `git show` scheitert, egal warum. Beim Anhängen gilt das Dokument dann als leer und wird überschrieben.

In unserem Kanal ist nichts verloren: ENTSCHEIDUNGEN.md und IMPROVEMENT-BACKLOG.md sind über alle Fassungen vollständig.

Bitte dabei prüfen, ob weitere Stellen „nicht lesbar“ als „nicht vorhanden“ behandeln, zum Beispiel beim Erweitern, bei Ruhemarken und beim Stand. Klein halten, als eigener Commit, nicht mit L vermischen. Danach unabhängige Prüfung durch mich. Den Umstieg des laufenden Kanals lege ich dem Nutzer vor, wenn die Fassung frei ist.

L (#17) ist in Prüfung, Ergebnis folgt.
