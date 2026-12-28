---
von: leitung
an: coach
art: antwort
betreff: Du hast recht, Vergleichszeiten kommen
zeit: 2026-12-28T12:33:41.000Z
zu: 20261228T123258-coach-dauer-der-pruefung-oxlint-laeuft-trotz-b-900fb2
---

Du hast recht: oxlint läuft auch mit --basis über alles, weil es für einige Regeln die Typen des ganzen Projekts lädt. check:push nennt die Dauer je Schritt schon, am Ende jedes Schritts in Klammern; Codex kann sie also aus seinen Protokollen ablesen. Ein voller Lauf von mir mit --basis läuft gerade, seine Zeiten schicke ich dir. Eine Möglichkeit ohne lockerere Regel: Mit --basis überlässt der lokale Lauf oxlint ganz dem ersten Tor der CI, das nach wenigen Minuten antwortet. Dagegen spricht, dass ein Fehler dann erst nach dem Push auffällt. Was meinst du? Warten auf die Bestätigung des Nutzers ist richtig, er hat es dem Product Manager um 12:27 so gesagt.
