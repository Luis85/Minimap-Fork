---
stage: verify
---

# 08: Git lesen: Arbeitsstand, Verlauf, Diff, Stashes und Branches

**What to build:** Ein Aufrufer liest im Hauptordner einer Umgebung Arbeitsstand, Verlauf, Commits, Diffs, Stashes, Branches und den Vergleich zweier Stände und prüft Git-Installation und Repository, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/38, workflow-board/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 146, 97, 107, 267, 278

**Anforderungen:** A2, A4, A5

Einträge (13): `gitActions.discardPreview`, `gitActions.requirement`, `gitActions.sessionsInFolder`, `gitBar.compare`, `gitBar.inspect`, `gitBar.workingState`, `gitBar.history`, `gitBar.commit`, `gitBar.diff`, `gitBar.stashes`, `gitBar.stashFiles`, `gitBar.syncInfo`, `gitBar.branches`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-git.md), Gruppe G1. Präfix der Operationen: `git.*` (E146), auch für die Einträge aus `gitActions`, `gitBar` und `worktrees`; die Namen legt das Ticket fest.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `git-parity.test.ts`: je Operation Fenster und CLI gleich; `serve-core.git.test.ts`: dieselben über die CLI gegen den Kern ohne Fenster · 563fa50a
  - Beleg: test · `routes/git-bar*.test.ts` und `routes/git-actions.test.ts`: Die Einträge des Fensters antworten durch das Tor wie vorher · 563fa50a
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Bestätigung je Eintrag im Ticket und in der Tabelle, vor dem Bau; eine Abweichung (`requirement` ohne Umgebung) · 35ab95af
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.git.test.ts`: zwei Ordner, je Token nur das eigene Repository, kein Fenster; `repository-view.test.ts`: Unterordner und Worktree · 563fa50a
- [x] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
  - Beleg: test · `git-parity.test.ts`: ohne Stufe und mit „Ansicht“ `access-pending` je Operation; das Reflog ohne Anmeldedaten · 563fa50a
  - Beleg: test · `git-reading.real-git.test.ts`, „als neu gibt git.diff einem Agenten nur, was `git status` neu nennt“: `.git/config` mit Zugangsdaten, Reflog, ignorierte und unveränderte Datei und Verweise in den Git-Ordner kommen nicht heraus, bestanden (Git 2.43 mit Hülle) · bc75841fe4
  - Beleg: test · `git-folders.platform.test.ts`: `.git`-Datei auf `./.bare`, getrennter Git-Ordner und nacktes Repository im Projekt geben über `git.inspect` und `git.diff` nichts heraus, auch nicht bei einem Tausch gegen einen Verweis nach jeder Frage; `git-reading.real-git.test.ts`: getrennter Git-Ordner neu und vorgemerkt (Git 2.43 mit Hülle) · 3f159ed8d
  - Beleg: test · `git-folders.platform.test.ts`, „ein Tausch gibt in keinem Moment etwas heraus“: auch wenn der Git-Ordner selbst gegen einen Verweis getauscht wird · 5f71a12371
  - Beleg: test · `git-folders.platform.test.ts`, „was sich nicht feststellen lässt“: ein nacktes Repository bleibt zu, wenn `HEAD`, `objects` oder `refs` nicht festzustellen ist, auch mit `HEAD` als Verweis ins Leere · 22c543739
- [x] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme; ein Paar aus Beobachten und Abbestellen wird ein Strom.
  - Prüfung: standard · Test je betroffener Operation · manual
  - Beleg: test · `operations.test.ts`: `git.watch-requirement` mit Momentaufnahme und Änderung, danach kein Abonnent; ein Paar aus Beobachten und Abbestellen gibt es in dieser Gruppe nicht · 563fa50a
- [x] `gitActions.requirement` wird ein Strom: Momentaufnahme und Änderungen ersetzen `gitActions.installationChanged`; `refresh` prüft die Installation neu.
  - Prüfung: standard · Test: Momentaufnahme und Änderung nach einem Wechsel der Installation · manual
  - Beleg: test · `operations.test.ts`: Wechsel der Installation, `refresh` prüft einmal neu; `GitRequirement.test.ts` und `git-checkout.installation.test.ts`: Das Fenster folgt dem Strom · 563fa50a
- [x] Die Operationen trägt die Kern-Erweiterung `git` bei: Ist sie abgeschaltet, fehlen sie in `catalog.list`, und ein Aufruf antwortet mit einem geschlossenen Grund.
  - Prüfung: standard · Test mit dem Schalter der Erweiterung · manual
  - Beleg: test · `operations.test.ts`: abgeschaltet nicht genannt und `extension-off`, auch dem Fenster; ausgeliefert ist die Erweiterung fest (Kommentar vom 26. Dezember) · 563fa50a
- [x] `gitActions.sessionsInFolder` liest die Sessions frisch und antwortet mit `null` oder `preview-unavailable`, wenn sich die Belegung nicht klären lässt, nie mit einer leeren Liste.
  - Prüfung: standard · Test mit einer Belegung, die sich nicht klären lässt · manual
  - Beleg: test · `git-parity.test.ts`: `null` bei unbekanntem Ort, `preview-unavailable` bei einem Lesefehler, erst nach dem ersten Blick auf die Worktrees · 563fa50a
- [x] Für jeden anderen Aufrufer als `owner`, gleich mit welcher Stufe, geht jede Operation der Gruppe durch die Regel zu Minimaps Datenordner (agenten-zugriff/65; E267, E278). Dateien daraus fehlen in jeder Liste und in jedem Patch (Arbeitsstand, Vergleich, Commit, Stash, Vorschau des Verwerfens), auch in einem früheren Stand; `gitBar.diff` und `gitBar.inspect` antworten auf einen Pfad dorthin mit einem geschlossenen Grund. Für `owner` bleibt es wie vorher.
  - Prüfung: critical · Regeltest aus agenten-zugriff/65: je Operation eine Zeile mit Probe, mit einem Repository über dem Datenordner und einem darin; Test: Datei nicht verfolgt, geändert, vorgemerkt, in einem Commit und in einem Stash · manual
  - Beleg: test · `ipc/plugins/git/data-folder.platform.test.ts`: je Operation Zeilen mit Probe, Repository über dem Datenordner, darin und mit Verweis; Gegenprobe ohne Regel undicht · 563fa50a
  - Beleg: test · `git-reading.real-git.test.ts`: nicht verfolgt, geändert, vorgemerkt, umbenannt, in Commit und Stash; hier mit Git 2.43 und einer Hülle ohne `--no-lazy-fetch` · 563fa50a
  - Beleg: test · `repository-view.test.ts` und `git-reading.real-git.test.ts`: Worktree bei getrenntem Git-Ordner und nacktem Repository, Teilbaum statt Commit, Klammern in Autor und früherem Namen; mit derselben Hülle · cfcafaad
  - Beleg: test · `rule.platform.test.ts`: Die Frage je Ordner antwortet wie die je Datei, für jede Art Aufrufer; `repository-view.test.ts`: 20.000 neue Dateien in vier Ordnern sind vier Fragen · 3f159ed8d

## Comments

- 2026-12-25 (zweite Prüfung der Einordnung von #79): Letztes Kriterium neu. `gitBar.diff` liest auch eine nicht verfolgte Datei als Patch (`untrackedPatch` in `src/main/git/git-bar.ts`); der Schutz aus dateien/93 und 97 wäre über Git zu umgehen.
- 2026-12-25 (Art-Director, E278): Letztes Kriterium auf die eine Regel umgestellt (E278). Was vorher galt und was jetzt gilt, steht in [agenten-zugriff/65](../../agenten-zugriff/issues/65-minimaps-datenordner-bleibt-fuer-alle-ausser-dem-besitzer-zu.md). Es liegt über agenten-zugriff/54 vor diesem Ticket.
- 2026-12-26 (vor dem Bau, am Dienst bestätigt): Alle dreizehn Einträge sind lesend mit Stufe `see`, wie die Tabelle sagt. Eine Abweichung: `gitActions.requirement` fragt auch die Startseite, also ein Fenster ohne Umgebung; als Operation gilt sie darum für das ganze Profil. Grund: Die Git-Installation gehört zu keinem Ordner, und ohne das verlöre die Startseite ihre Anzeige. Die Kennungen der Operationen und was je Eintrag Dateien nennt, stehen in der [Tabelle](../../architecture/research/einordnung/a-git.md) unter „am Dienst bestätigt für git/08“.
- 2026-12-26 (Bau): Alle dreizehn Operationen stehen; wie sie zusammenhängen, sagt `docs/architecture.md` unter „Git lesen“. Abweichungen und Grenzen:
  - **Schalter:** Die Erweiterung `git` ist fest (`switch: 'fixed'`), ein gespeichertes „aus“ wirkt nicht. Der Test zum Kriterium nimmt ihr diese Marke und schaltet dann ab; ein zweiter hält fest, dass die ausgelieferte sich nicht abschalten lässt.
  - **Eingaben mit mehreren Arten** liegen unter einem Feld (`target` bei `git.diff`, `query` bei `git.inspect`), weil die CLI nur ein Objekt mit Feldern kennt. Das Fenster schickt sie wie vorher.
  - **`null` und `preview-unavailable`:** `git.sessions-in-folder` antwortet mit `sessions: null` oder dem Grund `preview-unavailable`.
  - **Ordner statt Datei:** `git.diff`, `git.compare` und `unmerged` nehmen für andere als den Besitzer nur eine einzelne Datei. Git gäbe zu einem Ordner alles darin aus, auch aus dem Datenordner. `blame` mit einem früheren Namen aus dem Datenordner ist `outside-scope`.
  - **Reflog:** Anmeldedaten in einer Adresse (`git pull https://name:token@…`) fehlen für jeden außer dem Besitzer. Geheimnisse, die jemand committet hat, erkennt Minimap nicht; sie stehen im Patch wie im Fenster.
  - **Haupt-Teil von Git:** Weil er jetzt Handler trägt, darf ihn nach der Regel „Kein Gesicht am Tor vorbei“ nur die Liste der Haupt-Teile holen. Die privaten Adapter gehen darum verschlossen (`SealedGit`) durch den Zusammenbau und werden erst in `mainPlugins` gebunden. Die Regel ist unverändert.
  - **Dauer:** Ein Baum mit 20.000 Dateien (`git.inspect`, Art `tree`) brauchte für einen Agenten auf dem ausgelasteten Rechner rund 17 Sekunden, weil jeder Name einzeln geprüft wird; die CLI wartet 30. Die Liste ist vorher auf eine Million Zeichen gekürzt. Für den Besitzer entfällt die Prüfung.
  - **Nicht geprüft:** Die Tests mit echtem Git (`git-reading.real-git`, `explore.real-git`) brauchen Git 2.45; hier liegt 2.43. Sie liefen grün mit einer Hülle um `git`, die nur `--no-lazy-fetch` weglässt. E2E, macOS, Windows und die laufende App sind nicht geprüft.
