# 290: Forks mit einem Projekt verknüpfen und auf ihre Ereignisse lauschen

**What to build:** Ein Projekt kennt neben seinem eigenen Repository verknüpfte Forks. Agenten sehen sie und lassen sich wecken, wenn dort etwas geschieht. Mehr geht in diesem ersten Schritt nicht.

**Type:** task

**Blocked by:** 565

**Status:** needs-triage

Meldung: FB-098 · Verwandt: 138 (Abos), 236 (Git-Ereignisse), 238 (Verknüpfungen), 239 (Abos auf Verknüpfungen), 142, native-pull-requests/17, workflows/71

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „ich möchte auch repo forks im gleichen projekt verwalten kann. Zu beginn nur eine verknüpfung und die möglichkeit für agenten auf ihre events zu lauschen“

**Nutzen:** Was in einem Fork geschieht, erreicht den zuständigen Agenten im selben Projekt, ohne dass jemand dort nachsieht oder ein zweites Projekt offen hält.

## Befund

- Ein Projekt gehört heute zu genau einem Repository, dem aus `origin`. Eine Liste weiterer Repositorys gibt es nicht.
- Pull Requests, deren Branch in einem Fork liegt, erkennt Minimap (`fork` in `pr-platform.ts`). Absichtlich melden sie nichts, starten keinen Autopiloten und bekommen keinen Worktree (`plugins/pull-requests/events.ts`, 23, 24, 30). Der Grund ist Sicherheit: Fremde könnten sonst Agenten auslösen.
- Die Ereignisse `pull-requests.*` nennen Nummer und Branch, aber **kein Repository**. #12 im Fork und #12 im eigenen Repository wären nicht zu unterscheiden, ebenso `main` hier und dort.
- Gelesen wird nur, solange etwas zuhört (`pull-requests/watch.ts`). Jeder weitere Fork kostet eigene Anfragen an GitHub.
- Verknüpfungen eines Chats kennen sieben Arten (`chat-links.ts`), ein Repository ist nicht dabei.

**Folgerung:** Die Ereignisse eines Forks brauchen eine Herkunft. Ohne sie könnten vorhandene Abos und Autopiloten auf fremde Ereignisse anspringen. Das ist der Kern dieses Tickets.

## Vorschlag

- Ein Mensch verknüpft einen Fork am Projekt über seinen Namen auf GitHub (`konto/repository`). Minimap prüft, dass er zum selben Verbund gehört: Fork des eigenen Repositorys, dessen Ursprung oder ein Fork davon.
- Für Forks gibt es eigene Ereignisse statt eines Zusatzes an den vorhandenen. So hört nichts Bestehendes versehentlich mit.
- Zum Anfang genügen: neue Commits in einem genannten Branch, Pull Request geöffnet, gemergt und geschlossen.

## Abnahmekriterien

- [ ] Lauschen lässt sich auf Forks und Originale aus der Liste in 565. Ein Repository, das nicht zum Verbund gehört oder nicht erreichbar ist, wird mit Grund abgelehnt.
  - Prüfung: standard · Unit- und Komponententest · Nutzer
- [ ] Verknüpfen und Lösen darf nur ein Mensch mit dem Recht zu steuern; der Rechner prüft es. Ein Agent kann die Liste lesen, aber nicht ändern.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Was ein Agent hört, gehört zu diesem Rechner und übersteht einen Neustart. Es ändert kein Git-Remote und nichts auf GitHub.
  - Prüfung: critical · Unit-Test
- [ ] Ein Agent abonniert die Ereignisse eines verknüpften Forks und wird geweckt, wenn dort eines eintritt. Für neue Commits muss er einen Branch nennen, wie bei 236.
  - Prüfung: standard · Test am Hauptprozess je Ereignis · Nutzer
- [ ] Jedes solche Ereignis nennt das Repository. Vorhandene Abos und Autopiloten springen auf kein Ereignis eines Forks an, auch nicht bei gleicher Nummer oder gleichem Branchnamen.
  - Prüfung: critical · Test am Hauptprozess mit gleicher Nummer und gleichem Branch
- [ ] Ein Ereignis eines Forks startet nie einen Autopiloten oder Workflow. Es weckt nur Chats, für die der Mensch das ausdrücklich erlaubt hat.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Die Wecknachricht enthält nur Ereignis, Repository, Nummer, Branch und feste Wörter, nie Titel, Commit-Texte oder Kommentare, und ist als „von außen“ gekennzeichnet.
  - Prüfung: critical · Unit-Test
- [ ] Gelesen wird ein Fork nur, solange jemand auf ihn hört, im eingestellten Abstand. Es gibt eine Obergrenze je Projekt; ist das Kontingent bei GitHub knapp, geht das eigene Repository vor.
  - Prüfung: standard · Unit-Test mit nachgestellten Antworten
- [ ] Wird ein Fork gelöst, gelöscht, privat oder umbenannt, enden oder folgen seine Abos nachvollziehbar, und der Grund steht da. Das Projekt selbst läuft weiter.
  - Prüfung: standard · Unit-Test je Fall
- [ ] Ohne verknüpfte Forks verhält sich alles wie bisher, ohne eine Anfrage mehr an GitHub.
  - Prüfung: standard · vorhandene Tests

## Nicht in diesem Schritt

Pull Requests des Forks im Backlog, Abgleich oder Merge zwischen Fork und Ursprung, Klonen, Worktrees, Sessions in einem Fork, Kommentare Fremder und Azure DevOps.

## Comments

- 27.12.2026, Feedback: Annahmen: „Forks“ meint Forks des Projekt-Repositorys auf GitHub, eigene wie fremde, und umgekehrt den Ursprung, wenn das Projekt selbst ein Fork ist. Kommentare fehlen am Anfang, weil sie im öffentlichen Repository von jedem kommen können.
- 27.12.2026, Feedback: An die Projektleitung: Der größte Teil liegt am Rechner, nicht am Handy. Vielleicht gehört das Ticket nach `native-pull-requests` oder `workflows`; ich habe es hier angelegt, weil ich nur hier Nummern vergebe. Ob es eine eigene Entscheidung (ADR) braucht, etwa zur Herkunft in Ereignissen, bitte vor dem Bau klären. Bisher ist festgehalten, dass Forks nichts auslösen.
- 27.12.2026, Projektleitung: Angenommen, aber noch nicht freigegeben. Ereignisse und Pull Requests am Rechner baut #369 gerade um, darum erst danach. Es bleibt hier, bis es dran ist. Vor dem Bau braucht es ein ADR zur Herkunft in Ereignissen und dazu, dass Forks weiter nichts von selbst auslösen; das kritische Kriterium zu Autopiloten bleibt auch dann.
- 27.12.2026, Entscheidung des Nutzers: **Beides.** Verknüpfen lassen sich Forks des eigenen Repositorys, eigene wie fremde, und das Original, wenn das Projekt selbst ein Fork ist. Die Kriterien gelten für beide Richtungen; die Tests decken beide ab.
- 01.01.2027, Product Manager: Setzt jetzt auf 565 auf. Dort entsteht die Liste der Repositorys, hier bleibt nur das Lauschen. Das Kriterium zur Ablage ist darum auf das Lauschen begrenzt.
