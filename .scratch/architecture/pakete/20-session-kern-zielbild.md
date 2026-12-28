# Paket 20: Session-Kern nach dem Zielbild

**Entwurf des Architekten, 28. Dezember 2026.** Grundlage sind die Entscheidungen E365 bis E376. Beginnt nach sessions/79 (E375). Der ADR folgt; die Tickets schneidet die Leitung danach. „Zuerst“ unten ist sessions/102.

## Schnitt

Schnitt des Session-Kerns nach sessions/79. Vorschlag, gelesen an 8a0c4a7485, nichts ausgeführt. Der ADR folgt, sobald der Nutzer dazu Ja sagt; er hängt auch an seinen offenen Antworten.

**Zuerst, noch vor der Auslieferung von #369:** Der Eintrag im Register ist ein strictObject (src/shared/sessions/session-record.ts:13). Steht darin ein Feld oder ein Wort, das eine Fassung nicht kennt, verwirft readSessionRecords die Zeile, und grouped()/flush() in session-register.ts schreibt den Ordner ohne sie zurück. Jeder Schritt unten bringt solche Felder. Wer danach zur Fassung von #369 zurückgeht, verliert beim ersten Speichern diese Einträge. Vorschlag: unlesbare Zeilen beim Schreiben unverändert erhalten und unbekannte Felder mitführen, mit Test. Klein, aber nur wirksam, wenn schon die erste ausgelieferte Fassung es kann.

1. **Ein Prozess: always-on-agents/30.** Ersetzt den eigenen Prozess von `minimap autopilot`. Hängt an /79. Gehört vor den Session-Dienst: Eine „einzige Stelle“ gibt es erst mit einem einzigen Prozess. Daten: keine neue Form.
2. **Session-Dienst.** Anlegen, fortsetzen, benennen, schließen und anhalten an einer Stelle. Ersetzt native.open mit Start, fork, startNewSession und startDirect als eigene Wege; sie werden seine Helfer. Der Teil aus sessions/85 (Umbenennen, Schließen, Fortsetzen) gehört hierher, nicht davor. Hängt an 1. Daten: keine neue Form, aber höchstes Risiko im Verhalten (nie zwei Schreiber).
3. **Entwurf ohne Session (E367).** Zuerst ein eigener Platz für Entwürfe, dann der Composer. Ersetzt die leere Session beim Öffnen. Heute liegt der Entwurf am Eintrag des Chats (`draft` in src/main/ports/native-history.ts). Hängt an 2. Daten: Text kann verloren gehen; Entwürfe leerer Chats umziehen, das Alte als Sicherung lassen.
4. **Ein Modell (sessions/101, 100, 99, in dieser Folge).** Feste Kennung überall, die Zeile nur noch berechnet, Ereignisse aus dem Register. Ersetzt die alten Tabellen unter `links`. Hängt an 2. Daten: Tickets und Akten nennen Kennungen des Anbieters, beide müssen auffindbar bleiben.
5. **Ruhen statt Enden (E374), Art wechseln (E372).** Trennt den Zustand des Chats vom Prozess. Hängt an 4. Daten: neue Wörter im Eintrag, siehe oben.
6. **Lauf und Terminal als eigene Objekte (E368, E369).** Einzelläufe und Shells ziehen aus. Der Schutz aus session-owners.ts und die Prüfung beim Beenden müssen mitgehen. Hängt an 4. Daten: alte Einzelläufe brauchen keinen Umzug, sie sind höchstens 100.
7. **Agent und Kinder (E370, E371).** Hängt an 2, agents-actors-and-personas/76 und der Antwort des Nutzers. Daten: bestehende Sessions bekommen einen Agenten.
8. **Anmelden (E373).** Erst Clients, dann fremde Sessions über MCP, dann Übernehmen. Hängt an 4 und 7. Daten: neue Zulassungen, tragen Rechte.
9. **sessions/82 bis 91 ohne den Teil aus 2**, danach sessions/97.

3 und 4 können nebeneinander laufen, 6 nach 4 neben 5. Den Widerspruch in agents/76 habe ich dem Nutzer vorgelegt, Löschen, Kostengrenze und bestehende Sessions als offen genannt; Antworten stehen aus.

## Dazu aus dem Gespräch über ADR 0066 (28. Dezember)

