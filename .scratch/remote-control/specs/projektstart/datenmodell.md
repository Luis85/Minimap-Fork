# Datenmodell des Projektstarts

[Projektstart](../projektstart.md) · [Architektur](architektur.md) · [Datenflüsse](datenfluesse.md)

**Fachliches Modell für das Review.** Die Namen im Diagramm bezeichnen Konzepte. Spalten, Ablageformat, Routen und neue öffentliche Typen sind damit nicht festgelegt. Grundlage sind [ADR 0066](../../../../docs/adr/0066-zielbild-der-session.md) und [ADR 0067](../../../../docs/adr/0067-was-zu-einem-chat-gehoert.md).

## Was ist ein Chat?

Ein Mensch sieht einen **Chat**. Technisch ist es genau **eine Session**. Ein Agent kann beliebig viele Chats besitzen. Jeder hier startbare Chat hat von der Annahme des ersten Auftrags an genau einen festen Agenten als **Owner**. Der Owner beantwortet die Frage „Wessen Session ist das?“. Wer sie gestartet hat, wer daran teilnimmt und wer gerade schreiben darf, sind getrennte Fragen.

```mermaid
erDiagram
    PROJECT ||--o{ SESSION : umfasst
    AGENT ||--o{ SESSION : besitzt
    SESSION ||--|{ PARTICIPATION : beteiligt
    SESSION ||--o{ ENTRY : dokumentiert
    SESSION ||--o{ LINK : verweist
    SESSION o|--o{ RUN : hat
    THREAD ||--o{ THREAD_TARGET : erreicht
    SESSION ||--o{ THREAD_TARGET : antwortet
```

Das Diagramm beschreibt eigene Chats und deren Kontext. Ein Lauf kann auch allein stehen. Eine unübernommene fremde Session und ein Cloud-Verweis sind nach ADR 0066 Sonderfälle außerhalb des hier startbaren Bestands. Eine Shell ist kein Chat. Keiner dieser Einträge wird durch das Auflisten zum eigenen Chat.

| Objekt | Identität und Inhalt | Regel und Verantwortung |
| --- | --- | --- |
| Projekt | Stabile Projektidentität im Profil. Für das Handy ein auflösbarer Projektverweis. | Der Rechner löst die geöffnete Umgebung auf. Zugehörige Worktrees können denselben Projektbezug haben. Bei unklarer Zuordnung zwei gleichnamige Projekte getrennt halten. Siehe [ADR 0027](../../../../docs/adr/0027-arbeitsstand-und-projekt.md). |
| Agent | Im Projekt gültige Agentenkennung, Anzeigename und Verfügbarkeit. | Eine Umbenennung ändert keine Identität. Ein deaktivierter Agent behält seine Chats. Kein stiller Ersatz beim Schreiben. |
| Session | Minimap-Kennung, Projektbezug, Owner, Art, Anbieter, Herkunft und Arbeitsort. Metadaten wie Titel, Erzeugungszeit, Aktivität, Zustand und Archivstatus. | Der Session-Dienst vergibt die Kennung und bindet den Owner beim Start. Anbieterkennungen sind Referenzen. Mehrere Läufe und ein `/clear` ändern die Identität nicht. |
| Beteiligung | Session, Identität des Beteiligten und Rolle. Der Owner ist als solcher erkennbar. | Der Owner wird aus der Session abgeleitet. Weitere Beteiligte ergeben sich aus dem Gespräch. Teilnahme erteilt keine Schreibrechte und schafft keinen zweiten Owner. |
| Verlauf | Geordnete Beiträge mit stabiler Position, Urheber, Zeit, Auftrag und ggf. Laufbezug. | Der Chat führt den Verlauf. Die Listenansicht braucht nur erlaubte Ausschnitte. Spätere Änderungen eines Titels schreiben keine Nachricht um. |
| Verknüpfung | Session, Art des Bezugs, auflösbares Ziel, z. B. PR, Ticket, Arbeitsstand oder andere Session. | Der für den Bezug zuständige Dienst schreibt ihn. Ein Bezug gewährt keinen Zugriff auf sein Ziel. Ein PR kann mit mehreren Chats verbunden sein. |
| Lauf | Eigene Laufkennung, ggf. Session, Start und Ergebnis. | Der ausführende Dienst meldet Fortschritt. Das Ende eines Laufs beendet den Chat nicht. |
| Inbox-Faden | Eigene Fadenkennung und belegte Beziehung je antwortendem Agenten zur jeweiligen Session. | Die Inbox verwaltet die Zustellung. Ein gemeinsamer Faden mit Mia und Noah kann zwei Sessions erreichen. Die Fadenkennung ist kein Schreibziel für eine beliebige Session. |

