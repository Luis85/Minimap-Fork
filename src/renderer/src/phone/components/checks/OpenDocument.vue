<script setup lang="ts">
/**
 * Das Dokument eines Checks an einer Arbeit (checks/24): nur zum Lesen, und an seinem Ende annehmen oder ablehnen. Die
 * Entscheidung gilt dem gezeigten Commit; sie lässt sich neu treffen.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, onScopeDispose, ref, shallowRef } from 'vue'
import type { RemoteCheckDocument } from '../../../../../shared/remote/checks'
import { readCheckDocument } from '../../api/checks'
import { useCheckOrder } from '../../composables/use-check-order'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import MessageText from '../chat/MessageText.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import FormField from '../ui/FormField.vue'
import LoadingState from '../ui/LoadingState.vue'

const { navigation } = usePhone()
const place = navigation.route.value.check!
const commit = place.commit!
const t = useRemoteText()
const words = computed(() => t.value.checks.document)
const { online, device, send } = useConnection()
const { busy, give, notice } = useCheckOrder(place)
const answer = shallowRef<RemoteCheckDocument>()
const failed = ref(false)
const note = ref('')
/** Nach einem Urteil: Der Mensch will noch einmal entscheiden. */
const again = ref(false)

const read = computed(() => (answer.value && 'document' in answer.value ? answer.value.document : undefined))
const lacks = computed(() => (answer.value && 'reason' in answer.value ? answer.value.reason : undefined))
const alarm = computed(() => (lacks.value && lacks.value !== 'failed' ? words.value.lacks[lacks.value] : notice.value))
const decided = computed(() => read.value?.decided)
const choosing = computed(() => device.value.control && (!decided.value || again.value))
const locked = computed(() => !online.value || busy.value)

const left = new AbortController()
onScopeDispose(() => left.abort())
async function load(): Promise<void> {
  failed.value = false
  const got = await readCheckDocument(send, { ...place, commit }, left.signal)
  if (left.signal.aborted) return
  if (!('document' in got) && (got.reason === 'failed' || !(got.reason in words.value.lacks))) failed.value = true
  else answer.value = got as RemoteCheckDocument
}
void load()

async function decide(passed: boolean): Promise<void> {
  if (!read.value) return
  const written = note.value.trim()
  const { version } = read.value
  const decision = { commit, passed, ...(written && { note: written }) }
  if (await give({ name: place.name, workflow: { version } }, 'decide', { decision })) navigation.closeCheck(place)
  // Hat er sich geändert, steht der neue Stand da, bevor man es noch einmal versucht.
  else void load()
}
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="read?.title ?? place.name" long @back="navigation.closeCheck(place)">
        <span class="truncate">{{ words.at(commit.slice(0, 7)) }}</span>
      </ScreenTop>
      <ScreenNotice alert :text="alarm" />
    </template>
    <ScreenContent tabindex="0" :aria-label="read?.title ?? place.name">
      <LoadingState v-if="!read && !alarm" :text="t.waits.document" form="text" :failed="failed" @retry="load" />
      <template v-else-if="read">
        <MessageText :text="read.text" />
        <section class="mt-6 mb-6 grid gap-3 border-t border-default pt-4" data-slot="decide">
          <p v-if="decided" class="m-0 font-semibold" :class="{ 'text-error': !decided.passed }" role="status">
            {{ decided.passed ? words.accepted : words.declined }}
          </p>
          <p v-if="!device.control" class="m-0 text-muted">{{ t.noRight }}</p>
          <template v-else-if="choosing">
            <FormField v-slot="{ field }" :label="t.checks.judge.note">
              <textarea
                v-bind="field"
                v-model="note"
                class="field-sizing-content min-h-11 resize-none"
                rows="2"
                maxlength="2000"
                :disabled="locked"
              ></textarea>
            </FormField>
            <div class="flex gap-2">
              <UButton class="flex-1" block color="error" variant="outline" :disabled="locked" @click="decide(false)">{{
                words.decline
              }}</UButton>
              <UButton class="flex-1" block :disabled="locked" @click="decide(true)">{{ words.accept }}</UButton>
            </div>
          </template>
          <UButton v-else block color="neutral" variant="outline" @click="again = true">{{ words.again }}</UButton>
        </section>
      </template>
    </ScreenContent>
  </ScreenView>
</template>
