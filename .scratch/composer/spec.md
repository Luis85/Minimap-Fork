---
title: "Composer"
description: "Die Eingabe, mit der man einem Agenten einen Auftrag gibt, und der Verlauf seiner Antworten darüber, in der Agenten-Session und in der Inbox."
epic: "agentic-development"
---

# Composer

Seit dem 18. Dezember 2026 ein eigener Bereich im Epic „User Interface“. Er bündelt, was vorher in [Native Agenten-Sessions](../native-agent-sessions/spec.md), [Agents, Actors und Personas](../agents-actors-and-personas/spec.md) und der [Agent Inbox](../agent-inbox/spec.md) verteilt lag. Die verschobenen Tickets nennen unter **Früher:** ihre alte Nummer.

## Umfang

Der Composer ist das Gespräch mit einem Agenten aus Sicht dessen, der schreibt:

- **Eingabe:** Entwurf, Senden und Unterbrechen, Modell, Aufwand und Profil für den nächsten Auftrag, Bezüge (`@` für Dateien, `/` für Skills, **+**, Drag-and-drop), Zitate und Antwortbezug, Warteschlange und Lenken während eines Laufs, Planmodus.
- **Antwort:** der Verlauf über der Eingabe mit gestreamtem Text, kompaktem Werkzeuggeschehen, Rückfragen und Freigaben, Status als Wort und dem Sprung zur neuesten Nachricht.
- **Orte:** die native Agenten-Session im Session-Feld ([NativeChat.vue](../../src/renderer/src/components/sessions/NativeChat.vue) mit [NativeComposer.vue](../../src/renderer/src/components/sessions/NativeComposer.vue) und [NativeTranscript.vue](../../src/renderer/src/components/sessions/NativeTranscript.vue)) und der Chat der Inbox ([InboxReadingPane.vue](../../src/renderer/src/components/agent-inbox/InboxReadingPane.vue) mit [InboxComposer.vue](../../src/renderer/src/components/agent-inbox/InboxComposer.vue)).

Nicht hier: Anbieter-Adapter, Laufeigentum und Freigaben im Hauptprozess (Native Agenten-Sessions), Profile und Vorlagenverwaltung der Agents (Agents, Actors und Personas), Zustellung von Inbox-Nachrichten (Agent Inbox).

## Entscheidungen

1. **Die Antwort gehört zum Composer** (18. Dezember 2026): Eingabe und Verlauf der Antworten darüber sind ein Feature. Darum steht der Chat der nativen Session ([01](issues/01-nativen-chat-im-session-feld-anzeigen.md)) hier und nicht nur die Eingabe.
2. **Kernthemen ziehen um, Berührungen bleiben verlinkt** (18. Dezember 2026): Tickets, deren Gegenstand der Composer ist, stehen in diesem Bereich. Tickets, die ihn nur berühren, bleiben in ihrem Bereich und sind unten verlinkt.
3. **Ein Composer und ein Verlauf für Rechner und Handy** (2. Januar 2027): dieselben Komponenten, gesteuert nach Gerät, Ort und Umfeld. Das Plus ist das Menü für den Kontext, mit Projektsuche und Schnellaktionen. Richtung vom Nutzer am Entwurf angenommen ([Plan](specs/ein-composer.md)).
4. **Nachfragen ist die Vorgabe** (2. Januar 2027): „Bei Unklarem nachfragen“ ist an und lässt sich im Menü abschalten. Der Satz geht mit der ersten Nachricht eines Chats hinaus und danach nur, wenn der Nutzer es ändert.
5. **Einfache Wörter statt Fachwörter** (2. Januar 2027): überall in der App und im Glossar, zuerst „Platz schaffen“ statt „Verdichten“ ([11](issues/11-einfache-woerter.md)).
6. **Kein „Pull Request“ in der Oberfläche** (2. Januar 2027): Das Wort steht nur noch dort, wo es um GitHub selbst geht. Es heißt „Lieferung“ ([11](issues/11-einfache-woerter.md)).
7. **Was am Chat hängt, hat ein eigenes Feld** (2. Januar 2027): Ein Zähler öffnet direkt über sich genau seine Art und bleibt markiert. Das Plus ist nur dafür da, etwas mitzugeben.
8. **Entscheidungen und Clickdummys gehören in den gemeinsamen Chat** (2. Januar 2027): als Karten im Verlauf, mit dem Composer als einzigem Schreibfeld, am Rechner und am Handy.
9. **Am Handy schließt das Schreiben ein offenes Feld der Reihe** (Nutzer, 2. Januar 2027), weil es dort den Verlauf verdeckt. Am Rechner bleibt es offen.
10. **Schnellaktionen füllen nur das Feld** (Nutzer, 2. Januar 2027); senden muss der Nutzer selbst. Die heutigen in der rechten Seitenleiste, die sofort senden, gleichen sich an. Daumen und „Bring mich auf Stand“ senden weiter sofort.
11. **„Skill“ behält seinen Namen** (Nutzer, 2. Januar 2027): Anbieter, Dateien und Hilfen im Netz sagen es auch so. Die Ausnahme von Entscheidung 5.
12. **Ein Auftrag ändert keine Rechte** (Nutzer, 2. Januar 2027): „Etwas bauen“ bleibt bei „Nur lesen“. Der Hinweis „Der Agent darf nur lesen“ trägt den Knopf „Mit Freigabe ändern“.

