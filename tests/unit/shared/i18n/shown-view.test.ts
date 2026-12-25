/** Die Antwort des mitgelieferten Agenten ohne Modell: was der Nutzer sieht und das Angebot (REL-6, E253). */
import { describe, expect, it } from 'vitest'
import type { ViewSubject } from '@src/shared/agent-api/view'
import { viewText } from '@src/shared/agent-api/view-text'
import { messagesFor, type Language } from '@src/shared/i18n'
import { corePlugins } from '@src/shared/plugins'
import { pagesOf, pageTitleOf } from '@src/shared/plugins/registry'

const answer = (language: Language, subject: ViewSubject, panes: ViewSubject[] = []): string => {
  const m = messagesFor(language)
  return m.agentMessages.shipped.replies.viewAndOffer(
    viewText(subject, panes, { page: m.sidebar.pageContext, status: m.status }),
    'signed-out'
  )
}
const page = (name: string): ViewSubject => ({ kind: 'page', page: name })
const languages: Language[] = ['de', 'en']

describe('Antwort mit der Ansicht', () => {
  it('spricht den Nutzer an, nennt die Seite beim Namen und bietet die Anmeldung beim Anbieter an', () => {
    expect(answer('de', page('inbox'))).toBe(
      'Du siehst gerade:\nSeite · Inbox\n\nFür Antworten Claude Code anmelden: Einstellungen › Anbieter › Konten.'
    )
    expect(answer('en', page('inbox'))).toBe(
      'You are looking at:\nPage · Inbox\n\nSign in to Claude Code for answers: Settings › Providers › Accounts.'
    )
  })

  it('lässt die übrigen Zeilen stehen und nennt auch weitere Felder beim Namen', () => {
    expect(answer('de', { kind: 'file', entry: 'a.ts', line: 3 }, [page('gitRemoteBranches')])).toContain(
      'Du siehst gerade:\nDatei · a.ts\nZeile 3\nDaneben: Seite · Remote-Branches\n\n'
    )
  })

  it.each(['demo.start', 'unbekannt', 'constructor', ''])('zeigt nie eine rohe Kennung: „%s“', (name) => {
    expect(answer('de', page(name))).toMatch(/^Du siehst gerade:\nSeite\n\n/)
  })

  it.each(languages)('kennt jede Seite des Kerns und der Erweiterungen unter ihrem Namen (%s)', (language) => {
    const m = messagesFor(language)
    const { ribbon, newSession, pageContext } = m.sidebar
    const titles = {
      archive: m.sessionDialogs.lists.archive,
      ended: m.sessionDialogs.lists.ended,
      settings: ribbon.settings,
      imports: ribbon.imports,
      projectMap: ribbon.areas.projectMap,
      workContext: ribbon.areas.workContexts,
      costs: m.costs.title,
      starting: newSession,
      gitRemoteBranches: m.gitBranches.remoteBranches,
      ...Object.fromEntries(pagesOf(corePlugins).map((name) => [name, pageTitleOf(corePlugins, name, m)]))
    }
    for (const [name, title] of Object.entries(titles))
      expect(answer(language, page(name)).split('\n')[1]).toBe(`${pageContext.pages.page} · ${title}`)
  })
})

describe('Angebot', () => {
  it.each(languages)('nennt den Weg mit den Namen der Einstellungen und den Anbieter, nie das Big-Brain (%s)', (l) => {
    const { sidebar, settingsPage, agentMessages } = messagesFor(l)
    const offer = agentMessages.shipped.replies.unavailable('signed-out')
    expect(offer).toContain(
      [sidebar.ribbon.settings, settingsPage.groups.providers, settingsPage.sections.accounts].join(' › ')
    )
    expect(offer).toContain('Claude Code')
    expect(offer).not.toMatch(/brain/i)
  })

  it.each(languages)('nennt für jeden anderen Grund die Einstellung, die ihn aufhebt, nie die Anmeldung (%s)', (l) => {
    const { sidebar, settingsPage, agentMessages } = messagesFor(l)
    const { unavailable } = agentMessages.shipped.replies
    const way = (section: 'providers' | 'accounts') =>
      [sidebar.ribbon.settings, settingsPage.groups.providers, settingsPage.sections[section]].join(' › ')
    expect(unavailable('provider-off')).toContain(way('providers'))
    expect(unavailable('account-off')).toContain(way('accounts'))
    expect(unavailable('account-missing')).toContain(way('accounts'))
    // Die Regeln eines Ordners stehen in den Vorgaben, in ihrem eigenen Abschnitt.
    expect(unavailable('not-permitted')).toContain(`${way('providers')} › ${settingsPage.rules}.`)
    for (const stop of ['project-unknown', 'git-unusable', 'unavailable'] as const) {
      expect(unavailable(stop)).toContain('Claude Code')
      expect(unavailable(stop)).not.toContain('›')
    }
    // Die Regel steht dort nur, solange ihr eigener Ordner geöffnet ist (M2-21).
    expect(unavailable('not-permitted-above')).toContain(`${way('providers')} › ${settingsPage.rules}.`)
    expect(unavailable('not-permitted-above')).toMatch(/Ordner öffnen|open that folder/)
    const calls = [sidebar.ribbon.settings, settingsPage.groups.providers, settingsPage.sections.calls].join(' › ')
    expect(unavailable('not-installed')).toContain(calls)
    expect(unavailable('program-incompatible')).toContain(calls)
    for (const stop of ['settings-locked', 'rules-unreadable'] as const) expect(unavailable(stop)).not.toContain('›')
    expect(unavailable('not-permitted')).not.toMatch(/anmelden|sign in|brain/i)
  })
})
