# Dienst der App

Für alle, die Minimap aus dem Quelltext benutzen und zugleich weiterentwickeln, etwa vom Handy aus. Der Dienst startet die App nach der Anmeldung und nach einem Absturz. Er bringt sie auf den letzten geprüften Stand eines Branches, sobald nichts läuft. Es gibt ihn nur unter Linux mit systemd im Benutzerkonto; ein installiertes Paket hat seinen eigenen Updater (ADR 0020).

## Einrichten

Die App bekommt einen eigenen Worktree, in dem niemand arbeitet:

```sh
npm run worktree:add -- app-lauf --from origin/<Branch>
npm run app:dienst -- einrichten --worktree .claude/worktrees/app-lauf --branch <Branch>
systemctl --user start minimap-app      # sonst beginnt er mit der nächsten Anmeldung
```

Vorher die App beenden, die von Hand läuft. `git` und `gh` müssen angemeldet sein. Damit das Handy nach einem Neustart weiterarbeitet, in den Einstellungen „Remote Control beim Start einschalten“ anschalten.

## Was er tut

- Alle zwei Minuten holt er den Branch. Er nimmt den neuesten Stand, der auf GitHub Kopf des Branches war und für den `Entwurf grün` oder `CI grün` vorliegt, und merkt ihn vor. Welche Stände das waren, liest er aus den letzten Läufen der CI.
- Die App beendet sich dafür selbst, ohne Rückfrage, sobald Ruhe ist: keine Antwort, Freigabe, wartende Nachricht oder laufende Session, kein Programm in einem Terminal, kein Lauf von Autopilot oder Workflow, nichts Ungespeichertes. Was im Weg steht, nennt ihr Protokoll als `app.update.waits`.
- Danach übernimmt er den Stand und startet die App. Die Projekte, die offen waren, sind wieder offen.
- Ein neuer Stand gilt erst, wenn die Handyseite antwortet. Bleibt das zwei Minuten aus oder endet die App vorher, startet er wieder den vorigen Stand und versucht den gescheiterten nicht noch einmal, erst einen neueren grünen. War Remote Control vorher aus oder fehlt das Netzwerk, genügt es, dass die App so lange läuft.
- Läuft auch der vorige Stand dreimal nacheinander nicht, gibt er auf. Ein letzter Versuch, bei dem nur die Handyseite schweigt, bleibt offen.
- Geht dem Rechner der Speicher aus und der Kernel beendet ein Programm eines Agenten, läuft die App weiter. Dafür legt `einrichten` neben die Unit eine Ergänzung für den Scope der App (`app-minimap-.scope.d/speichermangel.conf`). Endet die App trotzdem durch Speichermangel, startet er sie neu; nach drei Versuchen gibt er auf und nennt den Grund im Protokoll.
- Beendest du die App selbst, bleibt sie bis zur nächsten Anmeldung zu.

Auf dem Handy steht unter „Einstellungen“, ob das letzte Update scheiterte, welcher Stand läuft und was ein neues anhält.

Vor jedem Update kopiert er die Chats nach `~/.local/state/minimap-app/chats/` (`vor-…`); gelingt das nicht, bleibt der alte Stand. Beim Rückfall setzt er die Kopie wieder ein, weil der vorige Stand ein erweitertes Format nicht lesen kann. Was seit dem Update in den Chats dazukam, liegt dann daneben (`gescheitert-…`). Von beiden bleiben die letzten drei.

Er hält das Update an und nennt den Grund im Protokoll und auf dem Handy, wenn der Worktree auf einem anderen Branch steht, eigene Commits oder Änderungen hat, der Verlauf umgeschrieben wurde sich `package-lock.json` geändert hat oder die Chats sich nicht kopieren ließen. Alle Worktrees teilen sich `node_modules`: Bei neuen Abhängigkeiten die App beenden, im Hauptcheckout `npm install` ausführen, im Worktree `git merge --ff-only origin/<Branch>` und den Dienst wieder starten.

## Nachsehen und anhalten

```sh
journalctl --user -u minimap-app -e     # Protokoll
npm run app:dienst -- stand
npm run app:dienst -- anhalten          # keine Updates; die App läuft weiter
npm run app:dienst -- fortsetzen
```

`systemctl --user stop minimap-app` beendet auch die App. Läuft darin noch etwas, fragt sie nach.

Ändert sich der Dienst selbst, gilt das ab seinem nächsten Start. Ändern sich Unit oder Ergänzung, einmal `einrichten` wiederholen; die App läuft dabei weiter.

## Entfernen

Die App beenden, dann:

```sh
npm run app:dienst -- entfernen
```

Der Worktree bleibt; er geht mit `npm run worktree:remove`. Auch die Kopien der Chats bleiben liegen.
