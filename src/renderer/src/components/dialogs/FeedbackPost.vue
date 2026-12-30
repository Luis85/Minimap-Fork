<script setup lang="ts">
/** Öffentlicher Wortlaut mit sichtbarer Markierung vor der Bestätigung (release/08). */
import { computed, useTemplateRef } from 'vue'
import { FEEDBACK_REPOSITORY, type FeedbackPost as Post } from '../../../../shared/feedback'
import { useMessages } from '../../composables/use-i18n'
import {
  hasFeedbackMention,
  hasHiddenFeedbackCharacters,
  hasLiteralFeedbackBracket
} from '../../frame/feedback-visible'
import { useFeedbackStore } from '../../stores/feedback'
import FeedbackIssue from './FeedbackIssue.vue'
import FeedbackVisibleText from './FeedbackVisibleText.vue'

const props = defineProps<{ post: Post }>()
const feedback = useFeedbackStore()
const t = useMessages()
const notice = useTemplateRef<HTMLParagraphElement>('notice')
const issue = useTemplateRef('issue')
// Bei einem Lesefehler ist der Profilstand unklar. GitHub kann das Issue schon bestätigt haben.
const status = computed(() => (feedback.verifying ? t.value.feedback.unclear : t.value.feedback.unknown))
const mentions = computed(() => hasFeedbackMention(props.post.title) || hasFeedbackMention(props.post.body))
const markings = computed(() => {
  const { title, body } = props.post
  const words = t.value.feedback
  const notes = []
  if (hasHiddenFeedbackCharacters(title) || hasHiddenFeedbackCharacters(body)) notes.push(words.hiddenCharacters)
  if (hasLiteralFeedbackBracket(title) || hasLiteralFeedbackBracket(body)) notes.push(words.literalBrackets)
  if (notes.length === 0) return ''
  return [...notes, words.copyOriginal].join(' ')
})
const postedBy = computed(
  () => feedback.receipt?.postedBy ?? (feedback.state?.kind === 'published' ? feedback.state.postedBy : undefined)
)
const author = computed(() => postedBy.value ?? props.post.author)
const accountLabel = computed(() => {
  const words = t.value.feedback
  if (!feedback.issue) return words.account
  return postedBy.value ? words.publishedBy : words.previewAccount
})

function focus() {
  if (issue.value) issue.value.focus()
  else notice.value?.focus()
}
defineExpose({ focus })
</script>

<template>
  <section class="post" aria-labelledby="feedback-post-title">
    <div id="feedback-post-info" class="post-info">
      <p v-if="feedback.preview" ref="notice" class="public-note" tabindex="-1">{{ t.feedback.publicNote }}</p>
      <FeedbackIssue
        v-else-if="feedback.issue"
        ref="issue"
        :issue="feedback.issue"
        :expected="post.author"
        :author="author"
      />
      <p v-else-if="feedback.sending" ref="notice" class="public-note" tabindex="-1">{{ t.feedback.sending }}</p>
      <template v-else>
        <p ref="notice" class="public-note" tabindex="-1">{{ status }}</p>
        <p v-if="!feedback.unread && !feedback.removed && !feedback.verifying">{{ t.feedback.unknownHelp }}</p>
      </template>

      <dl>
        <dt>{{ t.feedback.repository }}</dt>
        <dd>{{ FEEDBACK_REPOSITORY }}</dd>
        <dt>{{ accountLabel }}</dt>
        <dd>@{{ author.login }}</dd>
      </dl>
      <p v-if="feedback.preview" class="hint">{{ t.feedback.eligible }}</p>
      <p v-if="feedback.preview && mentions">{{ t.feedback.mentions }}</p>
      <p v-if="markings" class="hint">{{ markings }}</p>
    </div>
    <h2 id="feedback-post-title">
      <FeedbackVisibleText :text="post.title" />
    </h2>
    <pre><FeedbackVisibleText :text="post.body" /></pre>
  </section>
</template>

<style scoped>
.post,
.post-info {
  display: grid;
  gap: 12px;
  min-width: 0;
  overflow-wrap: anywhere;
  user-select: text;
}

p,
dl,
dd,
pre {
  margin: 0;
}

.public-note {
  font-weight: 600;
}

dl {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 4px 12px;
}

dt {
  color: var(--muted);
}

h2 {
  border-top: 1px solid var(--line);
  padding-top: 12px;
  white-space: pre-wrap;
}

pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font: inherit;
  line-height: 1.5;
}
</style>
