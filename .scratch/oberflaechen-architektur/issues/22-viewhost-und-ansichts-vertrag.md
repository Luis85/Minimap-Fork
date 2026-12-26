---
stage: build
---

# 22: `ViewHost` und der Ansichts-Vertrag

**What to build:** Eine Region zeigt eine Ansicht nur über Typ-ID und Angaben durch `ViewHost`; Fokus, Esc, Verlauf, Name im Tab und Ansage laufen über den Vertrag.

**Type:** task

**Blocked by:** 21

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 5, 17, 49, 89, 101, 106, 109

**Anforderungen:** A8, A9, A11, A21

## Abnahmekriterien

- [ ] `ViewHost` zeigt zu Typ-ID und Angaben die Ansicht aus dem Register und lädt sie erst dann; die Angaben prüft das Schema der Ansicht.
  - Prüfung: standard · Komponententest: Lader läuft erst beim Zeigen; ungültige Angaben zeigen keine Ansicht · test
- [ ] An einer Probe-Ansicht geprüft: Fokus nach dem Zeigen, Esc, Eintrag im Verlauf, Name im Tab, Ansage. Die Ansicht importiert dafür keinen Store des Rahmens.
  - Prüfung: standard · Komponententest je Punkt · test
- [ ] Eine Ansicht darf über `ViewHost` eine andere aufnehmen; sie spricht eine andere nie direkt an, sondern löst einen Befehl aus oder gibt dem Rahmen einen Wunsch (`navigate`).
  - Prüfung: standard · Test: Ansicht in Ansicht; Probe-Ansicht ohne Import einer anderen Ansicht · test
- [ ] Eine geladene Ansicht erscheint in höchstens 100 ms, beim Zeigen und beim Umhängen (Entscheidung 89). Vor dem Umbau ist der heutige Wert gemessen; liegt er darüber, entscheidet der Nutzer, bevor weitergebaut wird.
  - Prüfung: standard · Messung in der echten App mit `npm run live`, vom Auslösen bis zum ersten gezeichneten Bild, zehn Läufe, Median, vorher und nachher auf demselben Rechner, Werte im Kommentar · manual
- [ ] Lädt eine Ansicht zum ersten Mal, zeigt die Region `LoadingNotice`, und der Fokus geht nach dem Laden an die Ansicht.
  - Prüfung: standard · Komponententest mit verzögertem Lader · test
- [ ] Das Budget des Einstiegs hält.
  - Prüfung: standard · `npm run budget` · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile und keine Eingabe eines Falls in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile oder Eingabe · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, aus dem Review zu 74 (NACHARBEIT-2): Das Terminal nimmt nach einem Dialog dem Knopf ⋯ des Rahmens (`PaneMenu.vue`) über den Klassennamen `.pane-more` den Fokus (`menuToRelease` in `terminal/terminal-focus.ts`, genutzt von Session und Shell). Weil es über das DOM geht, sieht es keine Importliste. Mit dem Ansichts-Vertrag gibt der Rahmen den Fokus selbst an die Ansicht zurück (A8), und die Stelle entfällt.
