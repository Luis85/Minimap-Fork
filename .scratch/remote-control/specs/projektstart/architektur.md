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
    G -->|Starten oder antworten| S["Session-Dienst"]
    S --> R
    S --> L["Anbieter"]
    P --> X["GitHub oder Azure DevOps"]
```

Die Pfeile zeigen fachliche Abhängigkeiten des Vorschlags. Das Tor lässt je Aufrufer nur erlaubte Operationen durch. Der Tagesstand ist gerätespezifisch. Der Session-Dienst ist das gemeinsame Ziel für einen zulässigen Start und für die Fortsetzung. Ein Aufruf über CLI oder MCP bedient keine Handyansicht.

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
| Erste Nachricht senden | Projekt, Anfragekennung, Text, gewählter Agent oder Vorgabe, zulässige Startwerte und ggf. PR-Bezug | Genau ein angenommenes Gespräch mit der ersten Nachricht, begründete Ablehnung oder noch unklarer Ausgang. Der tatsächliche Owner kommt mit dem Ergebnis zurück. |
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
| [Projektwahl](../../issues/208-projektauswahl-als-startseite.md), [Rückkehr in den Chat](../../issues/306-chat-knopf-fuehrt-in-den-letzten-chat.md), [Gesamtleiter](../../issues/463-gesamtleiter-auf-der-startseite.md) | Die Projektwahl bleibt davor. Zurück führt zum bestehenden Ziel. Der Überblick gilt nur für das gewählte Projekt. |
| [Hauptchat](../../issues/519-hauptchat.md), [neues Thema](../../issues/520-neustart.md), [Ziele](../../issues/526-zuordnung.md) | Aus Stand 09 übernehmen wir getrennte Entwürfe und eindeutige Ziele. Der Projektstart braucht keinen Hauptchat je Agent. Ein gemeinsamer Faden mit mehreren Agenten ist nach ADR 0066 kein Chat mit wechselndem Owner. |
| [Nachträgliches Anhängen](../../issues/535-bestehende-session-an-einen-agenten-haengen.md) und [fester Agent](../../../sessions/issues/120-jede-session-hat-genau-einen-agenten.md) | Die veränderliche Zuordnung dient der Organisation. Für frühere eigene Chats ohne sicheren Owner sieht das Zielbild `minimap` vor. Ungeklärte oder fremde Einträge nicht beim Auflisten übernehmen. Eine Umstellung darf Berechtigungen weder übertragen noch aus Anzeigenamen ableiten. |
| [Entwürfe](../../../sessions/issues/110-entwuerfe-bekommen-einen-eigenen-platz.md), [erster Auftrag](../../../sessions/issues/111-session-und-erster-auftrag-entstehen-zusammen.md), [Composer ohne Session](../../../sessions/issues/112-der-composer-schreibt-ohne-session.md), [ein Schreiber](../../../sessions/issues/122-alle-fenster-und-geraete-sehen-einen-chat-einer-schreibt.md) | Die Zielregeln gelten auch für den mobilen Entwurf. Die Vorarbeit zur Speicherung auf dem Rechner löst die Ablage auf dem iPhone noch nicht. Der Bildschirm übernimmt keine Zuständigkeit für den Lebenszyklus. |

## Entscheidung zum Tagesüberblick

Der Rechner liefert den belegten Stand aus den vorhandenen Quellen, sobald er vorliegt. Das Handy wartet weder auf einen Modellaufruf noch auf die vollständige Aktualisierung aller PRs. Die Ansicht zeigt die Herkunft und kennzeichnet veraltete oder fehlende Angaben. Die automatische und die manuell erneut geöffnete Übersicht verwenden denselben Leseweg. Beide bleiben auch ohne verfügbaren Anbieter nutzbar.

Eine ausführliche Zusammenfassung ist ein eigenständiger, ausdrücklich gesendeter Auftrag. Dafür gelten die normale Agentenwahl, der feste Owner eines bestehenden Chats und die Rechte des ausführenden Agenten. Der Projektstart eröffnet dafür keinen zusätzlichen Hintergrundweg. Siehe [F17](anwendungsfaelle.md#grenzfälle-als-gegenproben) und den [Ablauf](datenfluesse.md#wie-aus-daten-ein-kurzer-überblick-wird).

## Offene Designfragen

| Reihenfolge | Vorschlag | Welcher Beleg vor einer Freigabe fehlt |
| --- | --- | --- |
| 1 · Verlauf und Owner | Die Projektsicht aus Session und belegter Fadenbeziehung am Rechner bilden. Bei ungeklärtem Ziel nur den bisherigen, erlaubten Lesepfad anbieten. | Mit zwei Chats desselben Agenten, einer alten Zuordnung und einem Faden mit zwei Agenten die richtigen Schreibziele belegen. |
| 2 · Tagesstand | Den kleinen Anzeigevermerk auf dem Rechner pro Kopplung und Projekt führen. Den lokalen Kalendertag in der Zeitzone des Geräts bestimmen. | Die Fälle für zwei Tabs, neue Kopplung, Zeitwechsel und fehlende Bestätigung abstimmen. |
| 3 · PR als Bezug | Das Besprechen eines PRs als bewusste Auswahl behandeln. Der heutige Start mit `folder.pull` nimmt auch den Worktree des PRs. | Entscheiden, ob ein reiner Verweis ohne Wechsel des Arbeitsorts angeboten wird. Vor dem Senden muss der wirksame Ort erkennbar sein. |
| 4 · Wiederaufnahme | Offene Anfragen nach Neustart wiedererkennen. Bei fehlendem Beleg keine automatische Neuzustellung. | Festlegen, wie lange eine Anfrage nachweisbar bleibt und wie sich Safari mit entzogenem oder flüchtigem Speicher verhält. |
| 5 · Kompatibilität | Erweiterte Aktionen nur bei beidseitig bekanntem Vertrag anzeigen. Andernfalls vorhandene Ansichten verwenden. | Beide Versionsrichtungen mit fehlender Agentenwahl und unvollständiger Projektauflösung durchgehen. Kein stiller Start als falscher Agent. |

**Abgrenzung.** Das sind Vorschläge für diesen Bildschirm. Änderungen an übergreifenden Architekturentscheidungen, Verträgen und bestehenden Tickets brauchen ein eigenes Review. Die Freigabe von Konzept und Software-Design steht aus.
