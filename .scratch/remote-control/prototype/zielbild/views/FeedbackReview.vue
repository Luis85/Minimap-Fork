<script setup lang="ts">
/** Das Issue prüfen (F2): Ziel, Konto und jedes Wort, bevor es öffentlich wird. */
import NativeField from '../parts/NativeField.vue'
import { nextTick, ref, watch, useTemplateRef } from 'vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, copyText, here, s, say } from '../store'
const sending = ref(false)
if (!s.feedback.messages.length && !s.feedback.title && !s.feedback.body)
  Object.assign(s.feedback, {
    title: 'Karte verliert die Auswahl',
    body: 'Wenn ich zur Karte wechsle, ist der gewählte Zettel nicht mehr zu sehen.'
  })
const notices = useTemplateRef<HTMLElement>('notices')
watch(
  () => s.feedback.unclear || s.is.noGitHubAccount,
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
  sending.value = true
  setTimeout(() => {
    sending.value = false
    if (origin !== here.value || s.is.offline || s.is.noGitHubAccount) return
    if (s.is.unclearSend && !s.feedback.unclear) return void (s.feedback.unclear = true)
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
      <section v-show="s.feedback.unclear || s.is.noGitHubAccount" ref="notices" tabindex="-1" aria-live="polite">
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
          v-if="s.feedback.unclear"
          color="warning"
          variant="subtle"
          icon="i-lucide-circle-help"
          title="Unklar, ob es ankam"
          description="Minimap sucht zuerst nach dem Issue und legt kein zweites an."
        />
      </section>
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-default bg-elevated p-3">
        <dt class="text-muted">Ziel</dt>
        <dd>MichaelKayos/Minimap</dd>
        <dt class="text-muted">Lesbar für</dt>
        <dd class="font-semibold text-warning">alle</dd>
        <dt class="text-muted">Konto</dt>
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
  <div class="grid grid-cols-2 gap-2 border-t border-default p-3">
    <p class="col-span-full text-sm text-warning">Öffentlich für alle · MichaelKayos/Minimap</p>
    <UButton color="neutral" variant="outline" @click="back">Zurück zum Text</UButton
    ><UButton :loading="sending" :disabled="!s.feedback.title.trim() || s.is.noGitHubAccount" @click="publish">{{
      s.feedback.unclear ? 'Status prüfen' : 'Veröffentlichen'
    }}</UButton>
  </div>
</template>