- 2026-12-25, Kriterium zur Grenze von 100 ms aus Entscheidung 89 nachgetragen (Ticket 13).
- 2026-12-25, nachgezogen mit den Entscheidungen 95 bis 110 (dritte Prüfung, Ticket 15).
- 2026-12-25, vor dem Bau von Stufe 1 nachgelesen: Fokus: Der Rahmen setzt ihn nicht bei leisem Wechsel (`quiet`), bei `activate: false`, wenn die rechte Leiste nur folgt, und nicht, wenn er schon in der Ansicht steht; bis zu einer anderen Entscheidung gilt das heutige Verhalten, A6. Test je Fall.
- 2026-12-25, vor dem Bau von Stufe 1 nachgelesen: Die Ladeanzeige erscheint wie heute bei den Seiten erst nach 300 ms (`PAGE_LOADING_DELAY_MS` in `MainPages.vue`); bis zu einer anderen Entscheidung gilt das heutige Verhalten, A6. Test: Lädt eine Ansicht schneller, steht keine Anzeige da.
- 2026-12-25, gebaut: `ViewHost.vue` und der Vertrag (`frame/view-contract.ts`). Keine Region ist umgestellt, die Probe-Ansicht steht nur im Test. Heute sichtbar ändert sich nichts; `useTabNames` fragt für Seiten zuerst das Register, in dem noch keine Ansicht steht.
  - **Abweichungen vom Bauplan:**
    - Der Platz einer Ansicht steht in einer eigenen Datei (`ViewShell.vue`), wegen der Grenze von 150 Zeilen.
    - Esc läuft über `useViewEscape` in `use-overlay-escape.ts`, damit die Liste der Fensterzuhörer nicht wächst.
    - Nach einem Dialog bekommt eine Ansicht mit `focus()` den Fokus auch vom Auslöser weg; ohne eigene Stelle bekommt ihn die Hülle nur, wenn ihn niemand hat (heutiges Verhalten, A6). Menüs zählen nicht als Dialog.
    - `place` ist beim ersten Zeichnen `undefined`.
  - **Rot-Belege:** 28 Fehler in den neuen Code gesetzt, 27 machten mindestens einen Test rot. Grün blieb nur, das Abmelden der inneren Ansicht von Esc beim Entfernen wegzulassen: Ihre Referenz ist dann leer, sie antwortet ohnehin nicht. Einen Test dafür gibt es nicht.
  - **Vorher** (`01a8a0ab3`, Median aus zehn Läufen in ms, vom Klick bis zum ersten gezeichneten Bild): Workspace → Dateien 12,3, zurück 20,7; Feature Backlog → Einstellungen 15,4, zurück 32,7; Datei im Feld 54,7 und 65,1 (ein Einzelwert 126,2); Terminal Feld → rechte Leiste 30,5, zurück 32,7; Leseansicht Feld → rechte Leiste 41,1, zurück 35,2; loser Tab → Workspace 26,2, zurück 40,8. Alle Mediane unter 100 ms.
  - **Nachher** mit einer weggeworfenen Umstellung (Einstellungen, Feature Backlog und Leseansicht über `ViewHost`), in einer App abwechselnd ohne und mit, je Seite 4 Blöcke zu 10 Läufen:

    | Fall | ohne `ViewHost`, Median (min bis max) | mit `ViewHost`, Median (min bis max) |
    | --- | --- | --- |
    | Feature Backlog → Einstellungen | 13,4 (9,8 bis 60,9) | 12,7 (9,5 bis 30,1) |
    | Einstellungen → Feature Backlog | 19,5 (14,3 bis 54,4) | 17,9 (13,5 bis 46,8) |
    | Leseansicht Feld → rechte Leiste | 39,7 (29,1 bis 66,6) | 41,2 (31,2 bis 64,8) |
    | Leseansicht rechte Leiste → Feld | 38,3 (27,4 bis 70,4) | 38,0 (30,3 bis 78,2) |

    Kein Unterschied außerhalb der Streuung. Grenzen: Entwicklungs-Build unter Xvfb auf einem geteilten Rechner (Last 2 bis 4), schon geladene Ansichten; Dateien, Terminal, linke Leiste und Tab-Wechsel sind mit `ViewHost` nicht gemessen. Jedes Folgeticket misst seine Region selbst.
  - **Budget:** `npm run budget` hält (366.091 Bytes, Richtwert 375.000). `ViewHost` ist darin noch nicht enthalten, weil ihn nichts einbindet; das zeigt erst die erste umgestellte Region.
  - **Für 24, 27, 28, 35, 36:** Die Hinweise stehen seit dem 26.12.2026 in diesen Tickets.
  - **Offen für den Nutzer:** Gilt nach einem Dialog der Auslöser oder die Ansicht? Und soll eine Seite bei `quiet` den Fokus wie heute auf die h1 bekommen?
