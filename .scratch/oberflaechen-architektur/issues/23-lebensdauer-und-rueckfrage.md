# 23: Lebensdauer und Rückfrage im Ansichts-Vertrag

**What to build:** Eine Ansicht erklärt, ob sie verdeckt montiert bleiben und ohne Neuaufbau umziehen will, beantwortet die Rückfrage für jeden ihrer Inhalte und kann „braucht dich“ melden.

**Type:** task

**Blocked by:** 22

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 12, 16, 17, 49, 103, 105, 107, 113, 119, 121, 125

**Anforderungen:** A15, A16, A21

## Abnahmekriterien

- [ ] Die Erklärung „verdeckt montiert bleiben“ ist ein Wunsch innerhalb von ADR 0049: Gezeichnet sind höchstens der vordere Tab und der zuletzt gezeigte Workspace-Tab; was heute montiert bleibt, bleibt es.
  - Prüfung: standard · Unit-Test der Regel mit drei Tabs · test
- [ ] Einmalig ist der Inhalt aus `identity`, auch über Typen hinweg: Öffnen führt zum bestehenden Feld oder Tab. Steht der Inhalt in der rechten Leiste, holt ihn das Öffnen im Arbeitsbereich dort heraus, wie heute (Entscheidung 112). Melden sich mehrere Plätze zugleich, gilt rechte Leiste vor Feld vor Kachel.
  - Prüfung: standard · Unit-Test mit zweimal demselben Inhalt, mit zwei Typen derselben Session und mit drei gleichzeitigen Plätzen; `sidebar-follow.node.test.ts` unverändert grün · test
- [ ] Ein Wechsel des Tabs fragt bei Ansichten aus dem Register nie. Ein Bereich, der noch nicht umgezogen ist, fragt dabei wie heute (Workflows, Whiteboard, Design-Studio), bis er umzieht (Entscheidung 121). Schließen fragt über `unsaved` und `leave` des Renderer-Teils, auch für einen Inhalt, den gerade niemand zeichnet.
  - Prüfung: critical · Unit-Test: Wechsel von einer Ansicht aus dem Register ohne Frage; Wechsel von einer Seite mit `guardPage` und Entwurf fragt, Abbrechen lässt Tab und Entwurf stehen; Schließen eines Tabs dahinter mit Entwurf fragt · test
- [ ] Dieselbe Rückfrage gilt beim Ersetzen einer Seite im selben Tab (mit Kenntnis des Ziels), beim Schließen des Fensters und beim Beenden. Mehrere Inhalte einer Ansicht ergeben eine Frage; das erste „bleiben“ hält alles an.
  - Prüfung: critical · Unit-Test je Anlass und mit zwei Ansichten · test
- [ ] Was der Nutzer in einer Rückfrage wählt, wirkt erst, wenn alle Antworten feststehen (Entscheidung 113). Was ein Bereich von selbst sichert, sichert er wie heute still in `leave` und fragt nur, wenn das scheitert (Entscheidung 119). Der Wechsel des Workspace ist ein eigener Anlass, auch über Zurück und Vor, ebenso das Abschalten einer Erweiterung (Entscheidung 125).
  - Prüfung: critical · Unit-Test: Verwerfen bei der ersten Ansicht, Abbrechen bei der zweiten, beide Entwürfe sind noch da; stilles Sichern gelingt ohne Frage, scheitert es, gibt es die Frage mit „Verwerfen“; `editing.node.test.ts` und `CanvasView.keys.test.ts` unverändert grün · test
- [ ] Schaltet der Nutzer eine Erweiterung ab, fragt ihre offene Canvas „Speichern, Verwerfen, Abbrechen“ wie heute; Abbrechen lässt die Erweiterung laufen (Entscheidung 125).
  - Prüfung: critical · Unit-Test je Antwort; dazu Zurück zu einem Workspace-Eintrag mit ungespeicherter Canvas · test
- [ ] Für `app.leaveRequested` gibt es genau einen Empfänger. Er fragt die alten Anmeldungen, jedes `leave` und die offenen Dateien; keine davon fällt aus.
  - Prüfung: critical · Unit-Test mit alter Anmeldung, neuer Ansicht und offener Datei zugleich: Jede hält das Fenster offen · test
- [ ] Beim Fensterschluss werden auch Ansichten ohne offenen Inhalt gefragt; eine neue Eingabe nach der Zustimmung hält das Fenster offen; `checkingLeave` und die `drafts` gehen wie heute an den Hauptprozess.
  - Prüfung: critical · Unit-Test je Fall; bestehende Tests von `editing` und `leave-guards` grün · test