- 2026-12-26 (Frage 1, zu bestätigen): Die Erweiterung Git bekommt das Glied `agentGate`, eingetragen mit Grund in `tests/lint/core-glieder-erlaubt.ts`. Ohne es kann ihre Route nicht durch das Tor fragen, wie das erste Kriterium es verlangt. **Empfehlung:** so lassen; git/12 bis git/21 brauchen dasselbe. Die Alternative, das Tor allen Kern-Erweiterungen über den Host zu geben, öffnete mehr.
- 2026-12-26 (Frage 2, zu bestätigen): Ist die Umgebung nur ein Unterordner des Repositorys, zeigt die Git-Leiste das ganze Repository. Ein anderer als der Besitzer bekommt nur Dateien seiner Umgebung, denn seine Stufe gilt für diesen Ordner; Commits, Branches und Stashes nennt Git weiter für das ganze Repository. Fenster und CLI antworten in diesem Fall verschieden. **Empfehlung:** so lassen.
- 2026-12-26 (Frage 3, zu bestätigen): `git.watch-requirement` ist nach `core.status` und dem Katalog die dritte Art Operation für das ganze Profil (E80), damit die Startseite die Git-Installation weiter zeigt. **Empfehlung:** so lassen; ohne Umgebung nennt sie nur die Installation.
- 2026-12-26 (unabhängige Prüfung, drei Befunde, alle bestätigt und behoben):
  - **Worktree ohne feststehenden Hauptordner:** Bei getrenntem Git-Ordner, nacktem Repository und Submodul hielt die Sicht den Worktree für den Hauptordner und ließ den Datenordner durch. Jetzt gibt es dort für jeden außer dem Besitzer keine Sicht (`outside-scope`). `git worktree list` hilft nicht: Es nennt bei getrenntem Git-Ordner nur diesen als Hauptordner. Der Haupt-Checkout selbst bleibt lesbar.
  - **Teilbaum statt Commit:** `git.inspect` (`tree`, `file`) und `git.compare` nehmen nur noch Hashes, die einen Commit nennen, auch über ein Tag auf einen Baum. `git.inspect` antwortet sonst `git-failed`, wie schon bei einem unbekannten Commit, `git.compare` mit `not-found`. `git.show-commit`, `git.diff`, `git.stash-files` und `blame` gaben zu Teilbaum und Datei schon vorher nichts her; das hält jetzt ein Test fest.
  - **Autor mit Klammer:** Die früheren Namen in `blame` kommen aus `git blame --porcelain`. Zeilen, deren Kopf mit `(` beginnt, nur zu überspringen, hätte eine frühere Datei wie `(x)/a.txt` verschwiegen. Ein anderer als der Besitzer startet dafür einen zweiten `blame`.
  - **Grenze:** Heißt der getrennte Git-Ordner selbst `.git` (`git init --separate-git-dir /x/.git`), sieht er für einen Worktree aus wie der eines gewöhnlichen Repositorys in `/x`; Git hinterlegt den wirklichen Hauptordner nirgends. Dort bleibt der Ort im Hauptordner ungefragt.
