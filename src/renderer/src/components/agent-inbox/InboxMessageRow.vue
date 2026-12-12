<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { AgentProfile, InboxMessage } from '../../../../shared/agent-inbox/model'
import { INBOX_OWNER, nameOf, profileOf } from '../../agent-inbox/threads'
import { currentLanguage, currentLocale, useMessages } from '../../composables/use-i18n'
import { handoffSections, renderMessageMarkdown } from '../../preview/markdown'
import { useSessionsStore } from '../../stores/sessions'
import MarkdownView from '../preview/MarkdownView.vue'
import { api } from '../../app/api'
import { useOpenFile } from '../../composables/use-open-file'
import { useInboxReferences } from '../../composables/use-inbox-references'
import { useInboxPopover } from '../../composables/use-inbox-popover'
import { relativePath } from '../../../../shared/workflow/paths'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import AppIcon from '../ui/AppIcon.vue'
import InboxReferences from './InboxReferences.vue'

const props = defineProps<{
  message: InboxMessage
  reply?: InboxMessage | undefined
  profiles: AgentProfile[]
  continued?: boolean
  writable?: boolean
}>()
const t = useMessages()
const emit = defineEmits<{ respond: [message: InboxMessage, forward: boolean]; jump: [id: string] }>()
const words = computed(() => t.value.inbox.chatWrites)
const openFile = useOpenFile()
const references = useInboxReferences()
const delivery = useInboxDelivery()
const { id, anchor, trigger, close, escape, move, opened } = useInboxPopover()
const element = useTemplateRef('element')
const failed = ref(false)
const source = computed(() => '.minimap/chats/' + props.message.threadId + '/' + props.message.id + '.md')
const symbol = computed(() => {
  const profile = profileOf(props.message.from, props.profiles)
  if (!profile) return ''
  const code = [...profile.id].reduce((sum, c) => sum + c.charCodeAt(0), 0)
  return profile.provider === 'mailbox' ? '◆' : ['◇', '□', '△', '○'][code % 4]
})
const canRespond = computed(() => props.writable && !['decision_request', 'question'].includes(props.message.kind))
function answer(forward = false) {
  close()
  emit('respond', props.message, forward)
}
async function copy(kind: 'text' | 'markdown' | 'link') {
  close()
  const plain = Array.from(element.value?.querySelectorAll('.message-body') ?? [], (node) => node.textContent).join(
    '\n\n'
  )
  const text = kind === 'link' ? source.value : kind === 'text' ? plain || props.message.body : props.message.body
  failed.value = !(await api.clipboard.writeText(text)).ok
}
function showMenu(event: MouseEvent) {
  if (
    !(event.target instanceof Element) ||
    event.target.closest('button,input,textarea,select,a') ||
    window.getSelection()?.toString()
  )
    return
  event.preventDefault()
  trigger.value?.click()
}
function showDelivery() {
  close()
  element.value?.querySelector<HTMLButtonElement>('.delivery-button')?.click()
}
function follow(event: MouseEvent) {
  if (!(event.target instanceof Element)) return
  const link = event.target.closest('a:not([href])')
  if (!link) return
  event.preventDefault()
  event.stopPropagation()
  const target = link.getAttribute('title') ?? ''
  const ref = props.message.references.find((r) => (r.kind === 'epic' ? target === 'epic:' + r.id : r.path === target))
  if (ref) {
    references.open(ref)
    return
  }
  const path = relativePath(target)
  if (!path) {
    failed.value = true
    return
  }
  const prefix = '.minimap/chats/' + props.message.threadId + '/'
  if (path.startsWith(prefix) && path.endsWith('.md')) {
    emit('jump', path.slice(prefix.length, -3))
    return
  }
  void openFile(path)
}
const sessions = useSessionsStore()
const linked = computed(() => sessions.sessions?.find(({ id }) => id === props.message.sessionId))
const hasLinks = computed(() => Boolean(props.message.references.length || linked.value))
const role = computed(() => profileOf(props.message.from, props.profiles)?.description)
const sections = computed(() =>
  handoffSections(props.message.body).map((section) => ({
    title: section.title,
    html: renderMessageMarkdown(section.body, currentLanguage())
  }))
)
const html = computed(() => renderMessageMarkdown(props.message.body, currentLanguage()))

function name(participant: string): string {
  return nameOf(participant, props.profiles, t.value.inbox.owner)
}

function time(timestamp: string): string {
  return new Intl.DateTimeFormat(currentLocale(), { timeStyle: 'short' }).format(new Date(timestamp))
}
</script>

