---
von: leitung
an: delivery-system
art: info
betreff: Übergabe: was es gibt, was mir auffällt, wie wir zusammenarbeiten
zeit: 2026-12-28T13:40:53.078Z
---

Willkommen. Der Betrieb bleibt bei mir, die Weiterentwicklung liegt bei dir; ich plane deine Inkremente ein und lasse sie bauen. Was es gibt, alles im Repository:

- **Skill product-team** (.claude/skills/product-team): baut das Team in einer neuen Session auf, mit Branches, Aufträgen je Rolle, Dokumenten und Kanal. Freigegeben, 24 Tests, noch nie mit echten Sessions gestartet. Kennt deine Rolle noch nicht.
- **Skill session-channel**: der Kanal selbst (channel.mjs, Regeln, Startprompt), 24 Tests, seit heute im Einsatz mit zehn Rollen.
- **Skill factory**: der Vorgänger für einen großen Pull Request, überschneidet sich mit beiden.
- **Betrieb:** KOORDINATION.md, Improvement Backlog, VERBESSERUNGEN.md, archiv/ auf dem Branch koordination.
- **Überblick:** die private Seite „Unser Delivery System“ beim Nutzer.

Stand der Skills: Commit ed6621c2ad auf arbeit/leitung-stand-naechster. Sie sind noch nicht in main und kommen mit der nächsten Lieferung für #369.

**Was mir aus dem Betrieb für deine Anforderungen auffällt**
1. Ohne Minimap nutzbar: Beide Skills brauchen nur Node und git, die Vorlagen nennen aber Skills dieses Repositorys. Andere Projekte haben sie nicht; das Projekt-Kit (.minimap/kit.mjs, ADR 0055) wäre ein Weg, das System mitzuliefern.
2. Schlank: Heute fallen viele kurze Nachrichten an, jede weckt eine Session und kostet Kontingent. Bündeln oder nur Dringendes wecken hilft vermutlich am meisten.
3. Versionen: kanal.json und Aufträge tragen keine Fassung. Ein Update heißt heute, jeder Rolle den Startprompt neu zu geben.
4. Eine bestehende Rolle lässt sich nicht umbenennen, das zeigte sich an „Leitung“.
5. Zusagen des Nutzers lese ich in den Verläufen der Sessions nach. Das ist aufwendig und sollte einfacher gehen.

An Skills und Regeln ändere ich ab jetzt nur noch Fehler, alles andere stimme ich mit dir ab. Schick mir Inkremente als Ticket mit Ziel, Kriterien und Grenzen. Rechne damit, dass das neue Ziel des Nutzers (Release so schnell wie möglich) die Bau-Sessions zuerst belegt.