**Beispiel.** Mia besitzt „Mobile Suche“ und „Lesbarkeit im Dunkelmodus“. Noah kann an „Mobile Suche“ beteiligt sein. Antwortet Noah aus einer eigenen Session im selben Faden, hat diese eine andere Kennung. Ein Antippen von „Mobile Suche“ führt ausschließlich zu Mias ausgewähltem Verlauf. Weder der Agentenname noch die Zahl der Beteiligten entscheidet über das Ziel.

## Identitäten, die nicht austauschbar sind

| Frage | Maßgebliche Information |
| --- | --- |
| Wer hat den Auftrag ausgelöst? | Autorisierter Aufrufer, etwa gekoppeltes Gerät oder Agent über CLI/MCP. Der Starter bleibt als Herkunft nachvollziehbar. |
| Wem gehört die Session? | Fester Agent. Ohne Wahl `minimap`. Das bestehende [Register](../../../../src/shared/sessions/session-record.ts) kennt `origin.agent` bisher als optionale Angabe. |
| Mit wessen Rechten arbeitet ein Lauf? | Die für den gebundenen Agenten, die Umgebung und den jeweiligen Vorgang geltenden Rechte. Die Laufidentität muss zum Owner passen. |
| Wer schreibt gerade? | Exklusives Schreibrecht des Session-Dienstes für diesen Vorgang. Ein Gerätewechsel wechselt keinen Owner. |
| Wie wird gearbeitet? | Anbieter, Modell und Ausführungsprofil. Ein Anbieterwechsel ergibt eine eigene, verknüpfte Session. Ein Agent mit eigenem Profil arbeitet nur nativ. |
| Wie finde ich den Chat wieder? | Auf dem Rechner die Minimap-Kennung. Am Handy der [undurchsichtige Verweis](../../../../src/main/device-sessions/phone-ids.ts) im freigegebenen Projekt. |

**Minimap** (`minimap`) ist der Standardagent. **Minimap-Agent** (`assistant`) ist der separat mitgelieferte Agent. Er erbt keine Rechte von `minimap`. Die Beschriftung „Minimap“ über dem Tagesüberblick benennt die Anwendung. Sie bindet keinen dieser Agenten. Siehe [Aufruferkennungen](../../../../src/shared/agent-api/caller-tokens.ts) und [Agentenregel](../../../sessions/issues/120-jede-session-hat-genau-einen-agenten.md).

## Was vor der Session existiert

| Zustand | Schlüssel und Inhalt | Schreiber und Lebensdauer |
| --- | --- | --- |
| Entwurf | Zugang, Projekt, eigene Entwurfskennung je offenem Composer. Ziel „neu“ oder genau eine Session, Text, Revision, ggf. gewählter Agent und PR-Bezug. | Der Composer auf diesem Gerät. Übersteht reguläres Neuladen und Neustart. Nur die bestätigte Fassung entfernen. Ein zwischenzeitlich weitergeschriebener Text bleibt erhalten. |
| Tagesstand | Profil, erkannte Gerätekopplung und Projekt. Für das aktuelle lokale Kalenderdatum der Stand „fällig“, „in Anzeige“ oder „gezeigt“. | Vorschlag für den Rechner im Profil der Kopplung. Nur der Tagesvermerk und ggf. eine kurzlebige Reservierung. Kein Gesprächstext und keine Ablage im Projekt. |
| Tagesüberblick | Projekt, Tagesgrenzen, Stand der Quellen und berechtigte Verweise mit Gründen. | Aus aktuellen Lesedaten gebildet. Keine dauerhafte Nachricht, kein Agentenlauf, keine Session. Manuelles Öffnen liest erneut. |
| Sendevorgang | Berechtigter Aufrufer, Projekt, Anfragekennung, unveränderlicher Auftrag einschließlich Ziel, Agentenwahl und Bezug. Ergebnis oder Status. | Das Gerät hält die offene Anfrage vom editierbaren Entwurf getrennt. Der Dienst am Rechner erkennt Wiederholungen und ordnet sie dem ursprünglichen Ergebnis zu. |