## Pläne

- [Ein Composer, ein Verlauf](specs/ein-composer.md): eine Komponente für Rechner und Handy, mit Kontextmenü am Plus (Tickets 05 bis 13). Richtung angenommen.

## Clickdummy

[Aktueller Stand](prototype/aktueller-stand/README.md): der echte Chat einer Agenten-Session und der echte Chat der Inbox mit Beispieldaten, auf der Clickdummy-Werkbank ([04](issues/04-clickdummy-aktueller-stand.md)).

## Tickets

[issues/](issues/)

- [01 · Nativen Chat im Session-Feld anzeigen](issues/01-nativen-chat-im-session-feld-anzeigen.md) (früher native-agent-sessions/06)
- [02 · Dateien, Zeilen und Skills als Auftragskontext übergeben](issues/02-dateien-zeilen-und-skills-als-auftragskontext-uebergeben.md) (früher native-agent-sessions/11)
- [03 · Profil-Composer und Standardaufgaben gegen die native Session prüfen](issues/03-profil-composer.md) (früher agents-actors-and-personas/57)
- [04 · Clickdummy des aktuellen Stands](issues/04-clickdummy-aktueller-stand.md)
- [05 · Entwurf: Ein Composer, ein Verlauf](issues/05-entwurf-ein-composer-ein-verlauf.md)
- [06 · Ein Composer nach Gerät, Ort und Umfeld](issues/06-ein-composer-nach-geraet-ort-und-umfeld.md)
- [07 · Kontextmenü am Plus](issues/07-kontextmenue-am-plus.md)
- [08 · Auftrag und Vorgehen](issues/08-auftrag-und-vorgehen.md)
- [09 · Ein Verlauf für beide Geräte](issues/09-ein-verlauf-fuer-beide-geraete.md)
- [10 · Kontext im Chat verwalten](issues/10-kontext-im-chat-verwalten.md)
- [11 · Einfache Wörter statt Fachwörter](issues/11-einfache-woerter.md)
- [12 · Entscheidungen im gemeinsamen Verlauf](issues/12-entscheidungen-im-gemeinsamen-verlauf.md)
- [13 · Clickdummys im Chat](issues/13-clickdummys-im-chat.md)

Verwandt, in ihrem Bereich:

- [native-agent-sessions/08 · Sessionkontext, Modell und Freigaben bedienen](../native-agent-sessions/issues/08-sessionkontext-modell-und-freigaben-bedienen.md): Modell- und Aufwandswahl im Composer, Freigabekarten im Verlauf.
- [design-studio/23 · Auftrag im Agenten-Chat zustellen](../design-studio/issues/23-zustellung-im-agenten-chat.md): Chips je Rückmeldung im Composer.
- [agent-inbox/15 · Härtung, Plattformen und Nutzerprobe](../agent-inbox/issues/15-haertung-und-nutzerprobe.md): Nutzerprobe des Inbox-Composers.
- [agents-actors-and-personas/54 · Agents und Inbox als gemeinsamen Bereich prüfen](../agents-actors-and-personas/issues/54-agents-leitstelle.md)
