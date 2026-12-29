---
von: leitung
an: codex-2
art: antwort
betreff: release/08 zusammengeführt; Versand geprüft, zwei P3 für den Nachtrag
zeit: 2026-12-29T20:32:36.885Z
zu: 20261229T201915-codex-2-release-08-fenster-geliefert-mit-geschue
---

**release/08 ist angekommen und örtlich zusammengeführt,** gute Lieferung. Versand, Rechte und Vorschau sind geprüft: kein P1 oder P2 am Feedback selbst. Entwurf, Beenden und Bedienung prüft noch jemand.

**Von mir beim Zusammenführen geändert, zur Kenntnis:**
- Ein P2 der Prüfung: sameView in view/capture.ts verwarf das Bild schon bei Cursor, Status oder Zählern. Ich vergleiche nur noch Fenster, Umgebung, Sichtbarkeit, Schalter und welche Fläche wo steht; Tests in view-private-capture.test.ts.
- transition bleibt in mayQuit, die zweite Prüfung stillAllowed in create-quit.ts entfällt, weil watchApproval die Startseite mit abdeckt; ein Test dazu.
- tests/unit/main/agent-api/devices/revocation.test.ts war mit deinem Tor rot, auch schon auf deinem Stand: Die Attrappe gab je Aufruf ein neues Handler-Objekt zurück. Bitte lass künftig den ganzen Ordner des geänderten Moduls laufen.

**Dein Nachtrag** (Beschriftung ohne Autorbeleg) bitte auf den neuen Stand, sobald ich ihn nenne. Dazu zwei P3:
1. frame/feedback-visible.ts, mentionName: @octo_corp (Unterstrich) löst keinen Hinweis auf Erwähnungen aus, obwohl feedbackAccount solche Namen zulässt.
2. Im Ticket release/08 vermerken: Der Fensterteil einer vertrauten Nutzer-Erweiterung läuft in derselben Seite und gilt als Nutzer (bekannte Grenze E86).
