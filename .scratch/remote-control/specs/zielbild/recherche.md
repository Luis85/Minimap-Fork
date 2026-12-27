# Mobile Bedienung und gemeinsames Prüfen

**Recherche vom 27.12.2026** zu [#386](https://github.com/MichaelKayos/Minimap/pull/386). Die verlinkten Stellen führen zu den Originaltexten der jeweiligen Herausgeber. Jeder Link enthält eine feste Fassung. Die folgenden Schlussfolgerungen gelten für diesen Entwurf.

- [Rahmen und Seiten](#rahmen-und-seiten)
- [Bausteine und Zustände](#bausteine-und-zustände)
- [Abläufe gemeinsam verbessern](#abläufe-gemeinsam-verbessern)
- [Wie aus einem Gespräch Projektwissen wird](#wie-aus-einem-gespräch-projektwissen-wird)
- [Vom Entwurf im PR zur App-Prüfung](#vom-entwurf-im-pr-zur-app-prüfung)
- [Gegenproben](#gegenproben)

WCAG liefert Prüfkriterien. Die W3C-Erläuterungen und ARIA-Beispiele helfen bei der Auslegung. Beispiele aus anderen Produkten zeigen mögliche Vorgehensweisen. Die sieben bestehenden Entscheidungen und die Prioritäten **Projekte**, **Frage** und **kompakt** bleiben maßgeblich. Eine Studie mit Anwendern steht aus.

## Rahmen und Seiten

### Wo bin ich?

Die [Material-Navigation](https://github.com/material-components/material-components-android/blob/3271f491bca411ef2945b1187f0dba2bb32e89d0/docs/components/BottomNavigation.md#L22-L30) gruppiert drei bis fünf gleichrangige Ziele am unteren Rand. [AndroidX empfiehlt auch bei fünf Zielen Text](https://github.com/androidx/androidx/blob/81a15b38f0c76e5c8f3c242ba72e4bcda1daaa32/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationBar.kt#L145-L152). Bei n2 (222, 232) sind die Zeichen allein sichtbar. Das spart Höhe, birgt aber ein Risiko. Ein Git-Zeichen kann man für den einzelnen PR halten, die Inbox für Chats.

**Folge für H1 bis E1.** Reihenfolge und Zeichen bleiben stabil. Eine ruhige Kapsel markiert den Bereich. Die Seite nennt ihren Inhalt, ein Screenreader bekommt Name, Zähler und [aktuelles Ziel](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/accessibility/aria/reference/attributes/aria-current/index.md#L14-L23). Ein `title` allein hilft beim Tippen kaum. Auf einem neuen Gerät ohne Einweisung „Arbeitsstände“ finden lassen. Den ersten Tipp beobachten.

### Was ist jetzt wichtig?

[WAI empfiehlt, das Unterscheidende voranzustellen](https://github.com/w3c/wai-website/blob/5832e3e36066f3113916b26747d4b63f0561eb4b/collections/_tips/writing.md#L72-L80). [GOV.UK bündelt zusammengehörige Fragen und trennt unabhängige Entscheidungen](https://github.com/alphagov/govuk-design-system/blob/8887eebf00765a5f545cbcd4c1166c439f7b553c/src/patterns/question-pages/index.md#L70-L96). [18F betrachtet dabei auch die beteiligten Geräte und Dienste](https://github.com/18F/methods/blob/6628c6f090ff20ad32ae81e25f2743d33e82292d/_methods/journey-mapping.md#L16-L25).

- **H1** führt mit Projektnamen und wartet mit dem einzelnen Chat, bis ein Projekt oder der Wiedereinstieg gewählt ist.
- **C1** zeigt die aktuelle Frage vollständig. Auch wer nur lesen darf, braucht den Inhalt. Aktivität und Messwerte gehören in die Angaben zum Chat (133, 237, 242, 261).
- **B1** fasst mehrere PRs als einen Arbeitsstand zusammen. Die Aktivitäten bleiben am jeweiligen PR. In UC12 muss klar werden, welcher der drei PRs eine Entscheidung braucht.
- **C3 und I2** trennen Antwort, Reichweite und mögliche Folgen. Eine kleine Anzeige ohne erklärendes Wort reicht bei einer Entscheidung nicht aus.

### Wohin führt „Zurück“?

[GOV.UK beschreibt den Rückweg zur vorherigen Seite in ihrem vorherigen Zustand](https://github.com/alphagov/govuk-design-system/blob/8887eebf00765a5f545cbcd4c1166c439f7b553c/src/components/back-link/index.md#L32-L40). [WCAG 3.3.7](https://github.com/w3c/wcag/blob/d319a6c62f7fd585e4bbbf549f07a15bdeadcd71/understanding/22/redundant-entry.html#L28-L42) behandelt erneut abgefragte Eingaben im selben Vorgang. Das Speichern der Scrollposition ist eine zusätzliche Produktentscheidung.

**Folge für UC2, UC6, UC8 und UC10.** Nach einer Verzweigung zählen Aufrufer, ausgewähltes Projekt und Objekt. Aus der Session geht es zum auslösenden Watcher, vom Pfad zurück zum Chat, vom Feedback zum begonnenen Text. Der Reiter beginnt an seiner Liste. Ein Direktlink ohne Verlauf braucht das Elternziel aus der Sitemap. Nach Entzug endet dieser Komfort, damit keine alten Inhalte zurückkehren.

## Bausteine und Zustände

### Trefffläche, Schrift und Karte

Die Vorgabe für dieses Projekt ist **44 × 44 CSS-Pixel** pro Bedienziel. Sie entspricht der Größe aus [WCAG 2.5.5, AAA](https://github.com/w3c/wcag/blob/d319a6c62f7fd585e4bbbf549f07a15bdeadcd71/understanding/21/target-size-enhanced.html#L14-L34). [2.5.8, AA](https://github.com/w3c/wcag/blob/d319a6c62f7fd585e4bbbf549f07a15bdeadcd71/understanding/22/target-size-minimum.html#L28-L42) nennt 24 × 24 mit Ausnahmen. Das kleinere Maß genügt hier nicht. Ein Symbol darf 22 px groß sein, wenn die ganze Fläche reagiert. Das gilt auch für das Plus, Abbrechen, Schließen, die sechs Ziffern und Bedienelemente der Prüfhilfe.

[Umbruch bei 320 CSS-Pixeln](https://github.com/w3c/wcag/blob/d319a6c62f7fd585e4bbbf549f07a15bdeadcd71/understanding/21/reflow.html#L24-L55) schützt vor gleichzeitigem Lesen und seitlichem Schieben. Die Karte C2 braucht eine räumliche Fläche. Kopf, Zoom und Auswahl müssen im Rahmen bleiben. [Ziehen braucht eine einfache Alternative](https://github.com/w3c/wcag/blob/d319a6c62f7fd585e4bbbf549f07a15bdeadcd71/understanding/22/dragging-movements.html#L15-L41). Deshalb C1 auch über „Ordnen“ bedienen, in C2 Bäume durchschalten und die Auswahl zentrieren. Die [Einstellung für weniger Bewegung](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/css/reference/at-rules/@media/prefers-reduced-motion/index.md#L11-L21) gilt auch für große Schwenks und den Wechsel zwischen Schritten.

### Verlässliche Konturen

[WCAG 1.4.11](https://github.com/w3c/wcag/blob/d319a6c62f7fd585e4bbbf549f07a15bdeadcd71/understanding/21/non-text-contrast.html#L14-L47) verlangt für die zur Erkennung nötigen visuellen Merkmale 3∶1 gegen die Umgebung. Das betrifft die Kante eines sonst unsichtbaren Felds und den Fokusring. Eine reine Gruppierungslinie darf leiser bleiben. [Information braucht zusätzlich zur Farbe ein weiteres Merkmal](https://github.com/w3c/wcag/blob/d319a6c62f7fd585e4bbbf549f07a15bdeadcd71/understanding/20/use-of-color.html#L14-L41). „Unbestätigt“, „frei“ und „braucht dich“ bleiben lesbar. Feld **a** darf eine feine Linie haben. Ihre Stärke und ihr Kontrast sind getrennt zu prüfen.

### Tastatur und Dialoge

Auf einem Handy kann die [Bildschirmtastatur den sichtbaren Bereich verkleinern](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/api/visualviewport/index.md#L10-L24). [WCAG 2.4.11](https://github.com/w3c/wcag/blob/d319a6c62f7fd585e4bbbf549f07a15bdeadcd71/understanding/22/focus-not-obscured-minimum.html#L22-L34) schützt den Fokus vor vollständiger Verdeckung. Das Ziel hier geht weiter. Feld, Cursor und zugehörige Aktion sollen erreichbar bleiben. Bei wenig Höhe scrollt der Inhalt, auch in einem Blatt mit langem Titel.

Beim Seitenwechsel hilft ein [klarer Fokus am neuen Seitenanfang](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/best-practices/accessibility.md#L47-L62). Für eine Überlagerung gilt ein anderer Ablauf. [WAI-ARIA](https://github.com/w3c/aria-practices/blob/cd214bd34a458293874367971d546c7c08c0e5d7/content/patterns/dialog-modal/dialog-modal-pattern.html#L29-L100) und [MDN zum nativen Dialog](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/html/reference/elements/dialog/index.md#L115-L122) beschreiben Fokus im Dialog, Escape und die Rückgabe des Fokus. Bleibt der Auslöser bestehen, bekommt er den Fokus zurück. Verschwindet er, folgt das nächste sinnvolle Ziel. Eine [unterbrechende Bestätigung](https://github.com/w3c/aria-practices/blob/cd214bd34a458293874367971d546c7c08c0e5d7/content/patterns/alertdialog/alertdialog-pattern.html#L23-L45) ist für eine folgenreiche Entscheidung gedacht. Eine normale Rückfrage bleibt Teil des Chats.

### Vom Code zur Freigabe

**Z1.** [W3C nennt den Fall von sechs getrennten Feldern ausdrücklich](https://github.com/w3c/wcag/blob/d319a6c62f7fd585e4bbbf549f07a15bdeadcd71/understanding/22/accessible-authentication-minimum.html#L66-L81). Der vollständige Code muss sich einfügen lassen. [`one-time-code`](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/html/reference/attributes/autocomplete/index.md#L177-L184) unterstützt das System dabei. Ein Fehlversuch nennt die verbleibenden Versuche und bringt den Fokus an den Anfang. Nach dem letzten Versuch muss erkennbar sein, wie es am Rechner weitergeht.

**C3.** Die [Dokumentation von VS Code zu Agentenfreigaben](https://github.com/microsoft/vscode-docs/blob/98fd20ed40dfda56a143a4f10fa7f244e70ad07a/docs/agents/run/approvals.md#L40-L54) trennt eine einzelne Aktion von den Rechten einer Session. Das ist ein relevantes Vergleichsbeispiel, keine Zusicherung über unterstützte Anbieter. In Entwurf C (235) erst Befehl und Ziel lesen, dann zwischen sichtbaren Antworten wählen. Die weiteste Freigabe erfordert eine Bestätigung. Beim Terminal darf eine Pfeiltaste niemals unbemerkt eine Antwort senden.

### Erst prüfen, dann freigeben

[GOV.UK empfiehlt eine prüfbare Zusammenfassung mit Korrekturweg und eindeutigem Abschluss](https://github.com/alphagov/govuk-design-system/blob/8887eebf00765a5f545cbcd4c1166c439f7b553c/src/patterns/check-answers/index.md#L46-L64). [WCAG 3.3.4](https://github.com/w3c/wcag/blob/d319a6c62f7fd585e4bbbf549f07a15bdeadcd71/understanding/20/error-prevention-legal-financial-data.html#L15-L38) bezieht sich auf bestimmte folgenreiche Vorgänge. Das Prinzip dient hier als Entwurfshilfe für C7, I3 und F2.

Der Absender muss vor dem letzten Tipp Ziel, sichtbaren Text und Reichweite kennen. Ein Abbruch erhält die Eingabe. Bei unbekanntem Ergebnis erst nachsehen, ob die Veröffentlichung ankam. Das ist ein anderer Fall als ein sicher abgelehnter Versuch. Ein Fehler benennt den Ausweg direkt am Problem. Bei mehreren fehlerhaften Eingaben kann eine [verlinkte Fehlerübersicht](https://github.com/alphagov/govuk-design-system/blob/8887eebf00765a5f545cbcd4c1166c439f7b553c/src/components/error-summary/index.md#L24-L39) ergänzen.

### Verlauf und Rückmeldung

[WAI empfiehlt kurze, konkrete Hinweise zu Fehler und Erfolg](https://github.com/w3c/wai-website/blob/5832e3e36066f3113916b26747d4b63f0561eb4b/pages/design-develop/tutorials/forms/notifications.md#L42-L55). [Statusmeldungen](https://github.com/w3c/wcag/blob/d319a6c62f7fd585e4bbbf549f07a15bdeadcd71/understanding/21/status-messages.html#L35-L58) brauchen keinen Fokuswechsel. Für neue Nachrichten in zeitlicher Folge eignet sich ein [benannter Verlauf mit `role="log"`](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/accessibility/aria/reference/roles/log_role/index.md#L14-L30). Bei UC11 muss „Unbestätigt“ an der Nachricht bleiben, bis eine Bestätigung vorliegt. Eine kurz eingeblendete Meldung allein genügt dafür nicht.

## Abläufe gemeinsam verbessern

### Freie Wahl, feste Reihenfolge im Beispiel

[GOV.UK-Aufgabenlisten](https://github.com/alphagov/govuk-design-system/blob/8887eebf00765a5f545cbcd4c1166c439f7b553c/src/components/task-list/index.md#L23-L51) und [Wiedereinstieg bei mehreren Aufgaben](https://github.com/alphagov/govuk-design-system/blob/8887eebf00765a5f545cbcd4c1166c439f7b553c/src/patterns/complete-multiple-tasks/index.md#L34-L67) helfen, unabhängige Fälle einzeln zu bearbeiten. Die zwölf Einstiege sind frei wählbar. Eine Person mit wenig Zeit kann direkt UC3 prüfen.

[USWDS empfiehlt eine Schrittanzeige für lineare Wege](https://github.com/uswds/uswds-site/blob/af13d80f071c3d897bee422f51954d9d7d156474/_components/step-indicator/guidance/when-to-use.md#L1-L2) und warnt vor ihr [bei wechselnden oder frei wählbaren Pfaden](https://github.com/uswds/uswds-site/blob/af13d80f071c3d897bee422f51954d9d7d156474/_components/step-indicator/guidance/when-to-consider-something-else.md#L1-L3). Darum zählt der Clickdummy nur die vorgegebenen Prüfaufgaben des gewählten Beispiels. Der tatsächliche Weg im Handy kann abweichen. Ein erreichter Bildschirm allein sagt nichts darüber, ob die Bedienung verständlich war.

**Innerhalb eines Beispiels** helfen [Position, Gesamtzahl und eine eigene Überschrift](https://github.com/uswds/uswds-site/blob/af13d80f071c3d897bee422f51954d9d7d156474/_components/step-indicator/guidance/usability.md#L1-L5). Die Navigation des Prüfers bleibt getrennt vom Rückweg im Handy. [WAI empfiehlt, optionale Schritte als solche zu kennzeichnen](https://github.com/w3c/wai-website/blob/5832e3e36066f3113916b26747d4b63f0561eb4b/pages/design-develop/tutorials/forms/multi-page.md#L45-L68). Ein eingeblendeter Hinweis darf die Lösung verraten, die Aufgabe allein soll es nicht.

### Beobachtung vor Lösung

[18F trennt Ziel und Entscheidungspunkte](https://github.com/18F/methods/blob/6628c6f090ff20ad32ae81e25f2743d33e82292d/_methods/task-flow-analysis.md#L16-L25) und empfiehlt im [kognitiven Durchgang](https://github.com/18F/methods/blob/6628c6f090ff20ad32ae81e25f2743d33e82292d/_methods/cognitive-walkthrough.md#L16-L23), Menschen bei der Aufgabe nicht vorzusagen, wo sie tippen sollen. Im [Gebrauchstest](https://github.com/18F/methods/blob/6628c6f090ff20ad32ae81e25f2743d33e82292d/_methods/usability-testing.md#L16-L22) und im [Beispiel für die Moderation](https://github.com/18F/methods/blob/6628c6f090ff20ad32ae81e25f2743d33e82292d/pages/archive/usability-test-script.md#L20-L30) zählt auch, was jemand erwartet hat.

1. Nur das Ziel lesen. „Du willst genau diesen Befehl einmal zulassen.“
2. Selbst ausprobieren. Bei Bedarf einen [aufklappbaren Hinweis](https://github.com/w3c/aria-practices/blob/cd214bd34a458293874367971d546c7c08c0e5d7/content/patterns/disclosure/disclosure-pattern.html#L24-L57) nutzen.
3. Das Ergebnis mit der Erwartung vergleichen. Ist klar, ob der nächste Befehl wieder fragt?
4. Urteil und Beobachtung festhalten. „Ich konnte Einmal und Session erst nach erneutem Lesen unterscheiden.“
5. Eine Änderung und eine Gegenprobe festlegen. „Geltungsdauer direkt in die Zeile schreiben. UC3 erneut ohne Hinweis prüfen.“

Die Auswahl für das Urteil behält einen [stabilen zugänglichen Namen](https://github.com/w3c/aria-practices/blob/cd214bd34a458293874367971d546c7c08c0e5d7/content/patterns/button/button-pattern.html#L29-L39). Für den Bildschirm zählt, was die App tatsächlich anzeigt. Für die Auswertung zählt, was der Prüfer ausdrücklich bewertet.

### Umsetzung im bestehenden Stack

Der [Nuxt-UI-Stepper](https://github.com/nuxt/ui/blob/e44cb12dea772aed56485c5538cb8c8c6236c463/docs/content/docs/2.components/stepper.md#L144-L162) unterstützt eine vertikale Darstellung. Für verschachtelte Wege wäre ein durchgehender Schrittbalken im Handy irreführend. Die Prüfhilfe bleibt außerhalb der Produktnavigation. [FormField](https://github.com/nuxt/ui/blob/e44cb12dea772aed56485c5538cb8c8c6236c463/docs/content/docs/2.components/form-field.md#L16-L38) verknüpft Benennung und Eingabe, [Textarea](https://github.com/nuxt/ui/blob/e44cb12dea772aed56485c5538cb8c8c6236c463/docs/content/docs/2.components/textarea.md#L29-L54) kann mit dem Text wachsen. Die begründeten Ausnahmen stehen im [Design-System](design-system.md).

### Notizen bleiben unter eigener Kontrolle

[GOV.UK warnt ausdrücklich vor personenbezogenen Informationen in öffentlichen Repositories](https://github.com/alphagov/govuk-design-system/blob/8887eebf00765a5f545cbcd4c1166c439f7b553c/src/community/share-research-findings/index.md#L25-L33). Nur erfundene Beispiele verwenden. Prüfurteile und eigene Notizen getrennt von den simulierten Projektdaten halten. Kein automatischer Versand.

[Tab-Speicher](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/api/window/sessionstorage/index.md#L11-L27) kann einen Reload überstehen. Bei lokal geöffneten Dateien oder gesperrtem Speicher gibt es [Einschränkungen](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/api/window/localstorage/index.md#L21-L36). Ein Ausfall darf die Bedienung nicht sperren. [Schreiben in die Zwischenablage](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/api/clipboard/writetext/index.md#L26-L38) kann abgelehnt werden. Dann muss sich der Text weiterhin von Hand markieren lassen.

## Wie aus einem Gespräch Projektwissen wird

### Wann entsteht der erste Knoten?

[GOV.UK zum Einstieg in einen Dienst](https://github.com/alphagov/govuk-design-system/blob/8887eebf00765a5f545cbcd4c1166c439f7b553c/src/patterns/start-using-a-service/index.md#L22-L32) empfiehlt, vor dem Start den Nutzen zu erklären und nur die nötigen Voraussetzungen aufzuzählen. Die Einrichtung nennt zuerst den Weg von der Idee zum Pull Request. Erst in der Vorschau stehen die betroffenen Dateien. Im leeren Chat führt eine Frage zum eigenen Anliegen. Eine angebotene Beispielidee lässt sich vor dem Senden bearbeiten.

**Prüfpunkt** — Das Projekt ist da, der Chat noch leer. Beim Wechsel zur Liste und wieder zurück darf weder ein leerer Knoten entstehen noch die erste Frage verloren gehen.

### Was ist entschieden und für welchen Stand gilt es?

Das [MADR-Muster für Entscheidungen](https://github.com/adr/madr/blob/0aeec91ad7d208ecc1e8244b4d8b73ee11aeb26d/template/adr-template.md#L34-L54) trennt Ergebnis, Begründung, Folgen und Prüfung. [W3C PROV zur Ableitung](https://github.com/w3c/prov/blob/aa82bd71b6bb1f7b735bf3f7f5b948fae87764f0/model/glossary.html#L27-L35) und [zur Revision](https://github.com/w3c/prov/blob/aa82bd71b6bb1f7b735bf3f7f5b948fae87764f0/model/glossary.html#L138-L141) beschreibt, wie aus einem bestehenden Gegenstand ein neuer Stand hervorgeht. Im Beispiel führt die Idee zu einem Prüfziel. Eine gewünschte Änderung bewahrt die Beobachtung zum alten Stand. Erst die Bestätigung der neuen Fassung zählt für den PR. Die Bezeichnungen dienen als Orientierung für die UX. Ein Dateiformat oder ein neuer Datenspeicher folgt daraus nicht.

**Prüfpunkt** — Nach einer Nachbesserung muss erkennbar sein, an welchem Stand der Fehler auftrat und wer den nächsten Stand bestätigt hat.

### Wie viel soll ein Agent sehen?

[VS Code unterscheidet aktuellen Kontext, Verlauf, Anweisungen und Erinnerung](https://github.com/microsoft/vscode-docs/blob/98fd20ed40dfda56a143a4f10fa7f244e70ad07a/docs/agents/concepts/context.md#L34-L42). Ein gespeichertes Gespräch allein beantwortet noch nicht, welche Information der nächste Agent tatsächlich erhält. C4 zeigt vor dem Senden jede auswählbare Angabe. Im Folgechat lässt sich die übernommene Auswahl nachlesen. Fehlt der Zugriff auf die Quelle, bleibt der Auftrag ein Entwurf.

[WAI empfiehlt bei komplexen Grafiken einen kurzen Einstieg und eine ausführliche Textalternative](https://github.com/w3c/wai-website/blob/5832e3e36066f3113916b26747d4b63f0561eb4b/pages/design-develop/tutorials/images/complex.md#L35-L49). Auf der Karte führt „Pfad lesen“ zur geordneten Folge derselben Stationen. Eine rein visuelle Kante reicht nicht, um die Herkunft zu erklären. Die Karte muss auch bei vielen Ästen zeigen, welche Auswahl der Pfad gerade beschreibt.

### Wurde die Idee umgesetzt?

GitHub dokumentiert [Schließen ohne Übernahme](https://github.com/github/docs/blob/4810584fb4e8cbac9a162cda0bdcad0b35de0dea/content/pull-requests/how-tos/merge-and-close-pull-requests/closing-a-pull-request.md#L1-L4) und [Merge in den Zielbranch](https://github.com/github/docs/blob/4810584fb4e8cbac9a162cda0bdcad0b35de0dea/content/pull-requests/how-tos/merge-and-close-pull-requests/merging-a-pull-request.md#L1-L4) getrennt. Daher bleiben der bestätigte Studio-Stand und der gemeldete PR-Ausgang getrennt sichtbar. „Ohne Merge geschlossen“ belegt für diesen PR keine Übernahme. Auch ein Merge allein belegt keine Auslieferung.

**Prüfpunkt** — Den gleichen Weg zweimal gehen, den Abschluss wechseln und im nächsten Chat erklären, welche Aussage durch den PR gedeckt ist. Bei beiden Ausgängen muss man zur ersten Idee zurückkommen.

## Produktprüfung nach dem ersten Durchgang

**Welche Spuren bleiben nach dem Aufräumen?** [GitHub Projects](https://github.com/github/docs/blob/4810584fb4e8cbac9a162cda0bdcad0b35de0dea/content/issues/planning-and-tracking-with-projects/managing-items-in-your-project/archiving-items-from-your-project.md#L18-L39) trennt den Erhalt des Zusammenhangs von der Sichtbarkeit in der laufenden Arbeit. Ein Eintrag lässt sich später wiederherstellen. Für den Gesprächsbaum in Minimap gilt die engere Entscheidung aus [248](README.md#entscheidungen). Nur im zugänglichen, geöffneten Baum darf eine archivierte Quelle lesbar bleiben. „Verlauf lesen“ und „Wiederherstellen“ sind getrennte Handlungen. Die Probe beginnt bei „Ton der Fehlermeldungen“ und endet mit der Kontrolle in einem anderen Projekt.

**Was beweist ein Merge?** Bei [geschützten Branches auf GitHub](https://github.com/github/docs/blob/4810584fb4e8cbac9a162cda0bdcad0b35de0dea/content/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches.md#L93-L96) können auch übersprungene oder neutrale Prüfungen die Bedingung für einen Merge erfüllen. Daraus lässt sich für ein bestimmtes Ticket kein erfolgreich gelaufener Test ableiten. Deshalb belegt die Antwort im Ticket den Auftrag, die Prüfungsseite das verfügbare Ergebnis und der PR die Übernahme. Beim Durchgang die drei Aussagen einzeln zeigen lassen.

**Wie lange gilt eine Vorschau?** Beim [Wechsel des Basisbranches](https://github.com/github/docs/blob/4810584fb4e8cbac9a162cda0bdcad0b35de0dea/content/pull-requests/how-tos/create-pull-requests/changing-the-base-branch-of-a-pull-request.md#L20-L21) können Commits aus dem Verlauf fallen und Kommentare ihren Bezug verlieren. Im Clickdummy lässt sich der kleinere Fall eines weiteren Commits auf derselben Basis auslösen. Vor einem erneuten Bestätigen aktualisiert C7 die Vorschau. Die Herkunft der Idee und die aktuelle Git-Basis beantworten weiterhin verschiedene Fragen.

**Wer kann eine gesperrte Seite noch lesen?** [MDN zu Tastatur und Rollbereichen](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/css/reference/properties/overflow/index.md#L383-L386) empfiehlt bei Bedarf einen fokussierbaren Bereich mit verständlichem Namen und passender Rolle. Der Fall trat in C3, I2 und E6 auf, als die letzte bedienbare Aktion wegfiel. Die Nachprüfung umfasst Fokus per Tastatur und das Rollen zur ersten Nachricht. Auf dem iPhone bleibt die Prüfung mit VoiceOver erforderlich.

Die [Produktprüfung](produktreview.md) beschreibt die Versuche und die daraus abgeleiteten Änderungen.

## Vom Entwurf im PR zur App-Prüfung

### Wo gehört der Hinweis hin?

Das [Web Annotation Data Model des W3C zum Ziel einer Markierung](https://github.com/w3c/web-annotation/blob/74992e5d3ca3ac10b3289f6c855c876cc9b024a1/model/wd2/index-respec.html#L1152-L1158) beschreibt, wie man innerhalb einer Quelle einen bestimmten Teil auswählt. Der [Zustand der Quelle](https://github.com/w3c/web-annotation/blob/74992e5d3ca3ac10b3289f6c855c876cc9b024a1/model/wd2/index-respec.html#L1637-L1645) ist davon unabhängig. Eine passende Stelle in der heutigen Fassung kann im früheren Stand etwas anderes bedeutet haben.

**Im Entwurf** identifizieren PR und Fassung den Stand. Die Stelle besteht aus Seite, optionalem Ablauf und Schritt. B9 bietet „Nur dieser Schritt“ und „Ganze Seite“. Ein Hinweis zu UC3, Schritt 2, darf nicht bereits beim ersten Erlauben des Befehls erscheinen. In der Produktfassung braucht der Schritt eine dauerhafte Kennung, damit ihn eine geänderte Reihenfolge nicht verschiebt.

### Was hat sich seit der letzten Prüfung geändert?

GitHub beschreibt das [erneute Anfordern einer Prüfung und den Umgang mit weiterführenden Vorschlägen](https://github.com/github/docs/blob/4810584fb4e8cbac9a162cda0bdcad0b35de0dea/content/pull-requests/how-tos/review-pull-requests/incorporating-feedback-in-your-pull-request.md#L49-L56). Daraus folgt für diesen Entwurf eine Entscheidung pro Fassung. Der PR zeigt, was sich geändert hat. Ein neuer Wunsch kann in einen Folgeauftrag gehen, ohne den laufenden Auftrag umzudeuten.

[Prüfungen vor dem Merge](https://github.com/github/docs/blob/4810584fb4e8cbac9a162cda0bdcad0b35de0dea/content/pull-requests/concepts/deploying-code.md#L14-L24) und der [Verlauf tatsächlicher Bereitstellungen](https://github.com/github/docs/blob/4810584fb4e8cbac9a162cda0bdcad0b35de0dea/content/repositories/viewing-activity-and-data-for-your-repository/viewing-deployment-activity-for-your-repository.md#L18-L24) beantworten verschiedene Fragen. Soweit die Bereitstellung angebunden ist, kann der PR zu dieser Information führen. Für Remote Control muss ersichtlich bleiben, welche Fassung eine Person sieht, welche Fassung zur Prüfung steht und auf welche sich die Beobachtung bezieht. Bei fehlendem Ergebnis bleibt die Prüfung offen.

### Was gehört in die Vorschau?

MDN erläutert [Einschränkungen eines eingebetteten Dokuments](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/html/reference/elements/iframe/index.md#L120-L154) und den [zugänglichen Titel eines Rahmens](https://github.com/mdn/content/blob/b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d/files/en-us/web/html/reference/elements/iframe/index.md#L239-L249). Die gebaute Einzeldatei verwendet einen Rahmen mit der eigenen Vorlage. Er darf die für den Clickdummy nötigen Skripte ausführen. Seine Bezeichnung nennt PR und Fassung. Der äußere Entwurfsauftrag übernimmt keine Chatnachricht aus dem Beispiel. Der Entwicklungsserver ist ein lokaler Sonderfall für diese vertrauenswürdige Vorlage.

**Gegenprobe** — In der Vorschau einen Chat beginnen, den Text stehen lassen und beim Bearbeiten der Seite den Auftrag lesen. Anschließend die HTML-Fassung sichern. In Auftrag und exportierter Fassung darf dieser Chattext nicht auftauchen. Die sichtbaren Änderungen müssen sich aus der gesicherten Datei wieder öffnen lassen.

## Gegenproben

- **Rahmen** — H1 öffnen. Ohne Einweisung das andere Projekt und danach den Arbeitsstand finden. Versteht man das Zeichen für Backlog?
- **Seite** — In C1 eine offene Frage finden, ohne den Chat zu öffnen. Dasselbe mit fehlendem Recht prüfen. Ist die Frage weiter lesbar?
- **Baustein** — Bei 320 px eine lange Freigabe lesen und die weiteste Berechtigung abbrechen. Ist die ursprüngliche Entscheidung weiter möglich?
- **Unterbrechung** — UC11 mit Entwurf und Datei durchspielen. Vor dem Neuladen aufzählen, was erhalten bleibt. Nach Entzug prüfen, dass kein alter Entwurf erscheint.
- **Prüfhilfe** — Zwei Schritte bearbeiten, dazwischen den Ablauf wechseln und zur Beobachtung zurückkehren. Lässt sich die betroffene Stelle eindeutig benennen?

[USWDS empfiehlt den Test von Annahmen mit echten Nutzern](https://github.com/uswds/uswds-site/blob/af13d80f071c3d897bee422f51954d9d7d156474/pages/design-principles/overview.md#L45-L49). [WAI verbindet Nutzertests mit Standards](https://github.com/w3c/wai-website/blob/5832e3e36066f3113916b26747d4b63f0561eb4b/pages/planning-policies/involving-users.md#L263-L271). Offene Gegenprobe bleibt das echte iPhone mit Eingabetastatur, VoiceOver und den Systemgesten. Die [Review](review.md) trennt solche offenen Fragen von reproduzierten Befunden.