- [ ] Meldet eine Ansicht „braucht dich“, zeigt der Rahmen es am Tab als Wort, in beiden Sprachen.
  - Prüfung: standard · Komponententest liest das Wort aus dem Katalog · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile und keine Eingabe eines Falls in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile oder Eingabe · manual

Ausnahmen von der Testregel: Prüft ein bestehender Test den Weg über `editing.follow`, `addLeaveCheck` oder `registerLeaveGuard` selbst (`leave-guards.node.test.ts`, `studio-leave.test.ts`, `use-canvas-sync.node.test.ts`, `work-context-drafts.node.test.ts`), trägt dieses Ticket die Zeile hier ein, und der Nutzer bestätigt sie, bevor sie sich ändert (Entscheidung 116).

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, aus Ticket 13: Die Rückfrage heißt im Vertrag `leave`. Der Typ `LeaveDecision` aus `explorer/edit-guard` zieht in den Vertrag; damit fallen die Importe von `frame/view-transitions.ts` und `stores/leave-guards.ts` ([Importe ohne klare Stufe](../research/importe-ohne-stufe.md)).
- 2026-12-25, nachgezogen mit den Entscheidungen 95 bis 110 (dritte Prüfung, Ticket 15).
- 2026-12-25, nachgezogen mit den Entscheidungen 112 bis 118 (Nachprüfung, Ticket 15).
- 2026-12-25, vor dem Bau von Stufe 1 nachgelesen: Alte und neue Wächter: Solange ein Bereich nicht umgezogen ist, fragt der Rahmen seine alten Anmeldungen (`guardPage`, `registerLeaveGuard`, `addLeaveCheck`) weiter, beim Abschalten einer Erweiterung, beim Schließen des Fensters und beim Beenden; bis zu einer anderen Entscheidung gilt das heutige Verhalten, A6. Hat ein Inhalt `leave`, fragt nur dieses. Test (critical, ungespeicherte Arbeit): ein alter und ein neuer Inhalt fragen je genau einmal, und erst nach allen Antworten wirkt eine davon; Abbrechen lässt beide unverändert.
- 2026-12-25, vor dem Bau von Stufe 1 nachgelesen: Wirft `unsaved` oder `leave` einen Fehler, gilt der Inhalt als ungespeichert, und der Rahmen schließt nicht still. Test (critical): Fehler in beiden, das Feld bleibt.
- 2026-12-25, Entscheidung 121, Antwort auf RAHMEN-ST1-1: Das dritte Kriterium ist danach gefasst. Alter Wortlaut: „Ein Wechsel des Tabs fragt nie; Schließen fragt über `unsaved` und `leave` des Renderer-Teils, auch für einen Inhalt, den gerade niemand zeichnet.“ Prüfung: „Unit-Test: Wechsel ohne Frage; Schließen eines Tabs dahinter mit Entwurf fragt“.
- 2026-12-25, Abgleich mit `main` ([Bericht](../../../docs/review/abgleich-main-rueckfrage-navigation-app-rahmen-2026-12-25.md)), Kriterien zum Abschalten und zum einen Empfänger ergänzt. Beim Bau mitnehmen:
  - Seiten zählen beim Sammeln der Abgänge mit, auch in einem Tab dahinter und unter einem Overlay; `leavingPlan` liefert heute nur Felder.
  - Ob ein Bereich „umgezogen“ ist, sagt sein `leave`, nicht die Anmeldung im Register: Ab Ticket 27 steht auch die Seite der Workflows im Register und fragt trotzdem weiter.
  - Workflows halten einen Wechsel auch auf, solange gespeichert wird (`use-workflow-library.ts`); `unsaved` schließt das ein.
  - Das Whiteboard meldet `asking` schon vor langem stillem Sichern (`whiteboard-saves.ts`), sonst fragt das System.
