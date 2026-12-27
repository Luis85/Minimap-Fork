import { memorySecretStore } from '@tests/fakes/secret-store'
import { secretStoreConformance } from '@tests/secret-store/conformance'

secretStoreConformance('memorySecretStore', () => {
  const store = memorySecretStore()
  return { store, lose: () => store.break('unavailable') }
})
