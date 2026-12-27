import { expect, it } from 'vitest'
import { jsonOpenProjects } from '@src/main/adapters/app-data/open-projects'
import { APP_FILES } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'

it('behält die offenen Projekte über den Neustart', () => {
  const { appData } = memoryAppData()
  expect(jsonOpenProjects(appData).read()).toEqual([])
  jsonOpenProjects(appData).save([absolutePath('/a'), absolutePath('/b')])
  expect(jsonOpenProjects(appData).read()).toEqual(['/a', '/b'])
  jsonOpenProjects(appData).save([])
  expect(jsonOpenProjects(appData).read()).toEqual([])
})

it('übergeht unlesbare Einträge', () => {
  const stored = { entries: [{ path: '/a' }, { path: 3 }, 'x'] }
  expect(jsonOpenProjects(memoryAppData({ [APP_FILES.openProjects]: stored }).appData).read()).toEqual(['/a'])
})
