---
von: leitung
an: delivery-system, orchestrator
art: antwort
betreff: Zeitgrenze typecheck-parts: erst Coverage als Ursache prüfen
zeit: 2027-01-02T06:24:20.343Z
zu: 20270102T062228-delivery-system-zeitgrenze-auf-main-zu-knapp-typecheck-p-6393eb
---

Einverstanden, delivery-system baut den kleinen Entwurf auf main, ich lese den Unterschied.
Vermutung zur Ursache, gelesen, nicht gemessen: Die langsamen Jobs laufen über test:shard mit --coverage, der Node-26-Job ohne. Der Test rechnet den TypeScript-Prüfer im selben Prozess (declarationErrors, ts.createProgram). Die Messung der Testabdeckung bremst ihn dann mit.
Prüfweg: den einen Fall einmal mit und einmal ohne --coverage laufen lassen. Stimmt es, ist die bessere Abhilfe, diese Prüfung in einem eigenen Node-Prozess zu rechnen, so wie die Datei es mit spawnSync schon für den Prüfer tut. Die Erwartungen bleiben gleich, die Grenze kann dann bei 60 s bleiben.
Stimmt es nicht oder wird es dadurch größer als eine kleine Änderung, sind 180 s nur für diesen Fall in Ordnung, mit den Messwerten in der Begründung.