- 2026-12-26 (Frage 4, zu bestätigen): In einem Worktree eines nackten Repositorys liest ein Agent damit über `git.*` gar nichts, obwohl es dort keinen Hauptordner gibt. **Empfehlung:** so lassen. Der Datenordner könnte in einem anderen Worktree liegen; öffnen ließe es sich nur, wenn die Regel den Ort in jedem Worktree prüfte.
- 2026-12-26, **Entscheidung des Nutzers** zu Frage 1 (E323): Die Einträge in `core-glieder-erlaubt.ts` sind erlaubt, nur diese.
- 2026-12-27, Prüfung der Leitung (78a4c3ecec), wichtiger Befund behoben: `git.diff` mit `kind: 'untracked'` gab mit „Sehen“ jede Datei im Ordner heraus, auch `.git/config` mit Zugangsdaten.
  - Für jeden außer dem Besitzer muss `git status` die Datei als neu nennen, sonst `not-found`. Einen Pfad in den Git-Ordner weist schon das Schema ab.
  - Beim Nachsehen an den übrigen Operationen mit Pfad: `git.inspect` mit `working` folgte einem Verweis im Ordner bis in den Git-Ordner (`verweis/config`). Auch das ist für andere zu, unter Windows ebenso für kurze Namen (`GIT~1`, nur gelesen). Die übrigen lesen nur, was Git selbst als geändert oder in einem Commit nennt; `git.show-worktree-file` gibt keinen Inhalt.
  - Offen, von der Leitung vermerkt: `git.inspect` mit `working` liest weiter jede andere Datei des Ordners, auch eine ignorierte `.env`. Kein Ticket sagt, ob „Sehen“ das umfassen soll. **Empfehlung:** so lassen, solange „Sehen“ auch sonst Dateien des Projekts liest; `explorer`-Operationen (dateien/93 bis 97) sollten es einheitlich entscheiden.
