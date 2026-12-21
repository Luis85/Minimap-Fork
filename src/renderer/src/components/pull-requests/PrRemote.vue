<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import type { PrRemote } from '../../../../shared/pr-remote'
import { useMessages } from '../../composables/use-i18n'
import { usePullRequestsStore } from '../../stores/pull-requests'

const props = defineProps<{ pr: PullRequest }>()
const store = usePullRequestsStore()
const t = useMessages()
const m = computed(() => t.value.pullRequests.remoteActions)
const number = ref<number>()
const reply = ref<number | null>(null)
const preview = ref<PrRemote>()
const notice = ref('')
const remote = computed(() => store.inspection?.discussion)
const suggestions = computed(() =>
  store.items.filter(
    (p) =>
      !p.local &&
      !p.closed &&
      p.github &&
      p.branch === props.pr.branch &&
      p.base === props.pr.base &&
      p.github.head === store.inspection?.head
  )
)
const key = computed(() =>
  JSON.stringify(['github', props.pr.id, props.pr.github?.repository, props.pr.github?.number, reply.value])
)
const draft = computed({
  get: () => store.drafts.get(key.value) ?? '',
  set: (value) => store.drafts.set(key.value, value)
})
const busy = computed(() => store.saving || store.inspecting)
watch(
  () => props.pr.id,
  () => {
    number.value = undefined
    reply.value = null
    preview.value = undefined
    notice.value = ''
  }
)

function prepare(op: PrRemote['op']) {
  const gh = props.pr.github
  const info = store.inspection
  const current = remote.value
  notice.value = ''
  if (op === 'unpair' && gh) {
    preview.value = { op, number: gh.number, repository: gh.repository }
  } else if (op === 'pair' && info?.repository && number.value) {
    preview.value = { op, number: number.value, repository: info.repository, head: info.head, base: info.base }
  } else if (current) {
    const { repository, number: prNumber, head, login } = current
    const version = { repository, number: prNumber, head, login }
    if (op === 'comment') preview.value = { ...version, op, reply: reply.value, body: draft.value }
    if (op === 'push' || op === 'pull')
      preview.value = { ...version, op, previous: current.description, local: props.pr.description }
  }
}

async function confirm() {
  const request = preview.value
  const id = props.pr.id
  if (!request || busy.value) return
  const sent = await store.change({ kind: 'remote', id, request })
  if (!sent || props.pr.id !== id) return
  if (request.op === 'comment') {
    draft.value = ''
    reply.value = null
  }
  preview.value = undefined
  notice.value = request.op === 'comment' ? m.value.sent : m.value.changed
  await store.inspect()
}
</script>
<template>
  <section>
    <h2>{{ m.heading }}</h2>
    <p v-if="notice" role="status">{{ notice }}</p>
    <template v-if="preview">
      <h3>{{ m[preview.op] }}</h3>
      <p>{{ preview.repository }} #{{ preview.number }}</p>
      <p v-if="'login' in preview">{{ m.account }} · {{ preview.login }}</p>
      <code v-if="'head' in preview">{{ preview.head }}</code>
      <p v-if="preview.op === 'pair'">{{ pr.branch }} → {{ pr.base }} · {{ preview.base }}</p>
      <template v-if="preview.op === 'comment'">
        <p v-if="preview.reply">{{ m.reply }} #{{ preview.reply }}</p>
        <pre>{{ preview.body }}</pre>
        <p>{{ m.shared }}</p>
      </template>
      <template v-if="'previous' in preview">
        <h4>{{ m.local }}</h4>
        <pre>{{ preview.local }}</pre>
        <h4>{{ m.github }}</h4>
        <pre>{{ preview.previous }}</pre>
      </template>
      <div class="pr-row">
        <button class="button" :disabled="busy" @click="preview = undefined">{{ m.cancel }}</button>
        <button class="button primary" :disabled="busy" @click="confirm">
          {{ preview.op === 'comment' ? m.send : m.confirm }}
        </button>
      </div>
    </template>
    <template v-else>
      <template v-if="pr.github">
        <p>{{ pr.github.repository }} #{{ pr.github.number }}</p>
        <button v-if="pr.local" class="button" :disabled="busy" @click="prepare('unpair')">{{ m.unpair }}</button>
        <template v-if="remote">
          <template v-if="pr.local && pr.description !== remote.description">
            <h3>{{ m.differs }}</h3>
            <div class="pr-row">
              <button class="button" :disabled="busy" @click="prepare('pull')">{{ m.pull }}</button>
              <button class="button" :disabled="busy" @click="prepare('push')">{{ m.push }}</button>
            </div>
          </template>
          <h3>{{ m.comment }} · {{ remote.login }}</h3>
          <select v-if="remote.threads.length" :aria-label="m.reply" :disabled="busy" v-model="reply">
            <option :value="null">{{ m.newComment }}</option>
            <option v-for="thread in remote.threads" :key="thread.id" :value="thread.id">{{ thread.title }}</option>
          </select>
          <textarea :aria-label="m.comment" v-model="draft" :disabled="busy" rows="3" maxlength="10000" />
          <button class="button" :disabled="busy || !draft.trim()" @click="prepare('comment')">{{ m.preview }}</button>
        </template>
        <p v-else>{{ m.offline }}</p>
      </template>
      <template v-else-if="pr.local && store.inspection?.repository">
        <h3>{{ m.pair }}</h3>
        <p>{{ store.inspection.repository }} · {{ pr.branch }} → {{ pr.base }}</p>
        <button v-for="p in suggestions" :key="p.id" class="button" @click="number = p.github?.number">
          #{{ p.github?.number }} {{ p.title }}
        </button>
        <div class="pr-row">
          <label>{{ m.prNumber }} <input type="number" v-model.number="number" min="1" /></label>
          <button
            class="button"
            :disabled="busy || !number || !Number.isSafeInteger(number) || number < 1"
            @click="prepare('pair')"
          >
            {{ m.previewPair }}
          </button>
        </div>
      </template>
      <p v-else>{{ m.offline }}</p>
      <button class="button quiet" :disabled="busy" @click="store.inspect()">{{ m.refresh }}</button>
    </template>
  </section>
</template>
<style scoped>
section {
  margin: 16px 0;
  overflow-wrap: anywhere;
}
.pr-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin: 10px 0;
}
input {
  width: 9em;
}
textarea,
select {
  width: 100%;
  margin: 8px 0;
}
pre {
  white-space: pre-wrap;
  background: var(--inset);
  padding: 10px;
}
button.button {
  max-width: 100%;
  white-space: normal;
}
</style>
