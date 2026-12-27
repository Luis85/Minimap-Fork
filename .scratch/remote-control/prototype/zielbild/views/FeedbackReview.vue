<script setup lang="ts">
/** Das Issue prüfen (F2): Ziel, Konto und jedes Wort, bevor es öffentlich wird. */
import NativeField from '../parts/NativeField.vue'
import { computed, nextTick, ref, watch, useTemplateRef } from 'vue'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, copyText, here, s, say } from '../store'
const sending = ref(false)
const unknown = computed(() => s.feedback.unclear && !sending.value)
if (!s.feedback.messages.length && !s.feedback.title && !s.feedback.body)
  Object.assign(s.feedback, {
    reviewed: true,
    title: 'Karte verliert die Auswahl',
    body: 'Wenn ich zur Karte wechsle, ist der gewählte Zettel nicht mehr zu sehen.'
  })
const notices = useTemplateRef<HTMLElement>('notices')
watch(
  () => unknown.value || s.is.noGitHubAccount,
  async (show) => {
    if (!show) return
    await nextTick()
    notices.value?.focus({ preventScroll: true })
    notices.value?.scrollIntoView({ block: 'start' })
  }
)
function publish() {
  if (s.is.offline) return say('Getrennt. Der Entwurf bleibt stehen.')
  const origin = here.value
  if (sending.value || s.feedback.issue || s.is.noGitHubAccount || !s.feedback.title.trim()) return
  // Wie in C7 bleibt der Auftrag gesperrt, auch wenn man vor der Bestätigung zurückgeht.
  const retry = s.feedback.unclear
  s.feedback.unclear = true
  sending.value = true
  setTimeout(() => {
    sending.value = false
    if (origin !== here.value || s.is.offline || s.is.noGitHubAccount) return
    if (s.is.unclearSend && !retry) return
    s.feedback.unclear = false
    s.feedback.issue = 412
    back()
    s.future = []
  }, 900)
}
</script>

<template>
  <ScreenTop title="Issue prüfen">wird öffentlich</ScreenTop>
  <ScreenBody>
    <div class="grid gap-4 p-4">
      <section v-show="unknown || s.is.noGitHubAccount" ref="notices" tabindex="-1" aria-live="polite">
        <UAlert
          v-if="s.is.noGitHubAccount"
          color="warning"
          variant="subtle"
          icon="i-lucide-user-x"
          title="Kein GitHub-Konto am Rechner"
          description="Melde dich dort an, oder kopiere den Text. Der Entwurf bleibt stehen."
          :actions="[
            {
              label: 'Text kopieren',
              color: 'warning',
              variant: 'soft',
              onClick: () => copyText(s.feedback.title + '\n\n' + s.feedback.body)
            }
          ]"
        />
        <UAlert
          v-if="unknown"
          color="warning"
          variant="subtle"
          icon="i-lucide-circle-help"
          title="Unklar, ob es ankam"
          description="Minimap sucht zuerst nach dem Issue und legt kein zweites an."
        />
      </section>
      <dl class="grid publication-facts">
        <dt>Ziel</dt>
        <dd>MichaelKayos/Minimap</dd>
        <dt>Lesbar für</dt>
        <dd class="font-semibold text-warning">alle</dd>
        <dt>Konto</dt>
        <dd>{{ s.is.noGitHubAccount ? 'keines' : 'beispiel-konto' }}</dd>
      </dl>
      <NativeField label="Titel" :disabled="sending || s.feedback.unclear" required v-model="s.feedback.title" />
      <NativeField
        label="Beschreibung"
        :disabled="sending || s.feedback.unclear"
        help="Prüfe, ob der Text private Angaben enthält."
        v-model="s.feedback.body"
        :rows="7"
      />
    </div>
  </ScreenBody>
  <ScreenDock class="form-actions grid grid-cols-2">
    <p class="col-span-full text-sm text-warning">Öffentlich für alle · MichaelKayos/Minimap</p>
    <UButton color="neutral" variant="outline" @click="back">Zurück zum Text</UButton
    ><UButton :loading="sending" :disabled="!s.feedback.title.trim() || s.is.noGitHubAccount" @click="publish">{{
      unknown ? 'Status prüfen' : 'Veröffentlichen'
    }}</UButton>
  </ScreenDock>
</template>
