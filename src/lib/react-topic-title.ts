import type { LearningTopic } from '@/content/course';
import { contentLocaleFor, type InterfaceLocale } from './locale';
import { tr } from './translate';

export function topicTitle(topic: Pick<LearningTopic, 'title' | 'titleRu'>, language: InterfaceLocale) {
  return language === 'ru' ? topic.titleRu : tr(topic.title, contentLocaleFor(language));
}
