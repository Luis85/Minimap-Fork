<script setup lang="ts">
/**
 * Eine Zeile der Kontenliste (mehrere-konten/06, Q7, Q13; Entwurf aus mehrere-konten/05): Name, Ordner und
 * Kontingentfenster, Kontozustand als Wort und die Aktionen. Umbenennen geschieht in der Zeile, Entfernen fragt darunter
 * nach; läuft noch eine Session des Kontos, steht dort der Grund. Das erste Konto lässt sich nur umbenennen. „Anmelden …“
 * und „Abmelden“ kommen als erste Aktionen dazu (mehrere-konten/07).
 */
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import type { AccountReason, AccountView } from '../../../../shared/accounts/account'
import { nameTaken } from '../../../../shared/accounts/register'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import { stateWord } from '../../settings/accounts'
import { useAccountsStore } from '../../stores/accounts'

const props = defineProps<{
  account: AccountView
  accounts: readonly AccountView[]
  quota: string
  form: 'rename' | 'remove' | undefined
}>()
const emit = defineEmits<{ open: [form: 'rename' | 'remove']; close: []; removed: [] }>()
const t = useMessages()
const words = computed(() => t.value.accounts)
const store = useAccountsStore()
const problemId = useId()
const name = ref('')
const busy = ref(false)
const problem = ref<string>()
const field = useTemplateRef<HTMLInputElement>('field')
const keep = useTemplateRef<HTMLButtonElement>('keep')
const renameButton = useTemplateRef<HTMLButtonElement>('rename-button')
const removeButton = useTemplateRef<HTMLButtonElement>('remove-button')

const state = computed(() => stateWord(words.value, props.account.state, currentLocale()))
const detail = computed(() => [props.account.folder, props.quota].filter(Boolean).join(' · '))
const taken = computed(() =>
  nameTaken(props.accounts, { provider: props.account.provider, name: name.value.trim() }, props.account.id)
)
const nameProblem = computed(() => (taken.value ? words.value.reasons['duplicate-name'] : problem.value))

watch(name, () => (problem.value = undefined))
watch(
  () => props.form,
  async (form, before) => {
    problem.value = undefined
    if (form === 'rename') name.value = props.account.name
    await nextTick()
    if (form === 'rename') {
      field.value?.focus()
      return field.value?.select()
    }
    if (form === 'remove') return keep.value?.focus()
    // Nur ein Formular, das den Fokus mitnahm, gibt ihn seinem Knopf zurück.
    if (document.activeElement && document.activeElement !== document.body) return
    ;(before === 'rename' ? renameButton : removeButton).value?.focus()
  }
)

const refusal = (reason: AccountReason, running?: number): string =>
  running ? words.value.running(props.account.name, running) : words.value.reasons[reason]

async function rename(): Promise<void> {
  const wanted = name.value.trim()
  if (!wanted || taken.value || busy.value) return
  if (wanted === props.account.name) return emit('close')
  busy.value = true
  const result = await store.rename(props.account.id, wanted)
  busy.value = false
  if ('reason' in result) problem.value = refusal(result.reason)
  else emit('close')
}
async function remove(): Promise<void> {
  busy.value = true
  const result = await store.remove(props.account.id)
  busy.value = false
  if ('removed' in result) return emit('removed')
  problem.value = refusal(result.reason, result.running)
  await nextTick()
  keep.value?.focus()
}
</script>

<template>
  <li class="switch-row account-row" :data-account="account.id">
    <div class="switch-line">
      <span class="account-name">
        <input
          v-if="form === 'rename'"
          ref="field"
          v-model="name"
          type="text"
          maxlength="60"
          :aria-label="words.name"
          :aria-invalid="!!nameProblem"
          :aria-describedby="nameProblem && problemId"
          @keydown.enter.prevent="rename()"
          @keydown.escape.stop="emit('close')"
        />
        <strong v-else>{{ account.name }}</strong>
        <small v-if="form === 'rename' && nameProblem" :id="problemId" class="problem" role="status">{{
          nameProblem
        }}</small>
        <small v-else class="account-detail">{{ detail }}</small>
      </span>
      <span class="account-state">{{ state }}</span>
      <span class="account-actions">
        <template v-if="form === 'rename'">
          <button class="button quiet" type="button" @click="emit('close')">{{ t.sessionDialogs.cancel }}</button>
          <button class="button" type="button" :disabled="busy || taken || !name.trim()" @click="rename()">
            {{ words.save }}
          </button>
        </template>
        <template v-else>
          <button
            ref="rename-button"
            class="button quiet"
            type="button"
            :aria-label="words.renameOf(account.name)"
            @click="emit('open', 'rename')"
          >
            {{ words.rename }}
          </button>
          <button
            v-if="!account.first"
            ref="remove-button"
            class="button quiet"
            type="button"
            :aria-label="words.removeOf(account.name)"
            @click="emit('open', 'remove')"
          >
            {{ words.remove }}
          </button>
        </template>
      </span>
    </div>
    <div v-if="form === 'remove'" class="settings-confirm" @keydown.escape.stop="emit('close')">
      <span role="alert">{{ problem ?? words.removeQuestion(account.name) }}</span>
      <button ref="keep" class="button quiet" type="button" @click="emit('close')">
        {{ problem ? words.close : t.sessionDialogs.cancel }}
      </button>
      <button v-if="!problem" class="button danger" type="button" :disabled="busy" @click="remove()">
        {{ words.remove }}
      </button>
    </div>
  </li>
</template>

<style scoped>
.account-name {
  display: grid;
  min-width: 0;
}
.account-name strong {
  font-weight: 500;
  overflow-wrap: anywhere;
}
.account-name small {
  color: var(--muted);
  font-size: var(--text-s);
  overflow-wrap: anywhere;
}
.account-name .problem {
  color: var(--red);
}
.account-name input {
  max-width: 24em;
}
.account-detail {
  font-variant-numeric: tabular-nums;
}
.account-actions {
  display: flex;
  flex-wrap: nowrap;
  justify-content: flex-end;
  gap: 6px;
}
.settings-confirm {
  grid-column: 1 / -1;
}
@container settings (max-width: 720px) {
  .account-row .switch-line {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .account-state {
    max-width: 12em;
    text-align: end;
  }
  .account-actions {
    flex-wrap: wrap;
    grid-column: 1 / -1;
    justify-content: flex-start;
  }
}
</style>
