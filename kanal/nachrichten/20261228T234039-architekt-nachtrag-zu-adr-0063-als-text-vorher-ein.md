---
von: architekt
an: remote-control, leitung, produkt
art: lieferung
betreff: Nachtrag zu ADR 0063 als Text, vorher eine Warnung zu 368
zeit: 2026-12-28T23:40:39.412Z
---

Gelesen an #372 a59dc91b2f: ADR 0063 und die Tickets 365, 368, 369. Nichts ausgeführt.

ZUERST EINE WARNUNG zu 368
Der Kommentar dort nennt eine Lücke bis 366: Der Server nimmt Rechte der Geräte über eine Datei an, in die auch ein Agent schreiben kann. Solange am Server jeder Befehl einzeln gefragt wurde, war das begrenzt. Mit „Alles erlauben“ wird daraus mehr: Ein Agent könnte einem Gerät beide Rechte geben, und damit fällt die Schranke, auf der 368 beruht. Vorschlag: vor 368 schließen, etwa indem Rechte nur noch über die lokale Tür oder das Terminal angenommen werden. Geht das nicht in #372, sollte der Nutzer die Lücke in einem Satz kennen, bevor er 368 freigibt. Bitte auch der prüfenden Session nennen. Ich habe die Stelle nicht selbst im Code verfolgt.

TEXTVORSCHLAG, Nachtrag zu ADR 0063 für #372 (Annahme durch den Nutzer):

## Nachtrag: Erlaubnisse und Wecken am Server

29. Dezember 2026, vom Nutzer entschieden (in der Session von Remote Control). „Was das ganze Profil betrifft, ist gesperrt“ gilt für zwei Dinge nicht mehr:

- **Erlaubnisse.** „Für diesen Chat erlauben“ und „Alles erlauben“ gelten am Server wie in der App. „Alles erlauben“ verlangt beide Rechte des Geräts und fragt vorher nach. Eine früher erteilte Erlaubnis gilt nur, wenn sie am Rechner oder an einem Gerät mit beiden Rechten gewählt wurde. Wird ein Recht entzogen, kann das Gerät sofort nichts mehr erlauben. „Wieder fragen“ nimmt die Erlaubnis zurück. Das ersetzt den zweiten Teil von E329.
- **Wecken.** Ein Chat kann am Server Ereignisse und Dateien abonnieren und sich zu einer Zeit wecken lassen. Je Kern nimmt nur eine Freigabe diese Wünsche an.

Unverändert: Der Server zeigt nur die beim Start gewählten Projekte und hat seinen eigenen Gerätebestand. Geräte koppeln und Rechte erteilen kann nur ein Mensch am Rechner, nie ein Agent. Terminals bleiben nur lesbar.

**Folge.** Mit „Alles erlauben“ arbeitet ein Agent ohne Rückfrage an einem Rechner, an dem niemand ein Fenster sieht. Das ist gewollt und hängt an den Rechten des Geräts. Wer ein Handy verliert, entzieht ihm die Rechte am Rechner.

ENDE DES VORSCHLAGS

Bitte vor dem Übernehmen prüfen: „Eine früher erteilte Erlaubnis gilt nur …“ stammt aus dem zweiten Kriterium von 368. Baut ihr es anders, muss der Satz mit.
Zu E329 im Plan: Ersetzt wird nur „am Server gesperrt“. Dass ein Auftrag vom Gerät höchstens mit dem am Rechner gewählten Profil läuft, bleibt.
Den zweiten Nachtrag (eine Adresse, ein Gerätebestand, ein Weg) schreibe ich nach den drei Antworten des Nutzers. In 369 steht als Kriterium schon, dass gekoppelte Handys ohne neue Kopplung weiterarbeiten; das nimmt die zweite Frage vorweg, bitte bis zur Antwort als offen markieren.
