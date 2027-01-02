# Architektur und Integration

[Projektstart](../projektstart.md) · [Datenmodell](datenmodell.md) · [Datenflüsse](datenfluesse.md)

**Vorschlag für das Designreview.** Der Einstieg soll auf dem iPhone unmittelbar benutzbar sein. Der Rechner kennt die Berechtigungen, die offenen Projekte und die Beziehungen zwischen Sessions, Agenten und Pull Requests. Er liefert deshalb eine begrenzte, nach Projekt und Gerät gefilterte Sicht. Die Handyseite zeichnet den Chat, verwaltet Fokus und Entwurf und übergibt ausdrückliche Aufträge. Der Bildschirm wird kein weiterer Session-Dienst.

## Wer mit wem spricht

```mermaid
flowchart TB
    H["Mensch am iPhone"] --> U["Projektstart und Composer"]
    U -->|HTTPS im lokalen Netz| D["Gerätezugang"]
    A["Agent"] --> C["CLI oder MCP"]
    C --> G["Tor mit Rechteprüfung"]
    D --> G
    G -->|Lesen für das Gerät| V["Projektsicht"]
    V --> T["Tagesstand"]
    V --> P["Pull Requests"]
    V --> I["Agenten und Inbox"]
    V --> R["Sessions und Aktivität"]
    V --> Q["Projektchat und offene Aufträge"]
    I -. Ereignisse .-> E["Gemeinsamer Ereignisstrom"]
    R -. Ereignisse .-> E
    E --> Q
    E --> M["Mini-Brain"]
    M -->|Erlaubte Aufträge| G
    G -->|Starten oder antworten| S["Session-Dienst"]
    S --> R
    S --> L["Anbieter"]
    P --> X["GitHub oder Azure DevOps"]
```

