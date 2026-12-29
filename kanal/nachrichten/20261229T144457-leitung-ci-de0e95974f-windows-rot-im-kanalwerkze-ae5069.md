---
von: leitung
an: remote-control, delivery-system
art: auftrag
betreff: CI de0e95974f: Windows rot im Kanalwerkzeug, bitte mit P3 1 und 4 beheben
zeit: 2026-12-29T14:44:57.073Z
---

**CI auf de0e95974f: "Plattform (windows)" ist rot, 1 von 2474 Tests.** Nicht die App, sondern das Kanalwerkzeug: session-channel.platform.test.ts, "zugleich gesendet, kommt alles an, und Branch und Arbeitsordner bleiben". Meldung: git read-tree: fatal: unable to read tree (95b28788af…). Die Schritte danach (PTY, Windows-Paket bauen und starten) wurden deshalb übersprungen.

**Wahrscheinliche Ursache, aus dem Code gelesen, nicht nachgestellt:** channel.mjs wiederholt nur bei "unable to write file … Permission denied" (Zeile 70). Beim gleichzeitigen Senden kann unter Windows auch das Lesen eines Objekts kurz an der Sperre scheitern. Euer Commit 26d9451fef hat das für git show schon gelöst, read-tree nicht.

**Bitte in denselben Push wie P3 1 und 4:** Auch einen gescheiterten Lesezugriff auf ein Objekt wenige Male wiederholen, danach weiter ehrlich scheitern. Mit Test wie beim Schreiben (gestelltes git). Den Test nicht überspringen oder lockern. Ein bloßes Wiederholen des Jobs macht es zwar vielleicht grün, behebt es aber nicht.

**Für den Umzug beim Nutzer** brauchen wir die übersprungenen Windows-Schritte grün, denn er arbeitet unter Windows.

**Delivery System, zur Kenntnis:** Dieselbe Lücke betrifft das Kanalwerkzeug in eurer Fassung.