- 2026-12-26, gebaut auf `ad3f04894`. Kein Bereich hat `leave`; ohne eine solche Ansicht laufen alle alten Wege wie bisher.
  - **Belege je Kriterium** (Unit- und Komponententests, jede neue Prüfung an einer absichtlich verfälschten Stelle rot gesehen):
    - Lebensdauer: `frame/view-lifetime.node.test.ts` (drei Tabs). Einmaliger Inhalt: `frame/view-identity.node.test.ts`; `sidebar-follow.node.test.ts` unverändert grün.
    - Tabwechsel, Schließen, Ersetzen, Workspace, Zurück, alte und neue Wächter zugleich: `stores/view.leave.node.test.ts`. Reihenfolge und Fehler: `frame/leaving.node.test.ts`.
    - Fensterschluss und Beenden: `stores/window-leave.node.test.ts`. Abschalten: `plugins/leaving.views.node.test.ts`.
    - „braucht dich“: `components/frame/TabBar.view-attention.test.ts`, de und en.
  - **Grenze bei den Kriterien 1 und 2:** `view-lifetime.ts` und `view-identity.ts` sind Regeln, die noch keine Region ruft. In der App gelten bis 34 bis 36 weiter `mountedLayoutsOf` und `sameThing`.
  - **Vertrag:** `leave` antwortet je Inhalt mit genau einer Entscheidung; bei `window` dürfen weitere folgen, für Entwürfe ohne offenen Inhalt. `{}` heißt gesichert: Ist der Inhalt danach noch `unsaved`, bleibt alles offen. „Verwerfen“ nennt darum immer `finish` oder `drafts`.
  - **Folge der Fragen:** erst die Ansichten, dann Seitenwächter, Feldwächter und Dateien. Ein alter Wächter sichert oder verwirft teils schon mit seiner Antwort (Canvas beim Schließen, Studio, Whiteboard); darum steht er hinten. Sagt danach noch ein alter Nein, ist das wie heute geschehen.
  - **Schlange:** Fragen mehrere Wege Ansichten, wartet der zweite und sammelt dann neu. Zweimal Schließen ergibt eine Frage, zwei Fragen des Hauptprozesses auch.
  - **Beim Abschalten geändert:** Auch die alten Wächter antworten jetzt erst alle, bevor einer wirkt. Vorher war die Canvas schon verworfen, wenn die Seite danach „Abbrechen“ hörte.
  - **Abweichungen vom Entwurf:** Lehnt das Schema die Angaben ab, wird die Ansicht nicht gefragt, sonst ließe sich ein kaputter Platz nie schließen; die alten Wächter des Felds fragen weiter. Wirft `takes` oder das Schema, bleibt der Platz offen. Die Anmeldung für `app.leaveRequested` steht weiter in `editing.follow()`, der Empfänger ist `frame/window-leave.ts`. Dass `unsaved` ein `leave` braucht, prüfen Laufzeit und `define.node.test.ts`, nicht der Typ: Er bräche `ViewHost.testutil.ts`.
  - **Bestehende Tests:** keine `expect`-Zeile und keine Eingabe geändert; die vier genannten Ausnahmen brauchte es nicht.
  - **Für 27, 35, 36, 48 bis 51:** Wer `leave` einführt, streicht `guardPage` und `addLeaveCheck` im selben Commit. `registerLeaveGuard` und offene Dateien eines Felds übergeht der Rahmen selbst.
  - **Für 51:** Die Anmeldung zieht aus `editing.follow()` in den Rahmen. Eine offene Datei kann ihre Zustimmung beim Fenster wie heute nicht zurücknehmen; mit `hold.revoke()` geht es.
  - **Für 34 bis 36:** Die Regionen rufen `openingOf`, `homeOf` und `lifeOf` und prüfen sie dann in der App.
  - **Offen für den Nutzer:**
    - Wirft `leave` immer, schließt der Tab nie; es bleibt bei der Meldung. Soll es dann „Trotzdem schließen“ geben?
    - Beim Abschalten fragt eine Canvas in einem Tab dahinter wie heute nicht, eine Ansicht mit `leave` schon.
    - Mehrere Fenster beim Abschalten: Verwirft das erste und bricht das zweite ab, ist im ersten schon verworfen.
    - Der Grund aus `attention` steht nur in Name und Tooltip. Schmale Tabs (unter 200 px) zeigen wie heute Punkt und Zahl statt des Worts.
    - Nur gelesen, nicht nachgestellt: Bricht nach „Verwerfen“ einer Canvas ein späterer Schritt ab, bleibt `discard` in `use-canvas-leave.ts` gesetzt; das spätere Schließen verwürfe ohne Frage. Mit der Nachbesserung unten behoben.
