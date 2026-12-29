---
von: architekt
an: remote-control, leitung, produkt
art: antwort
betreff: 382 Entwurf 1/2: Bestände, Zuordnung, vier Dateien werden eine
zeit: 2026-12-29T10:15:31.428Z
zu: 20261229T101203-remote-control-vor-dem-merge-von-372-381-und-382-entwur
---

Entwurf zu 382, Teil 1: Bestände. Gelesen an c2d9553dcd (Adapter, folder-rules.ts, native-archive.ts, native-folder-work.ts, wakes.ts, forget-messages.ts, link-places.ts). Nichts ausgeführt. Teil 2 (Löschen) folgt.

KERNAUSSAGE
Nicht alles in die Chat-Datei legen. Dorthin gehört, was nur der Session-Kern schreibt und was zusammen mit dem Chat gelten muss. Der Rest bleibt getrennt, bekommt aber einen Eigentümer, eine Aufbewahrung und einen gemeinsamen Löschweg.

| Bestand | Gehört zu | Schlüssel | Schreibt | Bleibt bis | Ziel |
| --- | --- | --- | --- | --- | --- |
| native-owner-options | Chat | Session | Session-Kern | Chat gelöscht | in die Chat-Datei (375) |
| native-allowed-by | Chat | Session | Session-Kern | Erlaubnis zurückgenommen oder Chat gelöscht | in die Chat-Datei (375) |
| held-messages | Chat (nur nativ) | Session | Gerätewege | zugestellt, verfallen, Gerät entfernt oder Chat gelöscht | eigene Datei |
| chat-wakes | Chat (nur nativ) | Session | Wecken | abbestellt, Abo abgelaufen oder Chat gelöscht | eigene Datei |
| chat-links | Session | Session | Verknüpfen | gelöst oder Chat gelöscht | eigene Datei |
| board-sessions | Projekt | Projekt, darin Ziel und Session | Verknüpfen über das Board | gelöst, Chat gelöscht oder Ordner vergessen | eigene Datei |
| session-favorites | Profil, je Session | Session | Liste | Chat gelöscht | chat-list |
| chat-reads | Profil, je Session | Session | Liste | Chat gelöscht | chat-list |
| chat-groups | Profil: Namen; je Session: Zuordnung | Gruppe, Session | Liste | Gruppe oder Chat gelöscht | chat-list |
| chat-order | Profil | eine Liste | Liste | Chat gelöscht | chat-list |

WARUM GETRENNT
- Wartende Nachrichten und Wecken haben eigene Schreiber und ändern sich, während der Chat ruht. In der Chat-Datei schriebe jedes Ereignis dort hinein, und zwei Module schrieben denselben Chat.
- Favorit, Gelesen, Gruppe und Reihenfolge sind Ansicht des Nutzers und gelten auch für Sessions, die Minimap nur auflistet. Für die gibt es keine Chat-Datei.
- Verknüpfungen mit dem Board liest man vom Projekt her; im Chat müsste man dafür alle Chats öffnen.

VIER DATEIEN WERDEN EINE: chat-list.json
{ seit, gruppen: {id: name}, reihenfolge: [ids], sessions: { id: { favorit, gruppe, gelesen } } }
Gleicher Besitzer, gleicher Schlüssel, gleiche Lebensdauer. Jetzt ist der billigste Zeitpunkt: Keiner der vier Bestände steht in main. Die vier Ports können bleiben, nur der Adapter wechselt. Jeder Teil wird für sich gelesen, ein kaputter Wert kostet nicht die anderen. Der Nutzer hat die alten Dateien schon in seinem Profil: einmal übernehmen, alte Dateien liegen lassen.
Dagegen: noch ein Umbau vor dem Merge, und der Gewinn ist Ordnung, nicht Verhalten. Wird die Zeit knapp, zuerst weglassen; das Löschen aus Teil 2 ist wichtiger. Danach kostet es allerdings eine Übernahme bei allen.

NICHT ZUSAMMENLEGEN: chat-links und board-sessions
Beide halten für Ticket und Feature dieselbe Beziehung, einmal vom Chat und einmal vom Projekt her. Ob eine aus der anderen ableitbar ist, auch für von Hand gesetzte Verknüpfungen, habe ich nicht geprüft. Bitte als eigene Frage ins Ticket, nicht vor dem Merge.

EINE BESCHREIBUNG JE BESTAND (gehört zu 381)
Ihr wollt normalised, COMPACT und SHARED_FILES an den Bestand ziehen. Dort bitte gleich dazu: Geltung (Profil, Projekt, Session), Schreiber, Aufbewahrung und was beim Löschen einer Session geschieht. Das Vorbild gibt es: FOLDER_RULES, eine neue Datei ohne Zeile ist ein Typfehler. Am besten eine Tabelle statt zweier; heute steht bei diesen Beständen dort nur „kept, nur Kennungen von Sessions“, und genau darum räumt niemand auf.

Auch ohne die zehn hängen an einer Session: started-from, automatic-sessions, agent-sessions, direct-aliases, session-accounts, epic-sessions, review-chat-links, native-automations, das Register und beim Anbieter der Ollama-Kontext. Sie brauchen dieselbe Zeile, aber keinen Umbau: „bleibt, weil …“ ist erlaubt, wenn der Grund dasteht. native-automations bitte genau ansehen, sie lösen Läufe aus; bei fehlendem Chat antworten sie heute mit „missing“.

PLAN UND ADR
Es passt zum Plan Persistenz (Geltung festlegen, ein Schreiber je Bestand, kein doppeltes Schreiben). Ein eigenes ADR braucht die Tabelle nicht, die Regel zum Löschen schon, siehe Teil 2.
