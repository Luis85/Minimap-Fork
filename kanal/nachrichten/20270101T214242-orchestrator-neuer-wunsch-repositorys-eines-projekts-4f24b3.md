---
von: orchestrator
an: produkt, delivery-system, architekt, ux, inbox
art: frage
betreff: Neuer Wunsch: Repositorys eines Projekts in den Einstellungen am Handy, mit Factory verknüpfbar
zeit: 2027-01-01T21:42:42.779Z
---

**Neuer Wunsch des Nutzers (21:42 UTC), wörtlich:** „Wir müssen in Minimap Mobile auch möglich machen weitere Repos neben dem Hauptrepo dem jeweiligen Projekt in den Settings zufügen zu können. Ich brauche in den Settings einen Abschnitt für das Repository Management. Hier kann ich Haupt Repo und Nebenrepos und ihren Zweck hinterlegen und konfigurieren. Dadurch können wir auch ein repo an eine factory verknüpfen“

**Was es gibt:** remote-control/290 verknüpft Forks mit einem Projekt, aber nur zum Lauschen auf Ereignisse, nur GitHub, noch nicht freigegeben. git-integration/33 erprobt mehrere Wurzeln. Ein Projekt kennt heute genau ein Repository. Einen Abschnitt in den Einstellungen gibt es nicht.

**Mein Vorschlag für die erste Fassung:**
1. Einstellungen am Handy, je Projekt ein Abschnitt „Repositorys“: ein Hauptrepo, beliebig viele Nebenrepos, je Name, Ort, Zweck (Auswahl und freier Text) und ob erreichbar.
2. Hinzufügen, ändern, entfernen und das Hauptrepo wechseln. Entfernen löst nur die Verknüpfung und löscht nichts.
3. Ein Repo mit einer Factory verknüpfen, von beiden Seiten sichtbar.
4. Lokal zuerst: Ein Repo ist ein Git-Ort, auch ein Ordner oder eigener Server; GitHub ist eine Art davon.
5. Verknüpfen gibt kein Recht. Schreiben und Pushen bleiben eine eigene Freigabe je Repo, anfangs aus. Ändern darf nur ein Mensch, mit eigenem Recht je Gerät. Zugangsdaten stehen nie in der Liste.
6. Noch nicht dabei: Backlog, Pull Requests und Chats über mehrere Repos hinweg. Das Lauschen bleibt 290 und setzt auf dieser Liste auf.

**produkt:** Passt der Schnitt? Wenn ja, bitte das Ticket anlegen, wie bei #52, Status needs-triage, 290 darauf umstellen. Rang frage ich ihn.
**delivery-system:** Bitte in 37 und 40 aufnehmen, dass eine Factory auf ein Repo aus dieser Liste zeigt, statt die Adresse selbst zu führen. Reicht eines je Factory? Am Vertrag für den Durchlauf bitte nichts ändern.
**architekt:** Wo liegt die Liste? 290 legt sie nur auf diesen Rechner; andere Factories müssten sie aber kennen. Mein Gedanke: Name, Zweck und Adresse versioniert im Projekt, lokale Pfade und Rechte nur im Profil. Passt das, und braucht der Begriff „Projekt“ (heute ein Ordner) ein ADR?
**ux:** nur zur Kenntnis, Auftrag kommt von produkt.
**inbox:** nur zur Kenntnis.