- 2026-12-26, Nacharbeit nach dem Review (V22-1 bis V22-14):
  - **Fokus:** Steht er auf der Hülle, bekommt ihn die nächste Ansicht. Geht sie aus Menü, Dialog oder Suche heraus auf, bekommt sie ihn, nachdem das Overlay ihn seinem Auslöser zurückgab, auch wenn sie erst lädt. Schließen Dialog und Menü darin zugleich, zählt das als Ende eines Dialogs.
  - **Abweichung von heute (A6):** Geht der Nutzer beim Laden selbst woandershin, bleibt der Fokus dort; `MainPages` holt ihn heute auf die Seite.
  - **Esc:** Eine Ansicht kommt immer vor dem Rahmen dran, auch wenn ihr Platz erst später entsteht (`first` in `useWindowKey`). Nur `true` verbraucht die Taste. Werfen `focus()` oder `escape()`, gilt das als Nein und steht im Protokoll.
  - **Ausfall:** `failed` kommt je Art und Angaben einmal, auch bei gleichem Grund, und mit `undefined`, sobald er nicht mehr gilt. Ein Modul ohne `default` ist `load-failed`. Ein Fehlschlag steht einmal im Protokoll, nach dem Abbau gar nicht. Ein ausgefallener Platz trägt keinen Namen.
  - **Angaben und Art:** Gleiche Angaben als neues Objekt stoßen die Ansicht nicht an. Eine andere Art ist eine neue Instanz, auch mit derselben Komponente. `navigate` sagt `false`, wenn der gemerkte Name eine andere Ansicht zeigte.
  - **Nicht gebaut:** `aria-busy` am Platz beim Laden. Vorleser dürfen Ansagen darin zurückhalten, also auch die der Ladeanzeige (`role=status`); die Seiten haben es heute auch nicht.
  - **Für 24, 25 und 27:** Die Hinweise stehen seit dem 26.12.2026 in diesen Tickets.
  - **In der echten App geprüft** (weggeworfene Umstellung zweier Seiten, `npm run live`): Mit Strg+K aus der Suche geöffnet, geht der Fokus nach dem nativen Dialog vom Knopf „Suchen“ an die Ansicht, geladen und erst ladend. Menüs und Esc sind dort nicht geprüft, nur im Komponententest.