- 2026-12-26, Nachbesserung nach der unabhängigen Prüfung, auf `215236c66`. Alle Befunde haben sich am Code bestätigt, keiner ist widerlegt.
  - **Regel:** Eine Antwort gilt nur dem Stand, zu dem gefragt wurde (`frame/unsaved-since.ts`). Unmittelbar vor dem Wirken wird nachgesehen: Ist etwas Ungespeichertes dazugekommen oder ein Text weitergeschrieben, bleibt alles offen. Das gilt für Ansichten, alte Feld- und Seitenwächter, offene Dateien und alte Anmeldungen, beim Schließen eines Tabs, beim Wechsel des Workspace, beim Fenster und beim Abschalten.
  - **Alte Anmeldungen (`addLeaveCheck`):** Ein zweites Argument sagt, wie sie eine spätere Eingabe bemerken (`'revokes'` oder eine Auskunft). Ohne fragt der Rahmen sie noch einmal, sobald eine Ansicht gesichert hat. Alle heutigen nennen es, damit niemand zweimal gefragt wird.
  - **Hat irgendeine Ansicht `leave`,** läuft jeder fragende Weg über `leave()`, auch wenn anfangs nur eine alte Datei ungespeichert ist. Ohne eine solche Ansicht, also heute, bleibt der alte Weg.
  - **Fenster:** `checkingLeave` geht erst hinaus, wenn der laufende Ablauf seine Rückfrage meldet. Hängt er ohne sie, fragt nach zehn Sekunden das System.
  - **Vertrag:** `drafts` verwirft nur bei `window` und mit mindestens einem Eintrag. Mit `save` wird immer nachgeprüft, auch neben `finish`.
  - **Abschalten:** Ein fester Tab mit der Seite der Erweiterung schließt, der lose Tab bleibt. Ein Fenster, in dem die Erweiterung nicht läuft, stimmt zu. Was nach der Zustimmung wieder ungespeichert ist, bleibt als Feld offen.
  - **Zurück und Vor** gelten dem Tab, in dem sie gewünscht waren.
  - **Heute schon sichtbar, nur nach einer Eingabe zwischen Antwort und Wirkung:** Wer nach „Verwerfen“ weitertippt oder weiterzeichnet, während eine andere Datei noch gesichert wird, verliert das Neue nicht mehr; der Weg bricht ab. Sonst ist nichts anders (A6).
  - **Belege:** `frame/leaving.node.test.ts`, `stores/view.leave-late.node.test.ts`, `stores/window-leave.node.test.ts`, `plugins/leaving.views.node.test.ts`, `composables/use-canvas-leave.discard.node.test.ts`, `composables/use-whiteboard-sync.node.test.ts`; für die fehlenden Tests `frame/view-lifetime.node.test.ts` und `frame/view-identity.node.test.ts`. Die neuen Prüfungen waren gegen `215236c66` oder an einer verfälschten Stelle rot.
  - **Eigener Test angepasst** (nicht auf der Basis `ad3f04894`): In `window-leave.node.test.ts` meldet die wartende Ansicht jetzt `asking()`, bevor das Fenster fragt. In `leaving.node.test.ts` entfiel `busy()`, das es nicht mehr gibt.
  - **Grenzen:**
    - Hängt ein `leave` für immer, warten alle weiteren Wege, die Ansichten fragen. Der Vertrag verlangt darum ein Ende.
    - Die Frage eines alten Seitenwächters oder von `mayLeave` kann sich einem wartenden Fenster nicht melden; dort fragt nach zehn Sekunden auch das System.
    - Nach der Zustimmung lässt sich das Abschalten nicht mehr zurücknehmen; nur das Feld bleibt offen. Eine Seite mit neuer Eingabe schließt dann trotzdem.
- 2026-12-26, mit der nachgebesserten 22 (`53df04bf7`) zusammengeführt; von Hand gelöst nur `docs/howto/neue-kern-erweiterung.md`.
  - **Derselbe Schlüssel:** `ViewHost` vergleicht Angaben seit 22 auch nach `Set`, `Map` und `Infinity`, `identityOf` und `sameHeld` noch nicht: Zwei verschiedene Inhalte galten als einer, eine Seite ging ohne Frage, und das Öffnen führte zur falschen. Jetzt rechnen alle drei mit `dataKey` (`frame/view-showing.ts`).
  - **Angaben, die keine Daten sind:** Seit 22 sind sie `invalid-params` mit Fehler; damit wäre ein solcher Platz nie mehr zu schließen gewesen. Ihr Schema nahm sie aber, also antwortet die Ansicht wie sonst über `unsaved` und `leave`.
  - **Nicht gezeichnet:** Ausgefallen und abgebaut, noch ladend, nicht ladbar oder verdeckt: Der Rahmen fragt trotzdem (`components/frame/ViewHost.leave.test.ts`). Der Vertrag sagt darum jetzt, dass ein Entwurf im Store liegt und `leave` nie in der Komponente fragt.
  - **Für 35 und 36:** Gefragt wird nach Inhalten in Tabs (`heldOf`). Was eine Ansicht mit `region="nested"` aufnimmt und was in der rechten Leiste steht, kennt der Rahmen nicht: Beim Schließen fragt er dort nicht, nur beim Fenster (`leave` ohne offenen Inhalt). Der Entwurf bleibt im Store. Vor dem ersten solchen Platz mit `leave` muss das stehen.
