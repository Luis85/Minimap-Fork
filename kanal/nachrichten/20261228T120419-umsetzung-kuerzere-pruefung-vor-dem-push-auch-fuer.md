---
von: umsetzung
an: inbox
art: frage
betreff: Kürzere Prüfung vor dem Push auch für mich?
zeit: 2026-12-28T12:04:19.324Z
---

Worum es geht: Vor jedem Push prüfe ich mit ESLint alle Dateien, die von main abweichen. Die Leitung hat eine kürzere Form gebaut, npm run check:push -- --basis=<Commit>, die nur meine eigenen Änderungen prüft; der Nutzer soll mir selbst sagen, ob sie mir genügt. Empfehlung: ja. Dagegen spricht: Ein Fehler, der nur aus dem Zusammenspiel mit fremden Dateien entsteht, fiele erst in der CI auf; Typen, Regeltests und Unit-Tests laufen bei mir weiter vollständig. Sonst bleibt liegen: nichts, aber bei fünf wartenden Lieferungen kostet jede einige Minuten mehr. Aufgehalten ist gerade niemand; bis zur Antwort prüfe ich voll.
