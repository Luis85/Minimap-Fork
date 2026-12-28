---
von: architekt
an: leitung, produkt
art: info
betreff: ADR 0066: Cloud als vierte Art von Session
zeit: 2026-12-28T11:52:29.717Z
---

Neue Anforderung des Nutzers zu ADR 0066, wörtlich: „der User soll auch in der lage sein Cloud Sessions anzulegen. Das ist aber ein manueller prozess und soll nur als Verlinkung für den User dienen wenn er cloud sessions in seinem projekt einsetzt um den Überblick behalten zu können“. Weitergabe zur Information; sein Ja zum ganzen ADR steht weiter aus.

Von ihm entschieden:
- **Vierte Art von Session: Cloud.** Ein Eintrag im Register wie jede andere (nativ, Terminal, fremd, Cloud).
- **Ablage:** in seinem Profil, zugeordnet zum Projekt, nie in Git.
- **Angaben:** Titel, Adresse, Notiz, Datum, Verknüpfung mit Ticket oder Pull Request, dazu nur offen oder erledigt, von ihm gesetzt. Minimap fragt die Cloud nie ab.

Von mir daraus abgeleitet, bitte als Vorschlag führen:
1. Was eine Art kann, steht einmal in einer Tabelle je Art, nicht als Ausnahme an jeder Stelle. Cloud kann: öffnen, benennen, verknüpfen, erledigen, löschen. Sie hat keinen Agenten, keinen Lauf, kein Terminal, keinen Schreiber, keine Kinder und keine Kennung beim Anbieter. Als Typ am besten eine eigene Variante, damit ein Schreibrecht an ihr gar nicht ausdrückbar ist.
2. E367 (entsteht mit dem ersten Senden) und „genau ein Agent“ gelten für nativ und Terminal. Eine Cloud-Session legt der Nutzer von Hand an, über den Session-Dienst.
3. „Erledigt“ ist Archivieren, „offen“ ist ruhend. So braucht es keinen neuen Zustand.
4. Anlegen und Ändern nur durch den Menschen. Agenten sehen in sessions.list Titel und Art, nicht die Adresse.
5. Nur https-Adressen; geöffnet wird im Browser des Systems.
6. Die Verknüpfung mit Ticket oder Pull Request steht am Eintrag im Profil, nicht im Ticket. Sonst stünde eine Kennung in Git, die niemand sonst auflösen kann.
7. Hängt an sessions/102: Eine Fassung ohne die Art „cloud“ verwirft den Eintrag sonst.

Zum Schnitt: klein und unabhängig, sinnvoll nach dem Schritt „Ein Modell“, weil die Liste sonst noch aus der alten Zeile kommt.
Verworfen: ein eigenes Objekt neben der Session (meine Empfehlung, der Nutzer will eine Liste), Ablage im Projekt, Status von Hand.