- 2026-12-26, zweite Nachbesserung nach zwei Gegenprüfungen, auf `dd9651a16`. Alle zwölf Befunde haben sich am Code bestätigt; R23-3 und R23B2-2 nennen dieselbe Lücke.
  - **Stand je Antwort:** Jede Antwort hält selbst fest, wozu sie gilt, in dem Moment, in dem sie fällt (`frame/leave-answers.ts`, vorher `unsaved-since.ts`). Bisher las der Rahmen den Stand erst nach allen Antworten und nahm so auch ungefragt Geschriebenes mit.
  - **„Automatisch speichern“:** Wer weitertippt, während diese oder eine andere Datei sichert, bekommt sie vor dem Gehen noch einmal gesichert. Tippt er erst nach der letzten Frage, bleibt alles offen. Ebenso schreibt eine Canvas noch einmal, in der während des Schreibens gezeichnet wird.
  - **Heutiger Weg ohne Ansicht mit `leave`:** Zurück gilt dem Tab, in dem es gewünscht war, und eine Datei, die während des Sicherns daneben aufging, geht nicht ungefragt mit. Der Wechsel des Workspace läuft immer über `leaveWithViews` und achtet damit auf eine neue Eingabe in der Seite davor.
  - **Alte Wächter nennen ihren Stand** (`{ state }`): Chat im Feld, Workflows und Design-Studio.
  - **„Verwerfen“, das ein Wächter sich mit seiner Antwort merkt,** fällt weg, wenn der Weg abbricht (`editing.onLeaveEnd`): Canvas, auch auf der Whiteboard-Seite, Chat-Entwurf, Arbeitsstände. Nach der Zustimmung des Fensters gilt es nur für dessen Ende; bleibt es wegen eines anderen Fensters offen, ist nichts verworfen.
  - **Abschalten:** Ein Feld bleibt auch dann offen, wenn ein alter Wächter etwas hält, wozu vorher niemand geantwortet hat. Ein fester Tab mit der Seite der Erweiterung bleibt wie vor diesem Ticket stehen; er schließt nur, wenn sonst im losen Tab der Entwurf einer Ansicht mit `leave` ginge. Das ersetzt den Satz „Ein fester Tab mit der Seite der Erweiterung schließt“ oben.
  - **Whiteboards:** Beginnt nach der Zustimmung ein Sichern, nimmt die Anmeldung sie zurück.
  - **Belege:** `stores/view.leave-saving.node.test.ts`, `stores/old-guards.leave.node.test.ts`, `plugins/leaving.views.node.test.ts`; je Behebung mindestens ein Fall, der gegen `dd9651a16` rot war. Zwei sah ich rot, indem ich nur die Behebung herausnahm: den Stand der Seiten von Studio und Workflows, und „Speichern“ gilt dem Text, der gesichert wird. In der echten App nicht geprüft; E2E lief nicht.
  - **Sichtbar anders** (berichtigt am 2026-12-26 nach RAHMEN23-1): Der Weg bleibt stehen, wenn zwischen Antwort und Wirkung etwas dazukommt, das er mitnähme und das sich nicht von selbst speichert, etwa eine Eingabe ohne „Automatisch speichern“; nach einem Abbruch fragt er wieder. Vorher ging das Neue verloren. Ob das so bleibt, entscheidet der Nutzer (RAHMEN23-2, ganz unten). Hier stand „nur nach einer Eingabe“; bis `d338617e6` stimmte das nicht: Auch ohne Eingabe blieb ein Tab oder das Fenster offen, wenn ein Tab währenddessen nach vorn kam und seine Datei ein neues Feld bekam, oder wenn im Chat ein wartender Auftrag abging. Das zweite ist mit der dritten, das erste mit der vierten Nachbesserung behoben.
  - **Offen für den Nutzer:**
    - `confirmLeave` in `stores/editing.ts` hat den Parameter `drafts` nur noch für `editing.parked.node.test.ts:133`; das Fenster geht über `askLeave`. Er fällt weg, wenn der Test auf den Weg über `app.leaveRequested` umziehen darf (Entscheidung 116). Den Fall über diesen Weg prüft jetzt `old-guards.leave.node.test.ts`.
    - Soll der Chat beim Schließen noch einmal still sichern, statt dass der Weg stehen bleibt? Ja, seit der dritten Nachbesserung unten: Sonst schlösse auch das Fenster nicht, was es vor diesem Ticket tat (A6).
