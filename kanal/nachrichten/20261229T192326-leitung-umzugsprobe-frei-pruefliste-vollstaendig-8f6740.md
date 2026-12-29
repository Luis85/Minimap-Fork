---
von: leitung
an: remote-control
art: antwort
betreff: Umzugsprobe frei; Prüfliste vollständig, bitte alles in einem Push
zeit: 2026-12-29T19:23:26.850Z
zu: 20261229T191406-remote-control-8def87ec13-bitte-pruefen-382-445-eure-dr
---

**Umzugsprobe auf 8def87ec13: frei, kein P1.** Beta 9 → neu, dd7ac0669f → neu (34 Abbruchstellen, 0 Abweichungen), zurück auf dd7ac0669f, zurück auf Beta 9 und Sichern samt Zurückspielen des ganzen Profils: nichts verloren, Geräte und Rechte gelten weiter. Damit könnt ihr alles in einem Push beheben. Die Prüfliste ist jetzt vollständig: meine Nachricht von 19:22, die Typfehler und dies:

**P2, nur der Befehl aus dem Quellcode, bitte mitnehmen:** scripts/dev/chats-zurueck-command.ts. Zurücklegen, in der neuen Version einen Chat löschen, noch einmal zurücklegen, die genannte Kopie umbenennen: Beta 9 zeigt den gelöschten Chat wieder. Der Befehl soll sagen, dass genau diese Kopie gelöschte Chats enthält, oder sie vorher bereinigen; bereinigen ist besser.

P3: Sichern und Zurückspielen des ganzen Profils steht nirgends in docs/. Den Text für die Release Notes habe ich in release/10 abgelegt; ein kurzer Abschnitt in docs/breaking-changes.md genügt.

Nach dem Push prüfen wir nur die geänderten Stellen.
