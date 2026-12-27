<script setup lang="ts">
/** Die Inbox (I1): Unterhaltungen mit Agenten, zuerst was dich braucht. */
import NativeField from '../parts/NativeField.vue'
import { computed } from 'vue'
import { titleFrom, type Thread } from '../data'
import GroupTitle from '../parts/GroupTitle.vue'
import MessageBox from '../parts/MessageBox.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { go, linked, inProject, newId, projectName, s, say } from '../store'

const agent = computed({
  get: () => s.inboxTo[s.project ?? ''] ?? s.agents[0]?.id ?? '',
  set: (id: string) => {
    if (s.project) s.inboxTo[s.project] = id
  }
})
const recipient = computed(() => s.agents.find((one) => one.id === agent.value))
const threads = computed(() => s.threads.filter(inProject))
const groups = computed(() =>
  [
    { title: 'Braucht dich', threads: threads.value.filter(({ needsYou }) => needsYou) },
    { title: 'Unterhaltungen', threads: threads.value.filter(({ needsYou }) => !needsYou) }
  ].filter((group) => group.threads.length)
)
function begin(text: string) {
  const project = s.project
  if (!project || !recipient.value || !s.is.canStart) return
  delete s.drafts['inbox-' + project]
  const thread: Thread = {
    project,
    id: newId('brief'),
    title: titleFrom(text, 40),
    agent: recipient.value.name,
    needsYou: false,
    letters: [{ from: 'Du', text, reach: 'local' }]
  }
  s.threads.push(thread)
  go('I2', thread.id)
}
</script>

<template>
  <ScreenTop :project="projectName(s.project)" title="Inbox" root>
    <template v-if="s.project" #end
      ><UButton
        color="neutral"
        variant="ghost"
        :icon="!s.is.noGit && s.sharing[s.project] ? 'i-lucide-cloud-check' : 'i-lucide-share-2'"
        @click="go('I3')"
        >{{ !s.is.noGit && s.sharing[s.project] ? 'Geteilt' : 'Teilen' }}</UButton
      ></template
    >
  </ScreenTop>
  <ScreenBody>
    <UEmpty
      v-if="!threads.length"
      class="mt-8"
      icon="i-lucide-inbox"
      title="Nichts in der Inbox"
      description="Hier fragen dich Agenten, wenn sie etwas entschieden haben möchten."
      variant="naked"
    />
    <div class="px-2 pb-4">
      <section v-for="group in groups" :key="group.title">
        <GroupTitle>{{ group.title }}</GroupTitle>
        <RowButton
          v-for="thread in group.threads"
          :key="thread.id"
          :title="thread.title"
          icon="i-lucide-bot"
          @click="go('I2', thread.id)"
        >
          <span>{{ thread.agent }}</span><span class="basis-full">{{ thread.letters.at(-1)?.text }}</span>
        </RowButton>
      </section>
    </div>
  </ScreenBody>
  <MessageBox
    v-if="!linked && s.is.canStart"
    select-target
    keep
    :place="'inbox-' + s.project"
    :blocked="!recipient ? 'Wähle zuerst einen verfügbaren Agenten.' : undefined"
    label="Neue Nachricht"
    @send="s.is.offline ? say('Getrennt. Bitte später senden.') : begin($event)"
  >
    <template #above
      ><p v-if="!recipient" class="mb-1 text-sm text-warning" role="alert">
        Dieser Agent fehlt. Wähle einen neuen Empfänger.
      </p></template
    >
    <template #tools
      ><NativeField
        v-model="agent"
        label="Agent"
        compact
        :items="s.agents.map(({ id, name }) => ({ label: name, value: id }))"
        class="min-w-[7rem] flex-1"
    /></template>
  </MessageBox>
  <p v-else-if="!linked" class="border-t border-default p-3 text-sm text-muted">
    Dieses Handy liest nur mit. Antworten braucht „Sessions starten“ am Rechner.
  </p>
</template>
