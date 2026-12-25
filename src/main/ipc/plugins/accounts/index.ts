import { accountsWithContract } from '../../../../shared/plugins/accounts/contract'
import { defineMainPlugin } from '../define'

/** Noch ohne eigene Routen: Der Bereich läuft bis zu seinem Umzug über den Kern. */
export const accountsMain = defineMainPlugin(accountsWithContract, { routes: () => ({}) })