- 2026-12-26, Nacharbeit nach dem zweiten Review (RAHMEN22-1 bis 12, Bericht `.scratch/architecture/reviews/rahmen-22-viewhost.md` auf `origin/pr-369/reviews`):
  - **Offen für den Nutzer (RAHMEN22-2):** Lädt eine Ansicht zum ersten Mal und geht der Nutzer dabei selbst woandershin, etwa in ein Eingabefeld, bleibt der Fokus dort. Das weicht von zwei Stellen ab: von A6 (heute springt er nach dem Laden auf die Überschrift) und vom Wortlaut des Kriteriums 5 („der Fokus geht nach dem Laden an die Ansicht“). Frage: Soll es so bleiben? Dann ist es eine Ausnahme zu A6, und Kriterium 5 bekommt den Zusatz „außer der Nutzer ist inzwischen woanders“. Wenn nein, holt ihn die Ansicht wie heute. Bis dahin sind Code und Kriterium unverändert, und Kriterium 5 ist nur teilweise erfüllt.
  - **Fokus nach Dialog, Suche und Auswahl (RAHMEN22-1):** Er bleibt beim Auslöser, wie heute (A6). Das ersetzt die Abweichung „auch vom Auslöser weg“ oben. Zurück holt ihn nur eine Ansicht mit der neuen Methode `refocus()`; hat ihn niemand, gilt weiter `focus()`, sonst die Hülle. Eine eigene Methode statt einer Angabe, weil das Terminal je Fall entscheidet (`focusStep`). Die Skizze im Plan („focus … nach dem Zeigen und nach einem Dialog“) kennt `refocus` noch nicht. Wie das Terminal sein Verhalten behält, steht in Ticket 35.
  - **`quiet`:** Die zweite Frage oben, ob eine Seite den Fokus dabei auf die h1 bekommt, beantwortet Entscheidung 123: nein.
  - **Ein Teil wirft (RAHMEN22-5):** Steht die Ansicht, bleibt sie samt Entwurf, und der Fehler steht im Protokoll. Ausfallen lässt sie nur ein Fehler, bevor sie steht, oder wenn danach ihr ganzes Bild fehlt (wie das erkannt wird, steht im nächsten Eintrag). Was dabei trotzdem verloren geht, steht in den Tickets 24 und 35.
  - **Nicht zu sehen (RAHMEN22-6, 22-9):** `hidden` gilt auch für eine aufgenommene Ansicht, wenn die äußere verdeckt ist, und für eine mit `KeepAlive` weggelegte, innen wie außen. Sie lädt dann nicht und bekommt weder Fokus noch Esc.
  - **Laden, Angaben, Fokus (RAHMEN22-7, 22-8, 22-10):** Ein Lader, der gleich wirft, lädt beim nächsten Aufruf neu. Der Schlüssel der Angaben sieht auch `Set`, `Map` und `Infinity`; Funktionen und eigene Klassen darin sind jetzt `invalid-params` statt still gleich. Setzt `focus()` den Fokus und gibt nichts zurück, bleibt er dort.
  - **Rot gesehen (RAHMEN22-12):** Zu jeder Behebung einzeln zurückgenommen, 26 Rücknahmen, jede machte mindestens einen Test rot. Darunter die abgebaute Ansicht, die kein Esc mehr bekommt, `note` in `useWindowKey` und das Abmelden der inneren Ansicht, das oben noch ohne Test stand.
  - **Geänderte Erwartungen:** keine. Drei Fälle aus diesem Ticket zeigen jetzt eine Ansicht mit `refocus()`: zwei in `ViewHost.overlay.test.ts` (Dialog zugleich mit Menü, nächster Dialog offen), einer in `ViewHost.focus.test.ts` (vom Auslöser zurück); dort auch die Fälle „nach einem Menü“ und „bleibt auf dem Auslöser“, damit sie ohne ihre Regel rot würden.
  - **Hinweise (RAHMEN22-3):** in 24, 25, 27, 28, 35 und 36. Nachgelesen: Feature Backlog, Board, Workflows, Arbeitsstand und Review setzen den Fokus heute selbst; nur `MainPages.vue` gibt ihnen keinen.
  - **Messung (RAHMEN22-4):** Die Werte „Nachher“ oben sind vor beiden Nacharbeiten gemessen; die neuen stehen im nächsten Eintrag.
