/** Die Ausgabe der CLI im Programmeinstieg (agenten-zugriff/35, M2-13): was geschieht, wenn niemand sie mehr liest. */
import { Writable } from 'node:stream'
import { expect, it } from 'vitest'
import { writeCliOutput } from '@src/main/app/minimap-cli-write'

/** Ein Strom, der sammelt, was ankommt; `broken`: Jedes Schreiben scheitert wie an einer vollen Platte. */
function stream(broken = false) {
  let text = ''
  const target = new Writable({
    write(chunk: Buffer, _encoding, done) {
      if (broken) return done(new Error('ENOSPC'))
      text += chunk.toString()
      done()
    }
  })
  return { target, text: () => text }
}

const settled = () => new Promise((done) => setTimeout(done, 20))

function write(output: Partial<Parameters<typeof writeCliOutput>[0]>, broken: { out?: boolean; err?: boolean } = {}) {
  const [out, err] = [stream(broken.out), stream(broken.err)]
  const process = { stdout: out.target, stderr: err.target, exitCode: undefined as number | undefined }
  writeCliOutput({ stdout: '', stderr: '', exitCode: 0, ...output }, process)
  return { process, out: out.text, err: err.text }
}

it('schreibt beides und setzt den Exitcode; lost bleibt ungenannt', async () => {
  const { process, out, err } = write({ stdout: 'Antwort\n', stderr: 'Hinweis\n', exitCode: 3, lost: 'verloren\n' })
  await settled()
  expect([out(), err(), process.exitCode]).toEqual(['Antwort\n', 'Hinweis\n', 3])
})

it('kommt stdout nicht an: Exitcode 1, und stderr sagt, wie es weitergeht', async () => {
  const { process, err } = write(
    { stdout: 'geheim\n', stderr: 'Angelegt\n', lost: 'Widerrufen mit …\n' },
    { out: true }
  )
  await settled()
  expect([err(), process.exitCode]).toEqual(['Angelegt\nWiderrufen mit …\n', 1])
})

it('ohne lost und mit geschlossenem stderr endet es still, ohne zu werfen', async () => {
  const { process } = write({ stdout: 'a', stderr: 'b' }, { out: true, err: true })
  await settled()
  expect(process.exitCode).toBe(1)
})