- 2026-12-26, dritte Nachbesserung nach Gegenprüfung und Prüfung in der echten App, auf `38cd2c2d1`. Die vier Rückschritte haben sich am Code bestätigt und sind behoben. Sie hatten zwei Ursachen: Der Rahmen blieb stehen, wo er still nachsichern kann, und er hielt sich an einem Wächter fest, der den Weg nichts mehr angeht.
  - **Nachsichern:** Was sich von selbst speichert, nennt mit seinem Stand auch den Weg dorthin (`{ state, save }`). Unmittelbar vor dem Wirken sichert der Rahmen still, was seit der Antwort dazukam (`saveLate` in `frame/leave-answers.ts`), auf jedem Weg. Das gilt für „Automatisch speichern“ und den Chat; die eigene Schleife in `stores/editing.ts` entfiel dafür. Scheitert es, bleibt alles offen.
    - Nimmt eine Session einen wartenden Auftrag an, während eine Datei sichert, schließen Tab und Fenster wieder.
    - „Wer weitertippt, während diese oder eine andere Datei sichert“ gilt jetzt auch beim Wechsel des Workspace. **Ersetzt** „Tippt er erst nach der letzten Frage, bleibt alles offen“ oben: Auch das wird gesichert, solange „Automatisch speichern“ an ist.
  - **Zwei Anlässe zugleich:** Wählt der Nutzer „Speichern“ und das Feld der Datei ist inzwischen weg oder im Tab dahinter, wird sie trotzdem gesichert, wie vor diesem Ticket. Vorher blieb das Fenster ohne Meldung offen, und eine zweite genannte Datei blieb ungesichert. Ausgenommen sind wie bisher der Wechsel des Workspace und das Abschalten.
  - **Seite vorn:** Schließt ein Tab dahinter, darf man vorn, etwa in den Workflows, weiterschreiben.
  - **Belege:** `stores/leave-meanwhile.node.test.ts`, je Fall ohne und mit einer Ansicht mit `leave`; ohne die Behebung waren 14 von 16 Fällen rot, die übrigen zwei prüfen, dass ein gescheitertes Nachsichern anhält.
  - **Eigene Tests angepasst** (nicht auf der Basis `525714110`): `window-leave.node.test.ts` („Speichern“ und das Feld hält eine andere Datei: jetzt gesichert, Fenster geht), `view.leave-saving.node.test.ts` (zwei Fälle zum Nachsichern), Form des Stands `{ state }`.
  - **In der echten App geprüft** (Stand `38cd2c2d1` gegen `525714110`, Linux unter Xvfb, eigenes Profil), also **vor** dieser Nachbesserung: Schließen von Tab und Feld, Zurück und Vor, Wechsel des Workspace, Fenster schließen, Strg+Q mit zwei Fenstern, Abschalten der Canvas aus einem zweiten Fenster; je mit Speichern, Verwerfen, Abbrechen, mit langsamer und mit scheiternder Platte. Gleich wie vorher, außer dass beim Weitertippen während des Sicherns nichts mehr verloren geht. Keine Fehler im Protokoll. Nicht geprüft: macOS und Windows, Chat im Feld, Workflows, Design-Studio und Arbeitsstände mit Entwurf; Ansichten mit `leave` gibt es noch keine.
  - **Heute schon so, nicht Teil dieses Tickets** (auf `525714110` gleich, in der App gesehen):
    - Canvas im Workspace-Tab, Knoten verschieben, sofort „Vor“, etwa 0,7 s warten, „Verwerfen“: Die Verschiebung steht trotzdem in der Datei, weil die Canvas sich weiter von selbst sichert, während gefragt wird. Ebenso beim Abschalten mit langsamer Platte. Verloren geht nichts.
    - Beginnt der Verlauf eines losen Tabs mit dem Eintrag davor, liegt der Fokus nach „Zurück“ und „Abbrechen“ auf dem Dokument statt auf dem Knopf: Der Verlauf rückt schon vor der Antwort weiter, und „Zurück“ ist während der Frage gesperrt (`TitleBar.vue`, `step()` in `stores/view-history.ts`).
    - Wer beim Beenden nach „Verwerfen“ im ersten Fenster dort weitertippt und dann im zweiten verwirft, verliert das Fenster samt neuem Text; in `markdown-drafts.json` im Profil stand er noch.
