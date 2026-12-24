<script setup lang="ts">
/**
 * Das Anmelden des gewählten Kontos im Startdialog (mehrere-konten/08, Q18, D14): Bietet die CLI neben dem Abo die
 * Console an, wählt der Nutzer zuerst; dann läuft ihr Befehl im Terminal. `done` kommt mit dem danach gelesenen
 * Zustand, der allein entscheidet, ob der Start weitergeht. Schließt der Teil, endet der Befehl.
 */
import { computed, onMounted, ref } from 'vue'
import type { AccountState, AccountView } from '../../../../shared/accounts/account'
import type { LoginMethod } from '../../../../shared/accounts/login'
import { useMessages } from '../../composables/use-i18n'
import { loginBlocked, loginProblem, type LoginOutcome } from '../../settings/accounts'
import { useAccountsStore } from '../../stores/accounts'
import LoginTerminal from '../terminal/LoginTerminal.vue'

const props = defineProps<{ account: AccountView }>()
const emit = defineEmits<{ done: [state: AccountState | undefined]; cancel: [] }>()
const t = useMessages()
const words = computed(() => t.value.accounts)
const methods = ref<readonly LoginMethod[]>([])
const method = ref<LoginMethod>()
const problem = ref('')
const running = computed(() => !!method.value && !problem.value)

onMounted(async () => {
  const options = await useAccountsStore().loginOptions(props.account.id)
  problem.value = loginBlocked(words.value, 'sign-in', options)
  if ('reason' in options) return
  methods.value = options.methods
  if (options.methods.length === 1) method.value = options.methods[0]
})

function ended(outcome: LoginOutcome): void {
  if ('done' in outcome && outcome.done && outcome.state?.kind !== 'signed-out') return emit('done', outcome.state)
  problem.value = loginProblem(words.value, props.account.name, 'sign-in', outcome)
}
</script>

<template>
  <section class="account-sign-in" :aria-label="words.signInOf(account.name)">
    <LoginTerminal v-if="running" :account="account.id" action="sign-in" :method="method" @ended="ended" />
    <div class="row">
      <span v-if="problem" role="alert">{{ problem }}</span>
      <template v-else-if="!method && methods.length">
        <span>{{ words.methodQuestion }}</span>
        <button v-for="offered in methods" :key="offered" class="button" type="button" @click="method = offered">
          {{ words.methods[offered] }}
        </button>
      </template>
      <button class="button quiet" type="button" @click="emit('cancel')">
        {{ problem ? words.close : words.cancelSignIn }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.account-sign-in {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.row > span {
  flex: 1;
}
[role='alert'] {
  color: var(--red);
}
</style>