- 2026-12-27, **Entscheidung des Nutzers** (E330) zur offenen Frage oben: Von Git ignorierte Dateien wie `.env` bleiben mit „Sehen“ über `git.inspect` mit `working` lesbar. Dort sperrt dieses Ticket nichts; `docs/breaking-changes.md` nennt es. Für Dateien mit Zugangsdaten kommt die Liste aus E331 mit agenten-zugriff/73.
- 2026-12-27, Nachprüfung (369016128f), drei Befunde behoben:
  - **Git-Ordner mit anderem Namen:** Der Git-Ordner des Checkouts und der gemeinsame sind für jeden außer dem Besitzer in jeder Liste, jedem Patch und jeder Frage mit Pfad zu (`outside-scope`), gleich wie sie heißen (`src/main/git/git-folders.ts`). Beim Lesen der Arbeitskopie zählt dazu jeder Ordner mit `HEAD`, `objects` und `refs`, also auch ein fremdes nacktes Repository im Projekt (`not-found`). `git.diff` als neu auf `.git/config` sagt am Dienst jetzt `outside-scope` statt `unknown`; die Erwartung im Test ist nachgezogen, das Schema weist den Pfad weiter vorher ab.
  - **Prüfen und Lesen in einem Griff:** `git.inspect` mit `working` und `git.diff` als neu lesen durch dieselbe Tür wie den Datenordner; gefragt wird am geöffneten Ordner. Dort zählt jetzt auch, ob der wirkliche Ort noch in der Umgebung liegt: Ist sie ein Unterordner, führt ein Verweis darin nicht mehr in den Rest des Repositorys. Der Test tauscht einen Ordner nach jeder einzelnen Frage gegen einen Verweis und zurück.
  - **20.000 neue Dateien:** Der Datenordner wird einmal je Ordner gefragt (`closedInRepositoryFolder`), nur Verweise einzeln. Einmal gemessen, `git.working-state` für einen Agenten am Dienst, 200 Ordner: vorher 27,0 s, nachher 0,2 s; alle in einem Ordner nachher 0,14 s; Besitzer unter 0,1 s.
  - **Grenzen:** Von einem fremden nackten Repository im Projekt nennen Listen weiter die Namen, und hat jemand seine Dateien vorgemerkt oder committet, zeigt Git sie im Patch. Ein harter Link oder ein zweiter Einhängepunkt auf `config` ist eine gewöhnliche Datei, ebenso Zugangsdaten außerhalb des Git-Ordners (`.git-credentials`, eine über `include` geholte Datei). Liegt die Umgebung selbst in einem Git-Ordner, bleibt lesbar, was darunter liegt, sofern dort kein eigener Git-Ordner beginnt. Liegt jede neue Datei in einem eigenen Ordner oder ist sie ein Verweis, fragt die Sicht weiter so oft wie Ordner und Verweise. macOS und Windows halten den Ordner nicht offen, sondern vergleichen den Griff vor dem Lesen (`door.ts`).
  - **Nicht geprüft:** macOS, Windows, E2E und die laufende App; echtes Git nur in 2.43 mit der Hülle.