- **Aufbewahren:** `session-retention.ts` wirft ab 500 beendeten Einträgen die ältesten hinaus. Künftig gilt das nur für gefundene fremde Sessions. Das Tempo mit großer Datei gehört als Messung ins Ticket. Kommt #369 vor diesem Paket nach `main`, rückt dieser Punkt an den Anfang: Sonst verliert Minimap bis dahin Herkunft und Konto alter Sessions.
- **Autopilot:** Nennt ein Ticket einen eigenen Agenten, startet er nativ, nicht im Hintergrund-Terminal (E72). Tickets dazu prüfen.
- **Cloud-Sessions:** kleiner, eigener Schritt nach „Ein Modell“ (4), weil die Liste vorher noch aus der alten Zeile kommt. Braucht sessions/102: Eine Fassung ohne die Art „cloud“ verwirft den Eintrag sonst.
- **Wörter:** „Agenten“ und „Fremde Programme“ in `src/shared/i18n/*/agent-access.ts` und `workflow/prompt-texts.ts`.

## Glossar, Entwürfe

Sie gehen mit dem ADR ins `GLOSSARY.md`, nicht vorher: Bis dahin gilt dort der heutige Stand.

Entwürfe für das Glossar zu E365 bis E374. „Agent“ in Session und Fremde Session steht unter dem Vorbehalt der offenen Antwort zu E370.

**Chat**:
Das Gespräch mit einem Agenten, wie der Nutzer es sieht. Ein Chat ist genau eine **Session**. Er arbeitet, wartet auf den Nutzer oder ruht; er endet nie von selbst, nur der Nutzer archiviert oder löscht ihn. Vor der ersten Nachricht gibt es nur einen **Entwurf**.
_Avoid_: Konversation, Unterhaltung; Session (in der Oberfläche); für Gespräche der Inbox siehe **Faden**
_English_: Chat

**Session**:
Das technische Objekt hinter einem **Chat**: eine feste Kennung von Minimap um ein Gespräch bei genau einem Anbieter. Sie gehört zu einer Umgebung und einem Agenten, hat beliebig viele **Läufe**, höchstens einen Schreiber und kann Kinder haben. Die Kennungen des Anbieters sind eine Eigenschaft; nach `/clear` bleibt sie dieselbe. Drei Arten: nativ, Terminal und fremd. Im Code und in der Agenten-API das eine Wort dafür.
_Avoid_: Agent, Konversation; Chat (im Code)
_English_: Session

**Entwurf** (Composer):
Text, Anhänge und Wahl des Nutzers, bevor es eine Session gibt. Erst das Senden legt Session und ersten Auftrag an, beides oder nichts.
_English_: Draft

**Lauf** (_English_: run):
Ein Auftrag an ein Modell, vom Start bis zum Ergebnis, geführt vom Harness. Er gehört zu einer Session oder steht allein, etwa ein Commit-Vorschlag, eine unabhängige Prüfung oder ein Gedanke ohne Chat. Nicht der Lauf eines Workflows.
_Avoid_: Einzelturn, versteckte Session

**Terminal**:
Ein Fenster auf ein Programm im Textmodus, gehalten vom Kern. Eine Terminal-Session hat höchstens eines; eine **Shell** ist ein Terminal ohne Session.
_English_: Terminal

**Fremde Session**:
Eine Session, die ein anderes Programm im Projektordner führt. Minimap zeigt sie und liest nur. Lässt der Nutzer das Programm für das Projekt zu, meldet sie sich über MCP selbst an und beginnt mit Lesen. Übernimmt er sie, bleibt es derselbe Eintrag. Bis dahin hat sie keinen Agenten in Minimap.
_Avoid_: externe Session
_English_: Outside session. _Not_: External session

**Faden** (Inbox):
Nachrichten zwischen dem Nutzer und einem oder mehreren Agenten in der **Inbox**. Ein Faden ist keine Session; jeder Agent antwortet aus seiner eigenen.
_English_: Thread

Dazu ändern:
- **Chat** (Agent Inbox) entfällt, sein Inhalt geht in **Faden** auf; Ordner und `Thread` im Code bleiben.
- **Minimap-Agent**: statt „jeder Chat läuft in einer oder mehreren Sessions“ nun „Er hat Chats, und jeder Chat ist eine Session“.
- **Session-Art**: „fremd“ ergänzen, dazu: nativ und Terminal dürfen wechseln, wenn nichts läuft.
- **Shell**: bleibt richtig, sie sagt schon „Sie ist keine Session“; nur der Verweis auf **Terminal** kommt dazu.
- „Lauf“ steht auch bei Workflows und Autopilot. Vorschlag: dort immer „Workflow-Lauf“.