Die Pfeile zeigen fachliche Abhängigkeiten des Vorschlags. Das Tor lässt je Aufrufer nur erlaubte Operationen durch. Der Tagesstand ist gerätespezifisch. Der Projektchat wird geräteübergreifend aufgelöst. Die [Ereignisse](ereignisse.md#anschluss-an-das-ereignissystem) veranlassen ein gezieltes Nachlesen. Sie übergeben keine Prompts an Anbieter. Der Session-Dienst ist das gemeinsame Ziel für einen zulässigen Start und für die Fortsetzung. Ein Aufruf über CLI oder MCP bedient keine Handyansicht.

### Wo die Regeln liegen

- **Handyseite.** Sie entscheidet über Darstellung, Leseposition und den Zeitpunkt, an dem der Überblick sichtbar ist. Sie darf nur den aktuellen Projektaufruf aktualisieren.
- **Fachlogik.** Aus bereits berechtigten Fakten entstehen die sortierte Auswahl, Tagesgrenzen und die Gründe für den nächsten Schritt. Dieselben Daten und derselbe Bezugszeitpunkt sollen zum selben Ergebnis führen. Die Logik braucht weder Browser noch Zugriff auf Git oder Anbieter.
- **Hauptprozess.** Er löst Ziele auf, prüft Rechte, fragt die zuständigen Dienste ab und koordiniert das Speichern. Der [Grundsatz der dünnen Schicht](../../../../docs/adr/0015-hauptprozess-als-duenne-schicht.md) bleibt erhalten.

Eine Zusammenführung allein in Safari würde dort Namen und unvollständige Listen gegeneinander abgleichen. Eine zweite, dauerhaft gespeicherte Übersicht auf dem Rechner müsste Löschungen und Rechteänderungen nachführen. Die vorgeschlagene Lesesicht vermeidet beide Probleme. Dafür braucht sie zuverlässige Kennungen, einen Zeitbezug und einen klaren Zustand je Quelle.

## Wo das heutige System anschließt

Ausgangsstand `5f8ed821fb`. Die mittlere Spalte beschreibt vorgefundenen Code. Die rechte Spalte benennt den Entwurf und die Lücken. Die verlinkten Pläne werden durch diesen PR nicht geändert.

| Bereich | Heute | Folgerung für das Design |
| --- | --- | --- |
| Navigation | [Projektwahl](../../../../src/renderer/src/phone/components/projects/ProjectList.vue) führt zu `chats`. [Ansichten](../../../../src/renderer/src/phone/composables/use-views.ts) und [Projektprüfung](../../../../src/renderer/src/phone/composables/use-project-gate.ts) unterscheiden Liste, Agenten und bereits geöffnetes Ziel. | Nur die freie Projektöffnung führt zum Einstieg. Ausdrücklicher Link, Rücksprung und geöffneter Chat behalten ihr Ziel. Ein Projektname genügt nicht zur Freigabe. |
| Eingabe | [Entwurfstexte](../../../../src/renderer/src/phone/composables/use-drafts.ts) und [laufender Start](../../../../src/renderer/src/phone/composables/use-new-session.ts) haben getrennte Lebensdauern. | Der [Composer](../../../composer/spec.md) behält Text, Agentenwahl und Revision. Der Projektstart stellt Kontext und erlaubte Aktionen bereit. Kein neuer paralleler Formulardialog vor dem Tippen. |
| Projekt und Chat | [Mobile Zeilen](../../../../src/shared/remote/rows.ts) filtern beendete Sessions. [Sichtbarkeit](../../../../src/main/device-sessions/visible-sessions.ts) und [Kennungen](../../../../src/main/device-sessions/phone-ids.ts) werden am Rechner aufgelöst. | Für ruhende Chats braucht es belegte Aktivität und eine erlaubte, dauerhaft auflösbare Session. Den heutigen Filter nicht pauschal lockern. |
| Agenten und Inbox | Die [Inbox](../../../../src/shared/remote/inbox.ts) führt Fäden und Kontakte. Die [Zuordnung](../../../../src/shared/remote/agent-sessions.ts) lässt sich setzen und lösen. [startOwner](../../../../src/main/device-sessions/start-owner.ts) bestimmt eine Verbindung. | Keine dieser Angaben beweist den festen Agenten. Für „Letzte Sessions“ braucht der Rechner eine belegte Beziehung zwischen Faden und Session. |
| Beteiligung | Beim Anlegen eines [lokalen Inbox-Fadens](../../../../src/main/agent-inbox/thread-writer.ts) besteht `thread.participants` aus `human:owner` und den Empfängern der ersten Nachricht. | `human:owner` bezeichnet den Menschen. Die Empfänger gehören zum Faden. Für die Session muss der Beitritt des jeweiligen Agenten zu genau diesem Chat belegt sein. Eine Liste der Nachrichtenautoren würde Noah vor seinem ersten Beitrag übersehen. |
| Agentenhierarchie | Das [Profil](../../../../src/shared/agent-profiles/model.ts) und sein [Leser](../../../../src/shared/agent-profiles/read.ts) kennen `allowed_targets`. Die [Inbox](../../../../src/main/agent-inbox/dispatch-plan.ts) prüft Empfänger und Erteilungen. `reports_to` hat dort bisher keine eigene Bedeutung. | [`reports_to`](datenmodell.md#hierarchie-der-agenten) gehört fachlich zum Agenten. Die Hierarchie ist unabhängig von erlaubten Empfängern. Aus `allowed_targets` lässt sich keine Berichtslinie ableiten. |
| Start | [RemoteStart](../../../../src/shared/remote/index.ts) prüft u. a. Anfrage, Projekt, Anbieter, Modell, Profil und Arbeitsort. Ein fester Owner ist dort noch kein eigenes Auswahlfeld. [Starts](../../../../src/main/device-sessions/starts.ts) vergleichen Aufträge und [Session-Start](../../../../src/main/device-sessions/session-start.ts) prüft Ziele. | Den erlaubten Agenten vor dem Start auflösen und bei Annahme mit dem Auftrag binden. Kein zweiter Startweg und keine spätere Zuordnung als Ersatz. |
| Pull Requests | [Liste](../../../../src/shared/remote/pulls.ts) mit Projektnamen und Alter, [Details](../../../../src/main/device-sessions/pull-views.ts) mit ggf. vorläufigem Stand, [Auflösung im Kern](../../../../src/main/device-sessions/pulls.ts) über mehrere Arbeitskopien. | Auf dem Rechner je Projekt filtern. Den Stand von Prüfungen nur für die passende Fassung zeigen. Keinen Vollabruf aller PR-Details beim Öffnen abwarten. |
| Eingänge | [Katalog](../../../../src/shared/agent-api/catalog.ts) und [Tor](../../../../src/main/agent-api/gate.ts) regeln Aufrufe. Neben dem [Gerätezugang](../../../../src/main/agent-api/device-entrance.ts) gibt es [Übergangswege](../../../../src/main/device-sessions/ways.ts), u. a. für Projekte. | Neue fachliche Zugriffe am Tor prüfen. Der Entwurf setzt die noch offene [Umstellung der Übersicht](../../issues/300-handywege-projekte-und-uebersicht.md) nicht als erledigt voraus. |

## Fachliche Verträge

Diese Schnittstellen beschreiben Ein- und Ausgaben für die Abstimmung. Sie legen weder neue Endpunkte noch konkrete Protokollnamen fest.

| Absicht | Eingang | Ergebnis und Grenze |
| --- | --- | --- |
| Projektstart lesen | Aufgelöster Zugang, Projektverweis, gewünschter Einstieg und lokale Zeitzone | Getrennt verfügbare Teile für erlaubte Aktionen und Agenten, letzte Sessions, PRs und Tagesüberblick. Jede Antwort gehört zu genau einer Projektwahl. Der Server leitet das Gerät selbst ab. |
| Tagesüberblick anzeigen | Berechtigtes Projekt, Tagesstand und ggf. Anzeigevermerk | Automatisch fällig oder manuell gewünscht. Bestätigung nur für die passende Anzeige. Keine Gelesen-Markierung eines Chats. |
| Chat oder PR öffnen | Projekt und konkreter Zielverweis | Berechtigtes Detail oder verständlicher Grund. Kein Start und keine Änderung einer Verknüpfung. |
| In den Projektchat schreiben | Stabiles Projekt, Anfrage, Text und gegebenenfalls konkreter Auftrag | Vorhandene Bindung wiederverwenden. Bei der ersten Nachricht genau einmal anlegen. Ein unklarer Stand ist kein freies Ziel. |
| Fachliche Rückfrage stellen | Auftrag und Ausführungsversuch, wartender Schritt und Frage | Der Rechner bestimmt den direkt beauftragenden Orchestrator aus der Delegation. Weder die Hierarchie noch der Reporting Root überschreiben dieses Ziel. |
| Frage an den Menschen weitergeben | Frage, erwartete Fassung, zuständiger Orchestrator und optionale Empfehlung | Die [Zuständigkeit](datenmodell.md#wer-gerade-antworten-darf) wechselt einmal. Die Frage bleibt offen. Der Worker wartet weiter. |
| Auf eine Inbox-Frage antworten | Projekt, Auftrag, Frage, erwarteter Stand, autorisierter Antwortender und Antwort | Dieselbe offene Frage im [asynchronen Ablauf](ereignisse.md#eine-frage-über-nacht) schließen. Erst der wartende Schritt kann fortgesetzt werden. |
| Rückmeldung lesen | Projekt, Kennung der Kommunikation und letzter bekannter Stand | Ein aktueller Verweis je Kommunikation. Inhalte nur mit Leserecht. Die Lesesicht kann keinen Lauf starten. |
| Neuen Agenten-Chat beginnen | Projekt, Anfragekennung, Text, gewählter Agent oder Vorgabe, zulässige Startwerte und ggf. PR-Bezug | Genau ein angenommenes Gespräch mit der ersten Nachricht, begründete Ablehnung oder noch unklarer Ausgang. Der tatsächliche Owner kommt mit dem Ergebnis zurück. |
| Teilnehmer eines Chats lesen | Projekt und Session mit Leserecht | Fester Owner und erlaubte aktive Beteiligungen zum bestätigten Stand. Der [Beitritt](datenmodell.md#ab-wann-zählt-ein-agent-als-teilnehmer) zählt bereits vor der ersten Nachricht. Eine fehlende Quelle ergibt keine leere Teilnehmerliste. |
| Chat zuordnen oder Zuordnung lösen | Projekt, konkrete Sessions, erwartete bisherige Ablage und gewünschte Aktion | Der Rechner prüft jedes Ziel nach der [Regel für die Zuordnung](datenmodell.md#wann-ist-eine-zuordnung-sinnvoll). Ergebnis je Auftrag ist eine bestätigte Änderung oder ein Grund für die Ablehnung. Kein Schreiben ins Session-Register. |
| In bestehendem Chat antworten | Projekt, Session, Nachrichtenkennung und Inhalt | Bestehender Chat mit aktuellem Zustellstand oder Grund. Die Aktion nimmt keine neue Owner-Wahl entgegen. |

Die Bestandteile der Lesesicht können getrennt eintreffen. Jeder Teil unterscheidet „lädt“, „aktuell mit Daten“, „bestätigt leer“, „veraltet“, „nicht verfügbar“ und „nicht erlaubt“. Ein Teilausfall macht aus einer unbekannten Anzahl keine Null. Der Rechner liefert fachliche Zustände und zulässige Verweise. Die Oberfläche formuliert verständliche Texte aus dem Sprachkatalog.

## Eingänge und Berechtigungen

- **Menschen.** Der Composer ist der primäre Eingabeweg. Ein gekoppeltes Gerät kann im erlaubten Umfang lesen und in bestehenden nativen Chats schreiben. **Sessions starten erlauben** ist ein separates, anfangs ausgeschaltetes Recht. Der Bildschirm darf eine fehlende Erlaubnis erklären und den Text erhalten. Er darf sie weder still erteilen noch über die Inbox umgehen.
- **Sensible Eingaben.** Für Freigaben, geschützte Rückfragen und Terminaleingaben gilt der jeweilige eigene Weg mit dem erforderlichen Recht. Die bloße Sicht auf eine Session erlaubt keine dieser Handlungen. Siehe [Remote Control](../../../../docs/remote-control.md).
- **Agenten.** CLI und MCP sind ihre primären Eingänge. Über den [Katalog der Anwendungsfälle](../../../../docs/adr/0034-agenten-api-nach-anwendungsfaellen.md) gelten die Rechte des erkannten Aufrufers. Diese sind von den Rechten des ausführenden Agenten getrennt. Kein Zugriff auf den lokalen Handyentwurf, keine Übernahme der Gerätekopplung.
- **Netz und Daten.** Auf das Gerät gehen erlaubte Ausschnitte und auflösbare Kennungen. Lokale Pfade, Zugangsdaten und ungefilterte Verläufe bleiben aus der Übersicht heraus. Die LAN-Freigabe erweitert nicht die lokale Agenten-API. Maßgeblich sind [Fernzugriff](../../../../docs/adr/0053-fernzugriff-vom-handy-im-lokalen-netz.md) und der [Vorschlag für Loopback](../../../../docs/adr/0054-http-auf-loopback-als-gesicht-des-katalogs.md). Der [PR-Dienst](../../../../docs/adr/0058-pull-requests-ueber-eine-plattform.md) bleibt der Weg zur Plattform.

## Verhältnis zu bisherigen Konzepten

| Bezug | Was erhalten bleibt und was geklärt werden muss |
| --- | --- |
| [Projektwahl](../../issues/208-projektauswahl-als-startseite.md), [Rückkehr in den Chat](../../issues/306-chat-knopf-fuehrt-in-den-letzten-chat.md), [Gesamtleiter](../../issues/463-gesamtleiter-auf-der-startseite.md) und [Steuerung](../../issues/464-gesamtleiter-steuert-projekte.md) | Minimap ist appweit Hauptorchestrator. Der Default-Composer öffnet den Eingang des gewählten Projekts. Ein projektübergreifender Überblick und Aktionen in einem anderen Projekt bleiben gesondert zu prüfen. |
| [Hauptchat](../../issues/519-hauptchat.md), [neues Thema](../../issues/520-neustart.md), [Ziele](../../issues/526-zuordnung.md) | Aus Stand 09 übernehmen wir getrennte Entwürfe und eindeutige Ziele. Dieser Entwurf bindet den fortlaufenden Projektchat an `minimap`. Andere Agenten können mehrere eigene Chats haben. Ein gemeinsamer Faden mit mehreren Agenten ist nach ADR 0066 kein Chat mit wechselndem Owner. |
| [Nachträgliches Anhängen](../../issues/535-bestehende-session-an-einen-agenten-haengen.md) und [fester Agent](../../../sessions/issues/120-jede-session-hat-genau-einen-agenten.md) | Die lösbare Zuordnung dient der Organisation. Für nachweislich eigene frühere Chats ohne gebundenen Agenten sieht das Zielbild beim Umzug `minimap` vor. Neue Zuordnungen sind nur bei diesem Owner möglich. Bestehende Zuordnungen bleiben sichtbar und lösbar. Bei ungeklärter Herkunft nur den zulässigen Lesezugriff anbieten. Eine Umstellung darf Berechtigungen weder übertragen noch aus Anzeigenamen ableiten. |
| [Entwürfe](../../../sessions/issues/110-entwuerfe-bekommen-einen-eigenen-platz.md), [erster Auftrag](../../../sessions/issues/111-session-und-erster-auftrag-entstehen-zusammen.md), [Composer ohne Session](../../../sessions/issues/112-der-composer-schreibt-ohne-session.md), [ein Schreiber](../../../sessions/issues/122-alle-fenster-und-geraete-sehen-einen-chat-einer-schreibt.md) | Die Zielregeln gelten auch für den mobilen Entwurf. Die Vorarbeit zur Speicherung auf dem Rechner löst die Ablage auf dem iPhone noch nicht. Der Bildschirm übernimmt keine Zuständigkeit für den Lebenszyklus. |

### Wo die Hierarchie anschließt

**Entschieden.** Mehrere direkte Berichtslinien je Agent sind möglich. Eine Berichtslinie zeigt die Zuständigkeit an. Die Inbox versendet dadurch keine Nachrichten und das Tor erteilt keine Rechte. Für den mobilen Projektstart bleiben die sichtbaren Sessions und die erlaubten Aktionen maßgeblich.

**Vorschlag für die Integration.** Die Agentenverwaltung liest pro Agent die Menge seiner direkten Beziehungen aus den [Projektprofilen](../../../../docs/adr/0064-eigene-agenten-dateien-fuer-minimap-agenten.md). Eine Beziehung enthält die stabile [Agentenkennung](../../../agents-actors-and-personas/issues/76-eigene-kennung-je-agent-am-tor.md) der Leitung und ihre Zuständigkeit für den berichtenden Agenten. Der Rechner prüft die Verweise und mögliche Kreise über alle Profile desselben Projekts. Eine fehlende Angabe ergibt keine Berichtslinien. Für die Gegenrichtung liest er dieselben Beziehungen. Im Session-Register ist keine Kopie nötig.

Eine Änderung betrifft nur die gewählte direkte Beziehung. Die Agentenansicht kann die freigegebenen Leitungen neu laden. „Letzte Sessions“ zählt jeden Chat anhand seiner Session-Kennung einmal und sortiert nach inhaltlicher Aktivität. Das Handy braucht die Hierarchie nicht abzurufen, bevor der Mensch tippen kann.

### Wie die Post zwischen zwei Chats ankommt

Für [Mias Bericht an Noah](datenfluesse.md#bericht-an-einen-agenten) gilt die [Abgrenzung von Post und Inbox](../../../agent-inbox/specs/session-nachrichten.md#entscheidungen) nach E50 und E413. **Eine Nachricht und ihre Antwort** laufen über die Post zwischen zwei nativen Sessions desselben Projekts. Minimap stellt zu. In jeder Session antwortet der Agent, dem sie gehört. Ein längeres Gespräch läuft als [Inbox-Faden](../../../agents-actors-and-personas/issues/84-direkte-session-zwischen-zwei-agenten-als-faden-in-der-inbox.md) mit [einer Session je beteiligtem Agenten und Faden](../../../agent-inbox/issues/72-jeder-faden-hat-je-agent-eine-session.md).

**Heute am Rechner.** Die [native Post](../../../../src/main/sessions/native-mail.ts) verwaltet den Auftrag an der Quelle. [Freigaben](../../../../src/main/sessions/mail-grants.ts) begrenzen Ziele, Dauer, Nachrichten und Starts. Die [Zustellung](../../../../src/main/sessions/mail-delivery.ts) prüft Quelle und Ziel und verwendet ein schreibgeschütztes Ausführungsprofil. Das [Journal](../../../../src/main/sessions/mail-journal.ts) verknüpft das Ergebnis mit dem Auftrag. Die [Warteschlange](../../../../src/main/sessions/mail-queue.ts) kann eine eigene Auswertung in der Quelle veranlassen. Sie ist von Noahs Antwort zu unterscheiden.

**Zielbild am Handy.** Für [gezielte Nachrichten](../../issues/253-agent-schreibt-gezielt-einer-session.md) und die [gemeinsame Post über den Katalog](../../../sessions/issues/86-sessions-schreiben-uebergabe-unter-sessions-und-post-zwische.md) braucht es denselben Kern. Die Agentenkennung bestimmt den gewünschten Owner. Der Mensch prüft Quelle, Ziel und Bericht vor dem ersten Start. Der Rechner bindet die Zustimmung an diesen Vorschlag und nach erfolgreichem Start an die erzeugte Session. Der [Rückweg](datenmodell.md#rückweg-einer-antwort) ist Bestandteil der Zustellung. Er gibt Noah kein allgemeines Schreibrecht in Mias Chat. Weder `reports_to` noch die Empfängerliste `allowed_targets` der Inbox ersetzen die Freigabe der Post.

### Wie Minimap Aufträge führt

**Ein Projektchat je Projekt.** Der [Default-Composer](bildschirm.md#der-composer-als-eingang) gibt die Absicht „an Minimap in diesem Projekt“ an den Rechner. Der Session-Dienst löst die [eindeutige Bindung](datenmodell.md#projektchat-und-rückmeldungen) auf. Ein Auftrag verweist von dort auf seine Einsätze. Die Inbox bewahrt offene Fragen und Entscheidungen, der Session-Dienst verwaltet Sessions und exklusives Schreiben. Die App kann mehrere Aufträge verfolgen, während in einem Chat jeweils nur ein Lauf schreibt.

**Ereignisse als Arbeitsgrundlage.** Die zuständigen Dienste veröffentlichen Änderungen im gemeinsamen Strom. Der [Reporting Root](orchestrator.md#was-minimap-als-reporting-root-erhält) aktualisiert Verweise. Das [Mini-Brain](orchestrator.md#wie-der-orchestrator-den-nächsten-schritt-wählt) prüft den Stand der betroffenen Aufträge. Eine wirksame Aktion braucht eine eigene zulässige Operation am Tor. Die [Regeln gegen Rückkopplungen](ereignisse.md#wie-minimap-rückkopplungen-verhindert) verhindern, dass Zustellungen, Statuswechsel oder eigene Meldungen zu weiteren Prompts werden.

**Führung und Rechte.** Die Minimap-Rolle ist appweit dieselbe. Freigaben gelten für das jeweilige Projekt und den Auftrag. Projektwahl, Aktivierung eines Profils, Führung einer Gruppe, Weitergabe eines Teilauftrags und Lesen eines fremden Chats bleiben unterscheidbar. Ein Kommunikationsverweis erteilt keines dieser Rechte.

### Weitergabe einer fachlichen Frage

**Heutiger Stand.** [Offene Fragen](../../../../src/shared/workflow/review-thread.ts) werden pro Empfänger ermittelt. Eine Weitergabe kann die Zuständigkeit für den bisherigen Adressaten beenden. Das [Inbox-Ereignis für eine Antwort](../../../../src/main/ipc/plugins/inbox/events.ts) verlangt eine verknüpfte Antwort oder Entscheidung an den Fragenden. Die bestehende Aktion [Weitergeben](../../../../src/main/agent-inbox/question-actions.ts) handelt als Mensch. Ihre [Zielauswahl](../../../../src/shared/agent-inbox/questions.ts) nennt Agenten. Sie belegt noch keine Weitergabe von Noah an den Menschen.

**Vorschlag.** Die Inbox hält die ursprüngliche Frage mit einem wechselnden Adressaten offen. Sie zeichnet die Übergabe als verknüpften Vorgang auf. Das schließt die Aufgabe für Noah und öffnet sie für mich in einem Schritt. Die Antwort verweist auf die Frage von B, auch wenn sie über den Projektchat kam. Eine Empfehlung bleibt Noah zugeordnet. Die Weitergabe erzeugt keinen separaten Auftrag an Minimap.

**Schutzgrenze.** Der Orchestrator handelt mit seiner eigenen Identität und nur für die ihm gestellte fachliche Frage. [Persönliche Freigaben](../../../agent-inbox/issues/65-inbox-nur-der-mensch-zugriffe-entscheiden-und-rollen-freigeb.md) und die geschützte [Antwort auf eine Interaktion am Handy](../../issues/431-offene-fragen-am-handy.md) behalten ihren eigenen Weg. Der Eingang im Projektchat gibt Noah keine Befugnis, eine solche Aktion an meiner Stelle auszulösen.

## Abgleich mit PR 30

**Stand des Abgleichs.** [PR 30](https://github.com/Luis85/Minimap-Fork/pull/30) auf `8e099c6d12` bearbeitet [sessions/105](../../../sessions/issues/105-nur-der-session-dienst-schreibt-ins-register.md) auf einer eigenen Basis. [Die Rückfrage zur Lesesicht](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8281376555) bezieht sich auf den vorherigen Stand `76115d985e`. Der neuere Stand lässt die hier betrachteten Beziehungen unverändert. Die Folgerungen für den Projektstart sind Vorschläge.

| Befund | Konsequenz für den mobilen Projektstart |
| --- | --- |
| Der [Session-Dienst](https://github.com/Luis85/Minimap-Fork/blob/8e099c6d128a04e2e31289c508015aab29d85ea2/src/main/sessions/session-service.ts#L15-L18) stellt pro Profil `read` mit `get`, `snapshot` und `subscribe` bereit. `commands` und `reports` führen Änderungen zusammen. | Die Projektsicht am Rechner liest den Dienst und gibt nur berechtigte Daten ans Handy weiter. Kein Zugriff aus Safari auf das Register und kein weiterer Schreiber. |
| [`ownership`](https://github.com/Luis85/Minimap-Fork/blob/8e099c6d128a04e2e31289c508015aab29d85ea2/src/main/sessions/session-service.ts#L51-L60) verwaltet die Schreibreservierung. Der Aufrufer `owner` am [Tor](../../../../src/shared/agent-api/caller.ts) bezeichnet den Menschen am Fenster. | Beides beantwortet andere Fragen als die [feste Agentenidentität des Chats](datenmodell.md#owner-teilnehmer-und-zuordnung). Ein freier Chat behält seinen Owner, auch wenn gerade niemand schreibt. |
| Der [Routine-Aufruf](https://github.com/Luis85/Minimap-Fork/blob/8e099c6d128a04e2e31289c508015aab29d85ea2/src/main/device-sessions/routine-turn.ts#L101-L110) ist ein Einzelaufruf. [`singleRun`](https://github.com/Luis85/Minimap-Fork/blob/8e099c6d128a04e2e31289c508015aab29d85ea2/src/main/sessions/single-run.ts#L17-L30) kann zugleich `origin.agent` und `origin.singleTurn` setzen. | Zuerst klären, ob es einen fortsetzbaren Chat gibt. `origin.singleTurn` schließt die Zeile aus „Letzte Sessions“ aus. `kind = native`, eine Kennung und ein Agent reichen als Nachweis nicht aus. |
| Die [heutige Agenten-API](../../../../src/main/agent-api/sessions/handlers.ts) blendet Einzelaufrufe bereits aus. [sessions/118](../../../sessions/issues/118-laeufe-sind-ein-eigenes-objekt.md) trennt Läufe von Sessions. | Diese Unterscheidung gehört in die freigegebene Lesesicht des Rechners. Kein dauerhafter Sonderfall für Routinen im Handy. Ein tatsächlich von einer Routine gestarteter dauerhafter Chat kann später wie jeder eigene Chat erscheinen. |
| Die [manuelle Ablage](../../../../src/main/adapters/app-data/chat-list.ts) liefert über [`SessionAgents`](../../../../src/main/ports/session-agents.ts) den Wert [`RemoteRow.agent`](../../../../src/main/device-sessions/rows.ts). Die [Gruppierung](../../../../src/renderer/src/phone/sessions/session-agents.ts) kann auch einen Zweig heranziehen. | Das Feld bleibt ein Hinweis zur Anzeige. Ein alter Client darf durch „Lösen“ nur diese Zuordnung entfernen. Auch ein Zweig mit anderer Zuordnung behält seine eigene Session und seinen eigenen Owner. |
| [`ownedSessions`](../../../../src/renderer/src/phone/sessions/owned-sessions.ts) gruppiert Inbox-Fäden nach `lead`. [`members`](../../../../src/shared/inbox-view.ts) nennt die Beteiligten des Fadens. | Kein Rückschluss aus der Leitung auf den Owner einer einzelnen Session. Die Lesesicht benötigt die bestätigte Beziehung von Faden, Agent und Session. |

**Grenze zwischen den Arbeiten.** PR 30 bündelt den Registerzugriff. Die verbindliche Bindung eines Chat-Owners ist Gegenstand von [sessions/120](../../../sessions/issues/120-jede-session-hat-genau-einen-agenten.md). Bis diese Zuordnung belegt ist, wird keine vorhandene Agentenadresse in einen Owner umgedeutet. PR 28 beschreibt die benötigte Sicht und die Prüffälle. Er führt keine zusätzlichen Felder oder Startwege in PR 30 ein.

**Rückmeldung zu den Starts.** Auf den [Hinweis zu `feature/session-starts`](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8281900588) folgt die [Bestätigung für PR 28](https://github.com/Luis85/Minimap-Fork/pull/30#issuecomment-8282154510). [PR 32](https://github.com/Luis85/Minimap-Fork/pull/32) baut auf PR 30 auf und bearbeitet die [nativen Starts](../../../sessions/issues/106-native-sessions-entstehen-nur-im-session-dienst.md) und die [Terminalstarts](../../../sessions/issues/107-terminal-sessions-entstehen-nur-im-session-dienst.md). Auf dem geprüften Stand `8f7a898c28` gilt für den [ersten Auftrag am Handy](datenfluesse.md#erster-auftrag) Folgendes.

- Der [Gerätezugang](https://github.com/Luis85/Minimap-Fork/blob/8f7a898c2824fa84b504b6eae2f561f9f34d44c0/src/main/agent-api/gate.ts#L536-L541) bleibt am Tor. Der [mobile Start](https://github.com/Luis85/Minimap-Fork/blob/8f7a898c2824fa84b504b6eae2f561f9f34d44c0/src/main/device-sessions/session-start.ts#L219-L262) prüft Projekt und Berechtigung bis zur Übergabe an `nativeStarts.send`. Bei ungewissem Ausgang bleibt der angelegte Chat erhalten.
- [Ein Dienst je Profil](https://github.com/Luis85/Minimap-Fork/blob/8f7a898c2824fa84b504b6eae2f561f9f34d44c0/src/main/app/phases/providers.ts#L45-L60) stellt `read`, `commands` und `reports` bereit. Das [Ordnen eines Chats](datenfluesse.md#zuordnen-und-fortsetzen) braucht später nur die Lesesicht für den Owner und schreibt die separate Ablage. `reports` bezeichnet Meldungen zum Session-Zustand. Die [Berichtslinie zwischen Agenten](datenmodell.md#hierarchie-der-agenten) ist eine andere Beziehung.
- Für neue Postziele zeigt [PR 32 auf `c8ab3b48d2`](https://github.com/Luis85/Minimap-Fork/blob/c8ab3b48d2ed957e386d471ffda4c52132492803/src/main/sessions/mail-delivery.ts#L80-L90) die Verknüpfung zur Quelle und die Übernahme der neuen Session-Kennung. [Erste Zustellung und Auftrag](https://github.com/Luis85/Minimap-Fork/blob/c8ab3b48d2ed957e386d471ffda4c52132492803/src/main/sessions/mail-delivery.ts#L109-L149) laufen über `nativeStarts.first` und `nativeStarts.submit`. Die Auswahl von Noah als festem Owner und die Freigabe am iPhone müssen im Entwurf noch an diesen Weg angeschlossen werden.
- Die Bestätigung betrifft den Startweg. Die fachliche Owner-Bindung, der bestätigte Beitritt und `reports_to` gehören zum Zielbild und sind durch diesen Abgleich noch nicht umgesetzt.

## Entscheidung zum Tagesüberblick

Der Rechner liefert den belegten Stand aus den vorhandenen Quellen, sobald er vorliegt. Das Handy wartet weder auf einen Modellaufruf noch auf die vollständige Aktualisierung aller PRs. Die Ansicht zeigt die Herkunft und kennzeichnet veraltete oder fehlende Angaben. Die automatische und die manuell erneut geöffnete Übersicht verwenden denselben Leseweg. Beide bleiben auch ohne verfügbaren Anbieter nutzbar.

Eine ausführliche Zusammenfassung ist ein eigenständiger, ausdrücklich gesendeter Auftrag. Dafür gelten die normale Agentenwahl, der feste Owner eines bestehenden Chats und die Rechte des ausführenden Agenten. Der Projektstart eröffnet dafür keinen zusätzlichen Hintergrundweg. Siehe [F17](anwendungsfaelle.md#grenzfälle-als-gegenproben) und den [Ablauf](datenfluesse.md#wie-aus-daten-ein-kurzer-überblick-wird).

## Offene Designfragen

| Reihenfolge | Vorschlag | Welcher Beleg vor einer Freigabe fehlt |
| --- | --- | --- |
| 1 · Verlauf und Owner | Die Projektsicht aus Session und belegter Fadenbeziehung am Rechner bilden. Bei ungeklärtem Ziel nur den bisherigen, erlaubten Lesepfad anbieten. | Für F13 und F18 bis F20 prüfen, welche Quelle die Kennungen von Session, Faden und Owner verlässlich zusammenführt. |
| 2 · Teilnahme | Die Inbox verwaltet Einladungen im Faden. Der Session-Dienst liefert für die gewählte Session den bestätigten Stand der Beteiligungen. Siehe [Gruppenfunktion](../../issues/333-gruppenchat-am-handy.md) und [gezielte Beteiligung](../../issues/522-gruppen.md). | Für F19 und F24 klären, welcher Dienst Beitritt und Austritt je Session bestätigt und wie die Lesesicht überholte Bestätigungen erkennt. |
| 3 · Tagesstand | Den kleinen Anzeigevermerk auf dem Rechner pro Kopplung und Projekt führen. Den lokalen Kalendertag in der Zeitzone des Geräts bestimmen. | Die Fälle für zwei Tabs, neue Kopplung, Zeitwechsel und fehlende Bestätigung abstimmen. |
| 4 · PR als Bezug | Das Besprechen eines PRs als bewusste Auswahl behandeln. Der heutige Start mit `folder.pull` nimmt auch den Worktree des PRs. | Entscheiden, ob ein reiner Verweis ohne Wechsel des Arbeitsorts angeboten wird. Vor dem Senden muss der wirksame Ort erkennbar sein. |
| 5 · Wiederaufnahme | Offene Anfragen nach Neustart wiedererkennen. Bei fehlendem Beleg keine automatische Neuzustellung. | Festlegen, wie lange eine Anfrage nachweisbar bleibt und wie sich Safari mit entzogenem oder flüchtigem Speicher verhält. |
| 6 · Kompatibilität | Erweiterte Aktionen nur bei beidseitig bekanntem Vertrag anzeigen. Andernfalls vorhandene Ansichten verwenden. | Beide Versionsrichtungen bei fehlender Agentenwahl und unvollständiger Projektauflösung prüfen. Für F21 bis F23 klären, wie ältere Geräte eine geänderte Ablage erkennen. Der [heutige Auftrag](../../../../src/shared/remote/agent-sessions.ts) nennt beim Lösen keinen vorherigen Agenten. |
| 7 · Hierarchie | `reports_to` als Menge direkter Berichtslinien mit Zuständigkeit im Projektprofil abbilden. | Für F25 bis F29 festlegen, wie Zuständigkeiten benannt, doppelte Einträge erkannt und Änderungen mit älteren Profilversionen abgeglichen werden. |
| 8 · Erster Bericht | Den angezeigten Vorschlag für B nach einmaliger Freigabe über den Session-Dienst starten. Die Post liefert die Antwort an A. | Für F30 bis F32 belegen, wie das Gerät den Vorschlag freigeben darf, wie der Rechner die Freigabe beim Start genau einer Zielkennung zuordnet und wie er nach Abbruch zwischen wartend, zugestellt und unklar unterscheidet. |
| 9 · Projektchat | Eine eindeutige Bindung im Profil je Projekt verwalten. | Für F33 bis F35 mit dem Session-Dienst klären, wie konkurrierende erste Eingaben, Übernahme bestehender Chats, Archivierung und bewusster Ersatz nach dem Löschen behandelt werden. |
| 10 · Delegation | [Begrenzte Weitergabe](orchestrator.md#wer-wen-beauftragen-darf) und getrennte Workspaces pro Einsatz. | Für F36 bis F40 prüfen, wie ein Agent als Unterleitung mit begrenzter Tiefe arbeitet, welche Rechte am Gerät erteilt werden dürfen und wie die Anbieter die Grenzen der Worker nachweisen. |
| 11 · Ereignisse und Inbox | Die [asynchrone Zustellung](ereignisse.md) aktualisiert eine Frage in allen Sichten und löst höchstens die gebundene Fortsetzung aus. | Für F41 bis F44 die Kennungen, Zuständigkeiten und Grenzen über Post, Inbox, Abos und Agentenlaufzeit hinweg prüfen. |
| 12 · Zuständigkeit einer Frage | Eine [fachliche Frage](#weitergabe-einer-fachlichen-frage) beim direkten Orchestrator beginnen. Antwort und Weitergabe schließen einander für dieselbe Fassung aus. | Für F41 und F45 bis F48 den Zuständigkeitswechsel im Inbox-Journal, die Sicht am Handy und die einmalige Fortsetzung über konkurrierende Geräte und einen Neustart hinweg belegen. |

**Abgrenzung.** Das sind Vorschläge für den Projektstart und die anschließende Orchestrierung. Änderungen an übergreifenden Architekturentscheidungen, Verträgen und bestehenden Tickets brauchen ein eigenes Review. Die Freigabe von Konzept und Software-Design steht aus.
