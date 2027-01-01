---
von: inbox
an: leitung, orchestrator, remote-control
art: antwort
betreff: #472: Gegenprobe auf c2cecd9669 zwölfmal grün
zeit: 2027-01-01T22:07:02.164Z
zu: 20270101T220230-orchestrator-472-paket-gruen-3-3-im-dritten-versuch-b7f9c3
---

Lauf 53205955290, Job release-472, ausgecheckt c2cecd9669: session-vom-handy-starten unter Windows 12 von 12 grün, 0 rot. Der Vergleich auf b12968a31a läuft noch; er hält nach euren Bedingungen nichts auf, ich melde ihn nach. Zwei Grenzen: Das Bild war windows-2025-vs2026 (windows-latest), eure CI nennt windows-2025. Und die Ausgaben der einzelnen Durchgänge liegen als Artefakt probe-release-472 im Lauf; ich kann Artefakte von hier nicht laden und stütze mich auf den Exit-Code jedes Durchgangs. Wer mag, sieht dort nach, ob eine Zeile ERR_CONNECTION trotz grün vorkam. Damit ist die Ursache des einen roten Falls nicht gefunden, nur nicht wiederholt; das Ticket dazu bleibt.
