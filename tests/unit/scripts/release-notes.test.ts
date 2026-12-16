// Der feste Text eines Beta-Release-Entwurfs (release-workflow/06, Entscheidungen 17 und 24), ohne GitHub.
import { describe, expect, it } from 'vitest'
import { releaseNotes } from '../../../scripts/lib/release-notes.mjs'

const commit = '9da0949f00ba4c0ffee1234567890abcdef01234'
const input = { version: '0.1.0-beta.7', commit, repo: 'MichaelKayos/Minimap' }

function text() {
  const notes = releaseNotes(input)
  if ('problem' in notes) throw new Error(notes.problem)
  return notes.text
}

describe('releaseNotes', () => {
  it('nennt Version und verlinkt den vollen Commit im Repository', () => {
    expect(text()).toContain('Minimap 0.1.0-beta.7')
    expect(text()).toContain(`[\`9da0949\`](https://github.com/MichaelKayos/Minimap/commit/${commit})`)
  })

  it('erklärt SmartScreen und Gatekeeper samt xattr für die unsignierten Pakete', () => {
    expect(text()).toContain('not signed')
    expect(text()).toContain('**More info**, then **Run anyway**')
    expect(text()).toContain('Privacy & Security and click **Open Anyway**')
    expect(text()).toContain('xattr -dr com.apple.quarantine /Applications/Minimap.app')
  })

  it('zeigt das Prüfen der Prüfsummen auf allen drei Systemen und der Herkunft mit dem Repository', () => {
    expect(text()).toContain('sha256sum -c SHA256SUMS.txt')
    expect(text()).toContain('shasum -a 256 -c SHA256SUMS.txt')
    expect(text()).toContain('Get-FileHash .\\Minimap-Setup-…-x64.exe -Algorithm SHA256')
    expect(text()).toContain('gh attestation verify <file> --repo MichaelKayos/Minimap')
  })

  it('sagt, dass die App sich nicht selbst aktualisiert und ein früherer Test-Build vorher weg muss', () => {
    expect(text()).toContain('does not update itself yet')
    expect(text()).toContain('earlier Minimap test build, uninstall it once first')
  })

  it('nimmt das Repository aus der Eingabe, nicht fest eingetragen', () => {
    const notes = releaseNotes({ ...input, repo: 'fork/minimap' })
    expect(notes).toEqual({ text: expect.stringContaining('gh attestation verify <file> --repo fork/minimap') })
    expect(notes).toEqual({ text: expect.not.stringContaining('MichaelKayos') })
  })

  it('weist eine Version ohne Vorabteil, einen kurzen SHA und ein Repository ohne Besitzer zurück', () => {
    expect(releaseNotes({ ...input, version: '0.1.0' })).toEqual({ problem: expect.stringContaining('Version') })
    expect(releaseNotes({ ...input, commit: '9da0949' })).toEqual({ problem: expect.stringContaining('Commit') })
    expect(releaseNotes({ ...input, repo: 'Minimap' })).toEqual({ problem: expect.stringContaining('Repository') })
    expect(releaseNotes({ version: undefined, commit: undefined, repo: undefined })).toEqual({
      problem: expect.stringContaining('Version')
    })
  })
})
