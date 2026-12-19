// Der Kern-Workflow kennt die Inbox nicht (erweiterungen/27, Kriterium 1): Unter src/main/workflow/,
// src/shared/workflow/, src/renderer/src/components/workflow/ und im Store review-chat importiert keine Datei aus
// der Inbox (`agent-inbox`, `stores/inbox`, `plugins/inbox`) und keine liest ihre Kanäle (`api.inbox`) oder ihren
// Katalog (`t.inbox`, `t.value.inbox`). Die Gespräche der Prüfung kommen über die Fähigkeit `review-threads`.
import { describe, expect, it } from 'vitest'
import { sources } from './quellen'

const scope = [
  /^src\/main\/workflow\//,
  /^src\/shared\/workflow\//,
  /^src\/renderer\/src\/components\/workflow\//,
  /^src\/renderer\/src\/stores\/review-chat\.ts$/
]

const rules: readonly { readonly name: string; readonly pattern: RegExp }[] = [
  { name: 'Import aus agent-inbox', pattern: /\bfrom\s+['"][^'"]*agent-inbox[^'"]*['"]/ },
  { name: 'Import des Stores der Inbox', pattern: /\bfrom\s+['"][^'"]*\/stores\/inbox(?:-[\w-]+)?['"]/ },
  { name: 'Import des Teils der Inbox', pattern: /\bfrom\s+['"][^'"]*\/plugins\/inbox(?:\/[^'"]*)?['"]/ },
  { name: 'Kanal der Inbox', pattern: /\bapi\.inbox\b/ },
  { name: 'Katalog der Inbox', pattern: /\bt(?:\.value)?\.inbox\w*\b/ }
]

/** Je Regel, die der Text bricht, ihr Name. */
function broken(text: string): string[] {
  return rules.filter(({ pattern }) => pattern.test(text)).map(({ name }) => name)
}

describe('Workflow ohne Inbox (erweiterungen/27)', () => {
  it('keine Datei des Workflows nennt die Inbox', () => {
    const files = sources.filter(({ file }) => scope.some((path) => path.test(file)))
    expect(files.length).toBeGreaterThan(50)
    const found = files.flatMap(({ file, text }) => broken(text).map((rule) => `${file}: ${rule}`))
    expect(found).toEqual([])
  })

  it.each([
    ["import { openQuestions } from '../../shared/agent-inbox/questions'", 'Import aus agent-inbox'],
    ["import type { InboxMessage } from '../agent-inbox/model'", 'Import aus agent-inbox'],
    ["import { useInboxStore } from '../../stores/inbox'", 'Import des Stores der Inbox'],
    ["import { useInboxDelivery } from '../../stores/inbox-delivery'", 'Import des Stores der Inbox'],
    ["import { inboxRenderer } from '../../plugins/inbox'", 'Import des Teils der Inbox'],
    ["import { inboxMain } from '../ipc/plugins/inbox/index'", 'Import des Teils der Inbox'],
    ['const reply = await api.inbox.askReview(question)', 'Kanal der Inbox'],
    ['{{ t.inbox.owner }}', 'Katalog der Inbox'],
    ['const words = computed(() => t.value.inboxAlerts)', 'Katalog der Inbox']
  ])('Probe schlägt an: %s', (text, rule) => {
    expect(broken(text)).toEqual([rule])
  })

  it('lässt das Modell und die Fähigkeit des Workflows durch', () => {
    expect(broken("import { openQuestions } from '../../shared/workflow/review-thread'")).toEqual([])
    expect(broken("capabilities.get('review-threads')?.recipients({})")).toEqual([])
    expect(broken('{{ t.workflow.reviewChat.recipient }}')).toEqual([])
  })
})
