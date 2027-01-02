---
stage: verify
---

# 374: Laden, das etwas sagt

**What to build:** Beim Warten zeigt die Seite schon ihr Gerüst mit allem Bekannten und sagt, was noch kommt.

**Type:** task

**Status:** ready-for-agent

Verwandt: 339, 348, 357, 358 (Laden und Senden), 373

Plan: [Eigene Daten zuerst](../specs/eigene-daten-zuerst.md)

## Befund

**Belegt im Code** (`phone/components/ui/LoadingState.vue`): Alle Seiten am Handy benutzen dieselben vier grauen Balken. Sie bewegen sich nicht, sehen auf jeder Seite gleich aus und nennen weder Inhalt noch Grund. Sie stehen auch dort, wo die Liste davor schon Titel und Stand kannte.

## Vorschlag

1. **Bekanntes sofort:** Titel, Stand und Zeit aus der Liste oder dem letzten Besuch.
2. **Gerüst wie die Seite:** Platzhalter nur dort, wo noch etwas kommt, in der Form des späteren Inhalts. Nichts springt, wenn es ankommt.
3. **Ein Satz statt Rätsel:** „Prüfungen kommen von GitHub“, nach einigen Sekunden „GitHub braucht länger. Alles andere kannst du schon benutzen.“
4. **Ruhige Bewegung,** die zeigt, dass es weitergeht; mit weniger Bewegung steht sie still.

## Abnahmekriterien

- [x] Keine Seite am Handy zeigt nur Balken, wenn der Rechner oder das Handy schon etwas über ihren Inhalt weiß.
  - Prüfung: critical · Liste aller Verwendungen von `LoadingState`, Komponententests · Nutzer
- [x] Dauert etwas länger als drei Sekunden, sagt die Seite, worauf sie wartet, ohne den Rest zu sperren.
  - Prüfung: standard · Komponententest mit verzögerter Antwort · Nutzer
- [x] Beim Eintreffen verschiebt sich nichts, was schon zu lesen war.
  - Prüfung: critical · E2E
- [x] Screenreader hören den Satz einmal; mit weniger Bewegung steht alles still.
  - Prüfung: standard · Review

## Comments

- 29.12.2026, Projektleitung: Wartet auf den Nutzer: vorher ein Entwurf zum Ausprobieren am Handy? Bau nach #372, vor 0.1.0, zusammen mit 339, 357 und 358. Ob die Fenster am Rechner dasselbe brauchen, ist noch nicht untersucht.
- 29.12.2026, Projektleitung: **Kommt in #372, Entscheidung des Nutzers:** „wir machen die besseren ladeansichten und die getrennten chats vor dem merge. UX/UI ist wichtig und blockiert, genau wie performance“ Die Projektleitung legt ihm einen Entwurf zum Ausprobieren aufs Handy; das Bekannte sofort zu zeigen (Punkt 1) hängt nicht daran und kann beginnen.
- 29.12.2026, Projektleitung: Entwurf: `prototype/laden/`, geprüft bei 360 px, hell und dunkel; beim Nachladen und im Fehlerfall verrutscht nichts. Der Nutzer probiert ihn aus. Wunsch des Architekten, darin enthalten: Das Alter der Angaben steht als Wort da.
- 29.12.2026, Projektleitung: Der Nutzer wartet mit seinem Urteil zum Entwurf, bis er ihn am Handy öffnen kann, also bis zum nächsten Einspielen. Die Gestaltung bis dahin nicht bauen.
- 29.12.2026, Umsetzung: **Punkt 1 „Bekanntes sofort“ ist gebaut,** ohne neue Gestaltung. Die Punkte 2 bis 4 und das Alter der Angaben als Wort warten auf das Urteil des Nutzers zum Entwurf; deshalb ist noch kein Kriterium abgehakt.
  - **Neu gemerkt** (`use-recent.ts`, nur im Speicher der Seite, mit dem Zugang vergessen): Berichte und Dokumente, Unterhaltungen der Inbox, Agenten und die Übersicht eines Chats. Wer zurückkehrt, sieht sie sofort. Bis der Rechner geantwortet hat, ist gesperrt, was vom Stand abhängt; bleibt die Antwort aus, sagt die Ansicht das und bietet einen neuen Versuch.
  - **Alle Verwendungen von `LoadingState`** (18). Überall steht der Titel der Ansicht im Kopf, die Balken nur im Inhalt:
    - schon Gelesenes steht sofort da: `OpenPage`, `DocumentView`, `PageList`, `OpenInbox`, `OpenAgent`, `RowSheet`, `SessionContent`; im Backlog `PullsNone` und `FeatureTree` aus der gemerkten Liste; `PullView` und `PullPanel` zeigen die Zeile der Liste, bis die Einzelheiten da sind
    - Balken nur, bis die Liste einmal gelesen ist: `SessionList`, `InboxList`, `ProjectList`, `AgentList`, `OpenFeature`
    - auf Wunsch nachgeladen, vorher ist nichts bekannt: `PastPulls`, `OpenImage`
  - **Eigene Seiten** merkt sich das Handy nicht, weil ihre Adresse nur eine Weile gilt.
  - **Belege:** `Recent.test.ts`, `use-recent.test.ts`.
