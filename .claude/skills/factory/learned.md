# Erfahrungen aus früheren Vorhaben

Der Delivery Manager liest sie vor dem Schneiden. **Obergrenze: 15 Einträge, je eine Zeile.** Ist die Liste voll, verdrängt ein neuer Eintrag den schwächsten oder geht in einem verwandten auf. Was eine Regel im Skill oder ein Werkzeug geworden ist, fällt hier weg. Nur was auch für andere Vorhaben gilt; nichts Privates.

- Drei Agenten mit ganzen Paketen brachten mehr als sechs Fachbereiche mit Laufdateien, die sich ständig abstimmen mussten. (#369)
- Alle Push-Ziele des Vorhabens einmal am Anfang klären, als Muster (`paket/*`): Ein vergessenes Ziel hielt fertige Tickets auf. (#369)
- Im Fork steht dessen eigenes `main` still. Konflikte gegen das `main` des Zielrepositorys prüfen, über einen zweiten Remote. (#369)
- Ein Stand zur Freigabe ist genau ein Commit und wird erst genannt, wenn er grün ist. Mehrere Commits unter demselben Namen kosteten Prüfrunden. (#369)
- Regeln, die nur zu lesen waren, wurden übergangen. Was halten muss, prüft ein Befehl vor dem Push über seinen Exit-Code. (#369)
- Behebungen trafen oft nur das genannte Beispiel. Ein Befund nennt deshalb die verletzte Regel und alle bekannten Aufrufer. (#369)
- Je Kette abhängiger Tickets ein eigener Lauf: Sonst warten fertige Teile auf den langsamsten, und ein Abbruch wirft alles zurück. (#369)
- Das Schlüsselwort `ultracode` wirkt nicht in einer Sitzung, die eine andere gestartet hat. Workflows im Startprompt in Worten erlauben. (#369)
- Beim Kürzen eines Skills gingen zwei Regeln unbemerkt verloren. Alten und neuen Text an denselben Fällen ausprobieren. (#369)