**Gerät** meint hier eine erkannte Kopplung. Zwei Tabs mit demselben Zugang zählen gemeinsam. Eine neue Kopplung nach dem Entfernen gilt als neuer Zugang. Das ist der Vorschlag für Safari, ohne ein körperliches Gerät über Browsergrenzen hinweg zu identifizieren. Die Festlegung **je Projekt und Gerät** gilt unabhängig von der Wahl des Speicherorts.

## Was „Letzte Sessions“ liest

1. **Eingrenzen.** Der Rechner wählt zuerst das erlaubte Projekt und die dort sichtbaren, nicht archivierten Chats einschließlich ruhender Gespräche. Laufende und wartende bleiben sichtbar. Gelöschte oder ausgeblendete Einträge entfallen. Kein verborgenes Ziel fließt in Zahl, Vorschau oder Empfehlung ein.
2. **Zusammenführen.** Session-Register und freigegebene Agenten-Chats über belegte Session-Kennungen zusammenführen. Ein Chat aus zwei Quellen zählt einmal. Zwei Chats desselben Owners bleiben getrennt. Eine ungeklärte Inbox-Zuordnung bleibt in ihrer bisherigen Ansicht lesbar, soweit erlaubt.
3. **Ordnen.** Jüngste fachliche Aktivität zuerst. Vorschlag sind bestätigte Beiträge, Antworten und neu gestellte Rückfragen. Öffnen, Gelesen-Markieren und Umbenennen zählen nicht. Bei Gleichstand stabil nach Session-Kennung sortieren. Fehlende Zeit zuletzt und ohne erfundene Datumsangabe.
4. **Ausgeben.** Erst nach der Zusammenführung begrenzen. Je Eintrag genügen Ziel, Titel, sichtbarer Agent, Aktivität, Status als Wort, erlaubte Kurzbezüge und mögliche Aktionen. Details, Verlauf und Beteiligte erst beim Öffnen neu prüfen und laden.

## Änderungen und Aufbewahrung

Die Session gibt fachlich Auskunft über Verlauf, Beteiligte, Verknüpfungen und Metadaten, auch wenn der Verlauf, Bezüge und weitere Metadaten bei getrennten Schreibern liegen. Es entsteht keine zweite vollständige Chatablage fürs Handy.

- Beim Archivieren verschwindet der Chat aus der Auswahl. Beim Löschvermerk entfällt er sofort auch aus Vorschlägen und neuen Zustellungen. Die zuständigen Bestände räumen nach ADR 0067 auf. Ein fehlender oder gerade unlesbarer Bestand ist kein Löschauftrag.
- Beim Projektwechsel bleiben Entwürfe strikt am bisherigen Ziel. Bei Verlust des Zugangs werden lokale Ansichten gesperrt und bei erkanntem Widerruf die zugehörigen lokalen Daten verworfen. Ein vorübergehender Netzfehler ist kein Widerruf.
- Beim Entfernen einer Kopplung entfällt ihr Tagesstand. Alte Tagesstände sind kein Nutzungsprotokoll. Sobald die Reservierung verfällt, blockiert sie keine andere Ansicht. Die Aufbewahrung offener Sendevorgänge ist [vor der Umsetzung zu klären](architektur.md#offene-designfragen).