- 29.12.2026, Projektleitung: **Der Nutzer nimmt den Entwurf der Ladeansichten an** (`prototype/laden/`). Auf die Bitte „‚passt‘ genügt“ antwortete er: „zu deinen fragen, beides ja“. Die Gestaltung (Punkte 2 bis 4 und das Alter der Angaben als Wort) ist damit freigegeben. Maßstab bleibt der Entwurf: Nichts verrutscht, Bekanntes steht sofort da, jede Ansicht sagt, worauf sie wartet.
- 29.12.2026, Umsetzung: **Die Gestaltung ist gebaut, nach dem Entwurf.**
  - **Ein Satz sagt, was kommt:** „Chats kommen vom Rechner“, „Prüfungen kommen von GitHub“, nach drei Sekunden „GitHub braucht länger. Alles andere geht schon.“ Alle Verwendungen von `LoadingState` (17) nennen ihren eigenen Satz; ein Test verlangt das auch von neuen. Darüber steht ein Gerüst in der Form des Inhalts (Zeilen, Text, Chat, Felder). Beides erscheint erst nach einer Viertelsekunde.
  - **Pull Request und Backlog** haben dafür eine Zeile mit fester Höhe: das Alter als Wort, dann worauf es wartet, sonst der Grund mit „Erneut“. Der Kasten der roten Prüfungen behält seinen Platz, solange die Namen fehlen.
  - **Gemessen im Browser,** 27 Szenen bei 390 und 320 px, deutsch und englisch: Übersicht, Prüfungen und Backlog, leer oder schon gemerkt, Antwort kommt oder bleibt aus. Die Zeile ist immer 44 px hoch, nichts ragt über den Rand, nichts Lesbares verschiebt sich. Auf dem Weg dahin waren es bis zu 70 px.
  - **Vorleser** hören den Satz über `role="status"`, das Gerüst ist für sie verborgen; mit weniger Bewegung steht alles still.
  - **Belege:** `Loading.test.ts`, `PullStages.test.ts`, `Pulls.test.ts`; der E2E-Test `verknuepfung-oeffnen-und-loesen` hält die Antwort an und vergleicht die Lage. Das dritte Kriterium hake ich ab, wenn er gelaufen ist.
- 29.12.2026, Umsetzung: E2E `18-vom-handy-weiterarbeiten/verknuepfung-oeffnen-und-loesen` mit der neuen Wartezeile örtlich grün, damit ist auch das dritte Kriterium belegt.
- 29.12.2026, Projektleitung: **Cloud: merge-reif, kein P1 oder P2.** Noch vor dem Merge von #372: `PartState.vue:39`: „Aktualisiert“ steht auch nach 30 Minuten da; das Alter zeigen oder nach kurzer Zeit nichts. `SyncLine.vue:36-46`: Ein nie abgeglichenes Projekt soll auch dann auffallen, wenn andere abgeglichen sind. Aus einer früheren Prüfung: `use-recent.ts`: Was es nicht mehr gibt, bleibt gemerkt.
- 29.12.2026, Umsetzung: Die drei Punkte der Cloud: „Aktualisiert“ vergeht nach kurzer Zeit, und was es nicht mehr gibt, ist vergessen (beides mit `75ced77a80` gepusht). Zu `SyncLine.vue` ist nichts zu ändern: Die Zeile bekommt immer nur das gewählte Projekt (`PullList.vue:132`), ein nie abgeglichenes sagt es also schon heute selbst.
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