- 2026-12-26, Nacharbeit nach der Gegenprüfung (VH2-1 bis VH2-6) und neue Messung:
  - **Das ganze Bild fehlt (VH2-1):** Der Platz sieht nach dem Zeichnen im Dokument nach, ob noch etwas dasteht (`isBlank`), statt an der Wurzel der Ansicht. So fällt auch eine Ansicht aus Teil und `v-if`, Slot, `Suspense`, Fragment oder Funktion aus. `losesPicture` entfällt.
  - **Das Einsetzen wirft (VH2-2):** Der Platz meldet `render-failed` und baut die Ansicht ab; andere Angaben sind ein neuer Versuch. Beim Nachstellen kam mehr heraus: Zeichnete die Ansicht im Durchgang der Region mit, blieb deren Rest für immer stehen, und ihr Abbau warf (A18). Darum zeichnet sie jetzt in einem eigenen Durchgang (`ViewDrawing.vue`), im selben Bild wie vorher.
  - **Klein (VH2-4, VH2-5, VH2-6):** Entsteht ein Platz in etwas Weggelegtem, gilt er als nicht zu sehen. Ungültige Angaben mit einer Funktion darin melden sich wieder je Angaben. Zwei Regeln, die ohne Test waren, haben einen: die Ladeanzeige nach dem Aufdecken und ein `focus()`, das den Fokus nur wegnimmt.
  - **Nur Text (VH2-3):** Der Satz zum Menü in Ticket 35 ist berichtigt, die Frage dazu steht in Ticket 48.
  - **Rot gesehen:** neun Rücknahmen einzeln, jede machte mindestens einen Test rot.
  - **Geänderte Erwartungen:** ein Fall aus diesem Ticket, `view-loading.node.test.ts`, „steht sie, fehlt ihr ganzes Bild nur, wenn sie selbst warf …“ mit seinen beiden `expect` zu `losesPicture`. Er entfällt mit der Funktion; an seiner Stelle steht ein Fall zu `isBlank`, das Verhalten prüft `ViewHost.blank.test.ts`.
  - **Nachher neu gemessen (RAHMEN22-4)** auf `5df0cd150fd079e2742abd19a9a12bc7db96912e`, mit derselben weggeworfenen Umstellung, abwechselnd ohne und mit in einer App, je Seite 4 Blöcke zu 10 Läufen. Vom Klick bis zum ersten gezeichneten Bild, in ms, Last 3,7 bis 8,5 bei 4 Kernen (nach etwa 15 Minuten Warten auf Ruhe):

    | Fall | ohne `ViewHost`, Median (min bis max) | mit `ViewHost`, Median (min bis max) |
    | --- | --- | --- |
    | Feature Backlog → Einstellungen | 9,7 (6,7 bis 23,5) | 9,4 (6,7 bis 28,2) |
    | Einstellungen → Feature Backlog | 16,8 (10,6 bis 43,6) | 20,3 (11,6 bis 54,0) |
    | Leseansicht Feld → rechte Leiste | 45,7 (28,6 bis 108,1) | 50,5 (29,0 bis 124,4) |
    | Leseansicht rechte Leiste → Feld | 42,8 (24,0 bis 62,5) | 43,6 (26,4 bis 81,8) |

    Dieselbe Messung ruhiger, Last 2,5 bis 4,0, auf `24561431042bbfe4b510644411d707189be0a768`; bis zum Commit darüber zog nur die Sichtbarkeit des Platzes aus einer eigenen Datei nach `ViewHost.vue` um:

    | Fall | ohne `ViewHost`, Median (min bis max) | mit `ViewHost`, Median (min bis max) |
    | --- | --- | --- |
    | Feature Backlog → Einstellungen | 7,6 (6,1 bis 15,9) | 7,9 (6,0 bis 15,2) |
    | Einstellungen → Feature Backlog | 13,9 (10,4 bis 60,5) | 15,8 (10,7 bis 72,8) |
    | Leseansicht Feld → rechte Leiste | 26,6 (21,9 bis 55,7) | 30,1 (24,3 bis 86,2) |
    | Leseansicht rechte Leiste → Feld | 26,5 (21,2 bis 49,8) | 30,4 (22,2 bis 68,6) |

    Alle Mediane liegen deutlich unter 100 ms. Über 100 ms lagen unter Last 3 von 320 einzelnen Läufen (einer ohne, zwei mit), ruhiger keiner. Mit `ViewHost` ist der Median in sieben von acht Zeilen höher, um bis zu 5 ms; einzelne Blöcke überlappen, ein kleiner Aufschlag ist also wahrscheinlich. Grenzen wie oben: Entwicklungs-Build unter Xvfb, schon geladene Ansichten, nur Seite und Leseansicht. Die Zeilen „Nachher“ von oben sind damit überholt.
- 2026-12-26, nach der Nachprüfung (RAHMEN22-13, 22-14):
  - **Auslöser weg (RAHMEN22-13):** Verschwindet nach einem Dialog die Zeile, aus der er kam, sucht die Ansicht zuerst selbst eine Stelle, etwa die Nachbarzeile (`useRowDeparture`), wie heute. Erst wenn ihn danach niemand hat, bietet der Platz ihn an. Der neue Fall in `ViewHost.overlay.test.ts` war ohne die Zeile rot.
  - **Nur Text (RAHMEN22-14):** Der Kopf von `ViewHost.vue` und Ticket 24 nennen die Grenze beim Abbau einer Ansicht, in der das Einsetzen scheiterte.
- 2026-12-26, zu RAHMEN22-2: Der Nutzer hat entschieden, der Fokus bleibt, wo der Nutzer ihn beim Laden hingesetzt hat (Entscheidung 138, Ausnahme von A6). So ist es gebaut, am Code ändert sich nichts. Kriterium 5 gilt mit dieser Ausnahme; sein Wortlaut bleibt, wie er ist.
