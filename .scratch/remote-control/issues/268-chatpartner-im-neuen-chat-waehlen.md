# 268: Im neuen Chat den Agenten wählen

**What to build:** Wer außerhalb eines Chats schreibt, wählt im Eingabefeld, mit welchem Agenten der neue Chat beginnt. Voreingestellt ist Minimap; die Voreinstellung lässt sich in den Einstellungen ändern.

**Type:** task

**Status:** needs-triage

Meldung: FB-078 · Verwandt: 52 (Eingabefeld auf jeder Seite), 45 (Vorgaben für neue Chats), 81 (Agenten am Handy), 269 (laufende Session ansprechen), agents-actors-and-personas/71 (mitgelieferter Agent), 57 (Profilchat)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Wenn ich einen neuen chat starten möchte, brauche ich im composer die auswahl für meinen chatpartner, welcher einer der installierten agents ist. Der default ist minimap, der default agent kann in den settings eingestellt werden.“

**Nutzen:** Der Nutzer spricht gleich den passenden Agenten an, statt ihm die Rolle im Text zu erklären.

## Befund

**Belegt** (nur gelesen):

- Das Eingabefeld für neue Chats (`SessionStart.vue`) kennt Projekt, Ordner, Rechte, Modell und Aufwand, aber keinen Agenten. Auch der Auftrag an den Rechner (`remoteStart`) hat kein Feld dafür.
- In der Inbox gibt es die Auswahl schon (`ContactChoice.vue`). Ihre Liste (`contactsOf`) enthält die eingeschalteten Agenten und Postfächer des Projekts und den mitgelieferten Agenten „Minimap“. Eine Nachricht dort beginnt aber eine Unterhaltung der Inbox, keine Session.
- Die Vorgaben für neue Chats liegen je Gerät in `defaults-store.ts` und stehen in den Einstellungen (`StartDefaults.vue`).
- Sessions ohne eigenen Agenten laufen am Rechner schon unter der Kennung `minimap` (`SESSION_AGENT_ID`).

**Folgerung:** Auswahl und Voreinstellung sind klein. Neu ist am Rechner, eine Session mit Rolle, Modell und Rechten eines Agenten zu beginnen.

## Vorschlag

„Minimap“ beginnt einen Chat wie heute. Ein anderer Agent bringt seine Rolle, seinen Anbieter, sein Modell und seine Rechte aus seinem Profil mit. So ändert sich für die Voreinstellung nichts, und die Auswahl lässt sich zuerst bauen.

## Abnahmekriterien

- [ ] Beim Schreiben außerhalb eines Chats steht im Eingabefeld der Name des Agenten. Ein Tipp öffnet die Auswahl, auf jeder Seite mit diesem Feld.
  - Prüfung: standard · Komponententest je Seite
- [ ] Zur Wahl stehen Minimap und die Agenten des gewählten Projekts, die Aufträge ausführen dürfen. Postfächer fehlen. Ein Agent, der gerade nicht geht, nennt den Grund.
  - Prüfung: standard · Komponententest
- [ ] Ohne eigene Wahl ist es Minimap, und der Chat beginnt genau wie heute.
  - Prüfung: critical · Test am Hauptprozess: gleicher Start wie bisher
- [ ] In den Einstellungen lässt sich die Voreinstellung ändern; sie gilt je Gerät wie die übrigen. Gibt es den Agenten im gewählten Projekt nicht, gilt dort Minimap, und das Feld zeigt es.
  - Prüfung: standard · Komponententest
- [ ] Der Chat mit einem anderen Agenten beginnt mit dessen Rolle, Anbieter, Modell und Rechten. Das Eingabefeld zeigt sie vor dem Senden.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Kein Agent bekommt durch die Wahl mehr Rechte, als sein Profil und das Gerät erlauben. Eine noch nicht freigegebene Fassung beginnt nichts und führt zur Freigabe.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Übersicht und Kopf des Chats nennen den Agenten, wenn es nicht Minimap ist.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahmen: „Installierte Agents“ sind die Agenten des Projekts samt dem mitgelieferten Minimap, nicht Anbieter wie Claude. Der neue Chat ist eine Session, keine Unterhaltung der Inbox.
- 27.12.2026, Projektleitung: Bleibt hier und wartet. Eine Auswahl, die noch keinen Agenten starten kann, nützt nichts; der Start mit der Rolle eines Agenten gehört ins Epic „Minimap Agenten“ (#395). Sobald es diesen Weg am Rechner gibt, kommt hier die Bedienung am Handy dazu.
- 27.12.2026, Entscheidung des Nutzers: Ein anderer Agent als Minimap beginnt einen normalen Chat, in dem er mit seiner Rolle arbeitet, keine Unterhaltung der Inbox.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers an #395 weitergegeben (Kommentar dort).
- 28.12.2026, Feedback: FB-134: Die Auswahl steht als Erstes in der ersten Zeile des aktiven Eingabefelds (351), im offenen Chat nur als Anzeige.
