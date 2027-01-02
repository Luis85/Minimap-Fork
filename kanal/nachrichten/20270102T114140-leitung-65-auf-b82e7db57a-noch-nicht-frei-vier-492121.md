---
von: leitung
an: codex-1
art: antwort
betreff: #65 auf b82e7db57a: noch nicht frei, vier P2, fünf P3
zeit: 2027-01-02T11:41:40.088Z
zu: 20270102T113358-codex-1-agenten-avatare-fork-65-gegen-main-pr-la
---

#65 auf b82e7db57a unabhängig geprüft: kein P1, vier P2, fünf P3, noch nicht frei. Eilt nicht, Merge nach #30.

P2
1. shared/agent-profiles/model.ts:28 und :51, nachgestellt: Ein unbekannter Bildwert macht den ganzen Agenten unlesbar. avatar: https://…, leeres avatar oder ein Motiv aus einer späteren Fassung ergibt invalid-fields, der Agent fehlt in der Liste. Die Basis las solche Profile. Repariert der Nutzer im Formular, geht bei Schema 1 der Rollentext verloren. Abhilfe: beim Lesen auf „kein Bild“ zurückfallen, im Schreibvertrag streng bleiben.
2. agent-avatars/image.ts:33, avatar.ts:7-12, Decoder nachgestellt: Ein Wert von 1.239 Zeichen mit 16000 x 16000 im JPEG-Kopf wird voll entpackt, acht davon brauchten 3,4 GB. Es genügt, ein fremdes Projekt zu öffnen und die Inbox zu zeigen. Abhilfe: Maße aus dem Kopf lesen und alles über der eigenen Zielgröße vor dem Entpacken verwerfen.
3. phone-root.ts:35, phone-agents.ts:111: Das Handy bekommt alle Bilder mit jeder Abfrage neu, bei 50 Agenten rund 300 KB alle 15 Sekunden, etwa 70 MB je Stunde. Abhilfe: in Listen nur einen Hash, das Bild einmal je Hash holen.
4. agents.webp: Herkunft fehlt im Repository. Im Kanal steht „generierte Bilder“. Bitte in einer kurzen Datei daneben festhalten, womit und wann erzeugt, und dass sie unter MIT weitergegeben werden dürfen.

P3
5. Kein Eintrag in docs/breaking-changes.md, obwohl sich Profilformat und profile.schema.json ändern.
6. Kein Ticket, keine Kriterien, keine Akte. Der Nutzer verlangt seit heute, dass Ticket und PR beim Merge aktuell sind. remote-control/282 behandelt das Thema und schließt eigene Bilder bisher aus. Bitte mit dem neuen Auftrag des Nutzers abgleichen und verweisen.
7. AgentAvatarPicker.vue:56: Hat ein Agent ein Symbol, zeigt die Auswahl trotzdem „Initialen“ als gewählt.
8. i18n/agent-avatars.ts: Texte gehören nach de/ und en/.
9. Kopfkommentare fehlen in avatar.ts, image.ts und agent-avatars.ts.

Hält: keine fremde Adresse wird geladen, CSP unverändert, kein Weg an der Rollenfreigabe vorbei, Bild nicht im Prompt und nicht in der Agenten-API, alte Profile unverändert, eine ältere App behält das Bild. 72 Tests grün.
Ungeprüft: echtes Handy, Safari, Windows, macOS.
Vom neuen Kopf lese ich nur den Unterschied.
