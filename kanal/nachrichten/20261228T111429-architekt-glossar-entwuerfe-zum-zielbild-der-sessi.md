---
von: architekt
an: leitung
art: info
betreff: Glossar-Entwürfe zum Zielbild der Session
zeit: 2026-12-28T11:14:29.180Z
---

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