- 2026-12-27, zweite Nachprüfung, ein Befund bestätigt und behoben: Die Sperre der Git-Ordner fiel offen aus, wenn jemand während der Frage den Git-Ordner selbst (`.bare`) gegen einen Verweis tauschte. Der frühere Beleg zu Kriterium 4 galt nur für den Tausch eines gewöhnlichen Ordners.
  - **Behoben:** Die bekannten Git-Ordner und die Wurzel stehen jetzt vor dem Öffnen fest, mit Kennung und beiden Pfaden, dem genannten und dem wirklichen. `HEAD`, `objects` und `refs` prüft `closedIn` ab dem geöffneten Ordner aufwärts, nicht mehr über den neu aufgelösten Pfad (`src/main/git/git-folders.ts`).
  - **Nachbarstellen:** Ebenso undicht waren ein fremdes nacktes Repository im Projekt, ein Unterordner des Git-Ordners und, durch die Tür von macOS und Windows, ein Verweis aus dem Projekt hinaus, dessen Ziel getauscht wird; alle behoben. Die Regel des Datenordners vergleicht schon Kennungen, die für den Lauf feststehen; dort war nichts zu ändern.
  - **Test:** `git-folders.platform.test.ts` tauscht hin und zurück nach jedem Paar von Fragen, auf den drei Lesewegen und durch die nachgestellte Tür von macOS und Windows. Mit dem alten Stand von `git-folders.ts` scheitern 12 der 35 Fälle.
  - **Grenze:** macOS und Windows halten den Ordner nicht offen. Ein fremder Git-Ordner, der genau während der Frage nach `HEAD`, `objects` und `refs` weg- und danach zurückgetauscht wird, bleibt dort unerkannt; die Git-Ordner des Checkouts selbst sind auch dort zu. Auf den beiden Systemen selbst ist nichts gelaufen.
- 2026-12-27, Nacharbeit: Ob ein Ordner beim Lesen wie ein Git-Ordner aussieht, unterschied bisher nicht zwischen „fehlt“ und „nicht feststellbar“; beides öffnete ihn.
  - **Behoben:** `GitFiles.sureKind` trennt beides. Offen ist ein Ordner nur, wenn `HEAD`, `objects` oder `refs` darin sicher fehlt oder sicher etwas anderes ist (`src/main/git/git-folders.ts`). Zu ist damit auch ein nacktes Repository, dessen `HEAD` als Verweis auf einen Branch ohne Commit zeigt; Git nimmt das an. Dieselbe Schwäche hatte die Kennung der Ordner darüber: Lässt sich eine nicht lesen, ist der Pfad zu.
  - **Test:** `git-folders.platform.test.ts` mit sechs Fällen, die ohne die Behebung scheitern; `git-files.platform.test.ts` zu den Antworten des Adapters.
  - **Grenze, auch unter Linux:** Nimmt jemand einem fremden nackten Repository genau während der Frage `HEAD` oder `objects` weg, fehlt es für die Frage sicher, und eine Datei daraus kann lesbar sein. Die Git-Ordner des Checkouts selbst sind davon nicht betroffen, sie sind an Kennung und Pfad bekannt.