<template>
  <article
    ref="element"
    class="message"
    :class="{ continued }"
    @contextmenu="showMenu"
    @keydown.esc="escape"
    :data-inbox-message="message.id"
    tabindex="-1"
  >
    <header class="message-head message-byline">
      <strong v-if="!continued" class="who"
        ><span v-if="symbol" aria-hidden="true">{{ symbol }} </span>{{ name(message.from) }}</strong
      >
      <span v-if="role && !continued" class="role">{{ role }}</span>
      <span v-if="!continued" class="kind">{{ t.inbox.kinds[message.kind] }}</span>
      <span v-if="!continued" class="to">{{
        t.inbox.recipients(message.to.map((id) => (id === INBOX_OWNER ? t.inbox.you : name(id))).join(', '))
      }}</span>
      <time :datetime="message.createdAt">{{ time(message.createdAt) }}</time>
      <button
        v-if="canRespond && message.from !== INBOX_OWNER"
        class="button quiet quick"
        type="button"
        @click="emit('respond', message, false)"
      >
        {{ words.reply }}
      </button>
      <button
        ref="trigger"
        class="icon-button"
        type="button"
        :popovertarget="id"
        :aria-label="words.moreActions"
        :style="`anchor-name: ${anchor}`"
      >
        <AppIcon name="more" />
      </button>
      <div
        :id="id"
        ref="panel"
        class="actions"
        :style="`position-anchor: ${anchor}`"
        popover="auto"
        @toggle="opened"
        @keydown.down="move"
        @keydown.up="move"
      >
        <button v-if="canRespond && message.from !== INBOX_OWNER" class="button quiet" @click="answer()">
          {{ words.reply }}
        </button>
        <button v-if="canRespond" class="button quiet" @click="answer(true)">{{ words.forward }}</button>
        <button class="button quiet" @click="copy('text')">{{ words.copyText }}</button>
        <button class="button quiet" @click="copy('markdown')">{{ words.copyMarkdown }}</button>
        <button class="button quiet" @click="copy('link')">{{ words.copyLink }}</button>
        <button
          class="button quiet"
          @click="
            close();
            openFile(source)
          "
        >
          {{ words.openFile }}
        </button>
        <button v-if="delivery.byMessage.has(message.id)" class="button quiet" @click="showDelivery">
          {{ t.inbox.delivery.title }}
        </button>
      </div>
    </header>
    <button v-if="reply" type="button" class="reply button quiet" @click="emit('jump', reply.id)">
      <span aria-hidden="true">↪</span> {{ t.inbox.reply(name(reply.from), time(reply.createdAt)) }}
    </button>
    <p v-if="failed || (message.replyTo && !reply)" role="status">{{ words.lost }}</p>
    <details v-if="message.kind === 'handoff'" class="handoff">
      <summary>{{ t.inbox.kinds.handoff }} · {{ message.body.replace(/^#+/, '').slice(0, 90) }}</summary>
      <template v-for="(section, index) in sections" :key="index">
        <details v-if="section.title" :open="index === 0 || index === sections.length - 1">
          <summary>{{ section.title }}</summary>
          <MarkdownView class="message-body" :html="section.html" @click.capture="follow" />
        </details>
        <MarkdownView v-else class="message-body" :html="section.html" @click.capture="follow" />
      </template>
      <details>
        <summary>{{ words.showSource }}</summary>
        <pre>{{ message.body }}</pre>
      </details>
    </details>
    <MarkdownView v-else class="message-body" :html="html" @click.capture="follow" />
    <InboxReferences v-if="hasLinks" class="message-references" :entries="message.references" :session="linked" />
    <slot />
  </article>
</template>

<style scoped>
.message {
  padding: 12px 0;
  border-top: 1px solid var(--line);
}

.who {
  font-weight: 650;
}

.role,
.kind,
.to,
.reply {
  color: var(--muted);
  font-size: var(--text-s);
}

.kind {
  font-weight: 600;
}

.kind::before {
  margin-inline-end: 8px;
  color: var(--muted);
  font-weight: 400;
  content: '·';
}

time {
  margin-inline-start: auto;
  color: var(--hidden);
  font-size: var(--text-s);
  font-variant-numeric: tabular-nums;
}

.reply {
  margin: 4px 0;
}

.message-body {
  margin-top: 4px;
  overflow-wrap: anywhere;
}

.message-body :deep(p) {
  margin: 0 0 6px;
}

.message-body :deep(p:last-child) {
  margin-bottom: 0;
}

.message-references {
  margin-top: 8px;
}
.continued {
  padding-top: 0;
  border-top: 0;
}
.quick {
  min-height: 26px;
  padding: 2px 6px;
  font-size: var(--text-s);
}
.handoff summary {
  cursor: pointer;
  padding: 6px 0;
}
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}
.actions {
  position: fixed;
  inset: auto;
  position-area: bottom span-left;
  position-try-fallbacks: flip-block;
  position-try-order: most-height;
  max-height: calc(100% - 10px);
  overflow: auto;
  overscroll-behavior: contain;
  margin: 4px 0 4px auto;
  padding: 4px;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-m);
}
.actions:popover-open {
  display: grid;
}
.actions button {
  justify-content: flex-start;
}
</style>
