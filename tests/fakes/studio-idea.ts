const insight = 'Gegenprobe mit zwei Dateien'

/** Antwort der Ersatz-CLI. Erst der Kontext aus v1 und der ergänzten Rückmeldung ergibt v2. */
export function studioDecision(stdin: string) {
  if (stdin.includes('Minimap: studio-interview')) {
    const follow = stdin.includes('Welche Richtung möchtest du verfolgen?')
    const audience = stdin.includes('Was ist heute das Problem?')
    const question = audience
      ? 'Wer erlebt das Problem?'
      : follow
        ? 'Was ist heute das Problem?'
        : 'Welche Richtung möchtest du verfolgen?'
    const key = audience ? 'audience' : follow ? 'problem' : 'direction'
    const body = JSON.stringify({
      text: follow ? '' : 'Vielleicht geht die Idee beim Wechsel verloren.',
      question,
      key,
      choices: follow ? [] : ['Direkt notieren', 'Später sortieren'],
      notes: stdin.includes('Explicit critique request')
        ? [
            {
              key: 'idea',
              kind: 'blind',
              text: 'Was passiert bei einer Unterbrechung?',
              question: 'Wie findest du die Idee wieder?',
              hidden: false
            }
          ]
        : []
    })
    return { kind: 'reply', body }
  }
  if (!stdin.includes('Datei verlassen')) return undefined
  if (stdin.includes('Minimap: studio-research')) {
    return { kind: 'reply', body: JSON.stringify({ insights: [insight] }) }
  }
  if (!stdin.includes('Minimap: studio-clickdummy')) return undefined
  const keepDraft = stdin.includes('Dateiwechsel v1') && stdin.includes('ohne Rückfrage wechseln')
  return { kind: 'reply', body: editor(keepDraft) }
}

function editor(keepDraft: boolean) {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Dateiwechsel v${keepDraft ? 2 : 1}</title></head>
<body>
  <h1>A.txt</h1>
  <textarea aria-label="Text"></textarea>
  <button id="switch">Wechseln</button>
  <dialog><p>Entwurf verwerfen?</p><button id="discard">Verwerfen</button></dialog>
  <script>
    const field = document.querySelector('textarea')
    const question = document.querySelector('dialog')
    const drafts = ['', '']
    let current = 0
    function changeFile() {
      drafts[current] = ${keepDraft ? 'field.value' : "''"}
      current = 1 - current
      field.value = drafts[current]
      document.querySelector('h1').textContent = current ? 'B.txt' : 'A.txt'
    }
    document.querySelector('#switch').addEventListener('click', () => {
      if (${!keepDraft} && field.value) question.showModal()
      else changeFile()
    })
    document.querySelector('#discard').addEventListener('click', () => {
      question.close()
      changeFile()
    })
  </script>
</body></html>`
}