- 2026-12-26, vierte Nachbesserung nach dem Review `rahmen-23-rueckfrage.md` (Zweig `pr-369/reviews`), auf `d338617e6`: RAHMEN23-1, 3, 4, 5 und 6.
  - **RAHMEN23-1, die Antwort gilt der Datei:** `about`, `saving` und `unsaved` in `stores/editing.ts` nennen die Datei mit ihrem Pfad, nicht mehr ihren Wächter. Kommt ein Tab währenddessen nach vorn, nimmt ein neuer Wächter denselben Entwurf auf, und die Antwort gilt weiter; der Stand bleibt der Text. Geprüft:
    - Gleiche Pfade in zwei Umgebungen oder Fenstern treffen sich nie: Pfade sind relativ zur Umgebung, ein Fenster hat eine, und jedes Fenster rechnet für sich.
    - Zwei Felder mit derselben Datei gibt es nur für einen Augenblick (app-rahmen/94). Als Schlüssel einer `Map` hätte der Pfad dann einen der beiden Entwürfe verdeckt; darum ist `UnsavedState` jetzt eine Liste, und beide zählen.
    - Umbenennen: Das Feld bleibt beim alten Pfad und seinem Wächter, die neue Datei öffnet in einem eigenen Feld. Ein neuer Pfad ist eine andere Datei ohne Antwort, dann bleibt es offen.
    - Ebenso der Chat im Feld: Er nennt seinen Entwurf im Store (`source`). Baut er sich während seiner Frage neu auf und das Sichern scheitert, gilt „Verwerfen“ trotzdem, und der Text bleibt wie vorher im Store.
  - **RAHMEN23-3:** Was vorn steht und vorn bleibt, hält das Schließen eines Tabs dahinter nicht mehr auf, auch nicht das Whiteboard, das vorher still gesichert hat (`leaving-plan.ts`).
  - **RAHMEN23-4,** je Rücknahme ein Test, der sie rot macht (jede einzeln eingesetzt): Stand zum gefragten Text beim Wechsel des Workspace, für „Speichern“ und „Verwerfen“ (`view.leave-saving.node.test.ts`); zweites Argument der Workflows (`old-guards.leave.node.test.ts`); Widerruf vor der Zustimmung und werfende Anmeldung ohne Ansicht mit `leave` (`window-leave.node.test.ts`); `allowed &&` (`leave-guards.node.test.ts`); `view.page === page` (`plugins/leaving.views.node.test.ts`).
  - **RAHMEN23-5 und 6:** `neue-kern-erweiterung.md`, `erweiterungs-api.md` und der Plan nennen den heutigen Stand; Sätze an `lifeOf` und an `leave` im Vertrag, Hinweise in 34, 35 und 36.
  - **Dazu gefunden und behoben, ein Verlust:** Mit „Automatisch speichern“ galt die Antwort zu einem schon gesicherten Text weiter. Wer während des Nachsicherns eines neueren Texts zum älteren zurückkehrte, verlor diese Rücknahme (vor diesem Ticket ging dabei jede Eingabe verloren). Ein Nachsichern löst jetzt frühere Antworten zu derselben Datei ab.
  - **Zufallsprobe** mit den echten Stores und nachgebauten Feldern (zwei oder drei Dateien, Tabs und Fenster zugleich, mit und ohne „Automatisch speichern“, 20000 Abläufe): Ohne Eingabe, „Abbrechen“ und gescheitertes Sichern blieb der Weg vorher 505-mal stehen, jetzt nie. In 30 Abläufen ging, vorher wie nachher, eine Rücknahme verloren; siehe den letzten Punkt.
  - **Eigene Tests angepasst** (nicht auf der Basis `525714110`), weil eine Auskunft jetzt eine Liste statt einer `Map` ist: `window-leave.node.test.ts` (Eingabe) und `use-whiteboard-sync.node.test.ts` (`.length` statt `.size` in der `expect`-Zeile).
  - **Lokal grün:** Typen, 7262 betroffene Unit-Tests, `check:push`, `quality:change` gegen `525714110`. E2E, die echte App, macOS und Windows sind für diese Nachbesserung nicht geprüft.
  - **Grenze:** Baut sich eine Canvas während ihrer eigenen Frage neu auf und lässt sie sich nicht schreiben, bleibt der Weg nach „Verwerfen“ offen, statt zu schließen. Verloren geht nichts.
  - **Heute schon so, nicht Teil dieses Tickets:** Wer den Text auf den zuletzt gesicherten Stand zurücknimmt, während ein neuerer noch geschrieben wird, gilt als gespeichert (`dirty` in `use-edit-model.ts`). Schließt oder verdeckt er die Datei in diesem Augenblick, steht danach der neuere Text darin. Das braucht ein eigenes Ticket.
  - **Offen für den Nutzer, RAHMEN23-2:** „Automatisch speichern“ ist aus, der Nutzer wählt „Speichern“ oder „Verwerfen“ und tippt weiter, bevor der Tab schließt. Vor diesem Ticket schloss der Tab, und das Neue war weg; jetzt bleibt er ohne Meldung offen. Dasselbe gilt für Feld, Zurück und den Wechsel des Workspace; für das Fenster steht es in Kriterium 8. Empfehlung: so lassen, die Ausnahme zu A6 eintragen, ohne Hinweis. Bis zur Antwort ist daran nichts geändert.
