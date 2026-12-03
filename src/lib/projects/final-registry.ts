import { BROWSER_FINALS } from '@/content/projects/browser-finals';
import { NATIVE_FINALS } from '@/content/projects/native-finals';
import { FOUNDATION_FINALS } from '@/content/projects/native-foundations';
import { PORTFOLIO_BRIEFS } from '@/content/projects/portfolio-briefs';
import { APPLICATION_FINALS } from '@/content/projects/application-finals';
import { REMAINING_NATIVE } from '@/content/projects/remaining-native';
import { REMAINING_BROWSER } from '@/content/projects/remaining-browser';
import { WEB_DESIGN_FINALS, type WebCourse } from '@/content/projects/web-design-finals';

import { REACT_TITLE } from './react-title';
const reactBrief = {
  en: 'Build and test a working ticket board.',
  ru: 'Соберите и проверьте рабочую доску заявок.',
  tg: 'Тахтаи кории дархостҳоро созед ва санҷед.',
};
const browserProjects = { ...BROWSER_FINALS, ...APPLICATION_FINALS, ...REMAINING_BROWSER };
const nativeProjects = { ...NATIVE_FINALS, ...FOUNDATION_FINALS, ...REMAINING_NATIVE };
export function preparationLinks(id: string): 'steps' | 'local' | undefined {
  if (Object.hasOwn(REMAINING_NATIVE, id)) return 'local';
  if (
    Object.hasOwn(WEB_DESIGN_FINALS, id) ||
    Object.hasOwn(APPLICATION_FINALS, id) ||
    Object.hasOwn(REMAINING_BROWSER, id)
  )
    return 'steps';
}
export const FINAL_IDS = [
  'react',
  ...Object.keys(browserProjects),
  ...Object.keys(nativeProjects),
  ...Object.keys(WEB_DESIGN_FINALS),
  ...Object.keys(PORTFOLIO_BRIEFS),
];
export function projectFor(id: string) {
  if (!FINAL_IDS.includes(id)) return null;
  if (id === 'react') return { kind: 'react' as const, title: REACT_TITLE, brief: reactBrief };
  if (id === 'html' || id === 'css') {
    const project = WEB_DESIGN_FINALS[id];
    return {
      kind: 'web' as const,
      course: id as WebCourse,
      title: project.title,
      brief: project.brief,
      project,
    };
  }
  const browser = browserProjects[id];
  if (browser)
    return {
      kind: 'browser' as const,
      title: browser.title,
      brief: browser.brief,
      project: browser,
    };
  const native = nativeProjects[id];
  if (native)
    return { kind: 'native' as const, title: native.title, brief: native.brief, project: native };
  const portfolio = PORTFOLIO_BRIEFS[id];
  return {
    kind: 'portfolio' as const,
    title: portfolio.title,
    brief: portfolio.scenario,
    project: portfolio,
  };
}