- 2026-12-26, zu RAHMEN23-2: Der Nutzer hat entschieden, der Tab bleibt offen, ohne Hinweis (Entscheidung 139, Ausnahme von A6). So ist es gebaut.
- 2026-12-26, **unfertig, Pause.** Die Behebungen zu RAHMEN23-1 und 23-3 bis 23-7 sind gebaut und lokal geprüft. Die unabhängige Gegenprüfung brach mit der Pause ab. Bis dahin hat sie nachgestellt, auf `5257141101` genauso, wo nicht anders gesagt:
  - **Verlust, „Tab schließen“ und „Zurück“ zugleich:** `a.ts` vorn, `c.ts` mit Entwurf im Tab daneben. Tab von `a.ts` schließen, und während er sichert „Zurück“: Der Tab von `c.ts` geht mit zu, ohne Frage, auf der Platte steht der alte Text. Entwurf der Behebung: `leaveGuarded` in `frame/leaving-plan.ts` prüft unmittelbar vor dem Wirken noch einmal, ob dazugekommene Felder Ungespeichertes haben; damit blieb `c.ts` offen.
  - **Verlust, dazwischen gesichert:** Zwei Dateien nebeneinander schließen, `a.ts` ist als „EINS“ gesichert, `b.ts` schreibt noch. In `a.ts` „ZWEI“ tippen und sichern, dann wieder „EINS“: Der Weg geht zu Ende, auf der Platte steht „ZWEI“. Die Antwort „EINS“ gilt noch, obwohl inzwischen anderes geschrieben wurde. Mit dem Entwurf der Behebung (`holds` je Antwort in `frame/leave-answers.ts` und `stores/editing.ts`) steht am Ende „EINS“ auf der Platte; ohne „Automatisch speichern“ bleibt der Weg stattdessen offen. Der Entwurf ist nur an diesen Proben geprüft, nicht an Lint, Typen und den übrigen Tests.
  - **Anders als heute, ohne Verlust:** Baut sich eine Canvas neu auf, während sie sichert, und lässt sie sich nicht schreiben, bleibt der Weg nach „Verwerfen“ ohne neue Frage offen; heute geht er zu Ende.
  - Drei Schutzregeln fielen beim Zurücknehmen in den 2045 Tests nicht auf: die Prüfung des Wächters in `askGuard`, das Nichtwirken nach einem Widerruf beim Fenster und die Schlussrechnung in `leave.ts`. Ob sie nötig sind, ist offen.
  - Proben und Entwurf der Behebung: Branch `pr-357/befunde-rahmen-23-probe`, wird nie gemergt.
  - **Rest:** diese Punkte entscheiden und beheben, je mit Test; dann die Regeltests, `check:push -- --voll`, `quality:change`, Unit-Tests und die Abläufe 03, 04, 06, 12, 14, 16 und 17; danach das Review.
