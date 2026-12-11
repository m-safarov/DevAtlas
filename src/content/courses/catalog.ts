import type { CourseId } from '@/lib/courses/ids';
import type { CourseCategoryId, ProgrammingSubtrackId } from '@/content/course-categories';
import { ADVANCED_COURSES } from './catalog-advanced';
import { OTHER_COURSES } from './catalog-other';
import { PROGRAMMING_COURSES } from './catalog-programming';

export interface CourseCatalogEntry {
  id: CourseId;
  name: string;
  symbol: string;
  ru: string;
  en: string;
  /** Legacy navigation hint; category/subtrack are authoritative for catalog grouping. */
  route: 'web' | 'tools' | 'systems';
  prerequisite: CourseId | null;
  category: CourseCategoryId;
  subtrack?: ProgrammingSubtrackId;
  editorLanguage?: string;
  /** Execution setup guidance, not a claim that the site executes this runtime. */
  runtime?: 'browser' | 'local';
  introductoryDays?: number;
  /** Courses default to the beginner stage. */
  learningStage?: 'advanced';
  /** Minimum plan for course access. Courses are free by default. */
  accessTier?: 'starter' | 'pro' | 'expert';
  /** Number of real scheduled days; library-only reference lessons are not counted. */
  publishedDays?: number;
}

// The order of courses here is the order shown in the catalog.
export const COURSE_CATALOG: CourseCatalogEntry[] = [
  ...PROGRAMMING_COURSES,
  ...OTHER_COURSES,
  ...ADVANCED_COURSES,
];
export function courseName(id: CourseId) {
  return COURSE_CATALOG.find((course) => course.id === id)!.name;
}
export function coursePublishedDays(id: CourseId) {
  return COURSE_CATALOG.find((course) => course.id === id)?.publishedDays ?? 0;
}

/** A learning track lists the published Beginner and Advanced courses for a discipline. */
export type LearningStage = 'beginner' | 'advanced';
export interface TrackStageRef {
  stage: LearningStage;
  course: CourseId;
}
export interface LearningTrack {
  id: string;
  name: string;
  courses: TrackStageRef[];
}

const stageOf = (id: CourseId): LearningStage =>
  COURSE_CATALOG.find((course) => course.id === id)?.learningStage ?? 'beginner';

function track(id: string, name: string, courses: CourseId[]): LearningTrack {
  return { id, name, courses: courses.map((course) => ({ stage: stageOf(course), course })) };
}

export const LEARNING_TRACKS: LearningTrack[] = [
  track('html', 'HTML + CSS', ['html', 'html-advanced']),
  track('css', 'CSS', ['css', 'css-advanced']),
  track('javascript', 'JavaScript', ['javascript-1', 'javascript-2', 'javascript-pro']),
  track('typescript', 'TypeScript', ['typescript', 'typescript-advanced']),
  track('react', 'React', ['react', 'react-advanced']),
  track('nextjs', 'Next.js', ['nextjs', 'nextjs-advanced']),
  track('python', 'Python', ['python', 'python-advanced']),
  track('algorithms', 'Algorithms', ['algorithms', 'algorithms-advanced']),
  track('cpp', 'C++', ['cpp', 'cpp-advanced']),
  track('java', 'Java', ['java', 'java-advanced']),
  track('csharp', 'C#', ['csharp', 'csharp-advanced']),
  track('go', 'Go', ['go', 'go-advanced']),
  track('rust', 'Rust', ['rust', 'rust-advanced']),
  track('php', 'PHP', ['php', 'php-advanced']),
  track('ruby', 'Ruby', ['ruby', 'ruby-advanced']),
  track('backend', 'Backend', ['backend', 'backend-pro']),
  track('nodejs', 'Node.js', ['nodejs', 'nodejs-advanced']),
  track('sql', 'SQL', ['sql', 'sql-advanced']),
  track('mongodb', 'MongoDB', ['mongodb']),
  track('bash', 'Bash', ['bash', 'bash-advanced']),
  track('git', 'Git / GitHub', ['git', 'git-advanced']),
  track('mobile', 'Mobile', ['mobile']),
  track('swift', 'Swift', ['swift', 'swift-advanced']),
  track('kotlin', 'Kotlin', ['kotlin']),
  track('telegram-bots', 'Telegram Bots', ['telegram-bots']),
  track('qa-testing', 'QA & Testing', ['qa-testing']),
  track('devops-docker', 'DevOps & Docker', ['devops-docker']),
  track('supabase-saas', 'Supabase SaaS', ['supabase-saas']),
  track('cybersecurity', 'Cybersecurity', ['cybersecurity']),
  track('ai-fundamentals', 'AI Fundamentals', ['ai-fundamentals', 'ai-coding-tools', 'ai-cartoon-shorts']),
  track('ai-business-automation', 'AI Business Automation', ['ai-business-automation']),
  track('python-data-science', 'Python Data Science', ['python-data-science']),
  track('context-engineering', 'Context Engineering', ['context-engineering']),
  track('agent-harness', 'Agent Harness', ['agent-harness']),
  track('ux', 'UX/UI Design', ['ux-design', 'ux-pro']),
  track('figma-ui-design', 'Figma & UI Design', ['figma-ui-design']),
  track('digital-marketing', 'Digital Marketing', ['digital-marketing']),
  track('smm-targeting', 'SMM & Targeting', ['smm-targeting']),
  track('data-analytics', 'Data Analytics', ['data-analytics']),
  track('excel-sheets-ai', 'Excel & Google Sheets + AI', ['excel-sheets-ai']),
  track('business', 'Business', ['business-foundations', 'business-pro']),
  track('freelance-career', 'Freelance & Tech Career', ['freelance-career']),
  track('ecommerce-marketplaces', 'E-Commerce & Marketplaces', ['ecommerce-marketplaces']),
  track('management', 'Management', ['management-foundations']),
  track('communication', 'Communication', ['communication']),
  track('content-creation', 'Content Creation', ['content-creation']),
  track('video-editing', 'Video Editing', ['video-editing']),
  track('english', 'English', ['english-foundations']),
  track('english-for-it', 'English for IT', ['english-for-it']),
  track('ielts-prep', 'IELTS Preparation', ['ielts-prep']),
  track('russian-business', 'Business Russian', ['russian-business']),
  track('digital-literacy', 'Digital Literacy', ['digital-literacy']),
  track('kids-game-dev', 'Kids Game Development', ['kids-game-dev']),
  track('personal-productivity', 'Personal Productivity', ['personal-productivity']),
  track('personal-finance', 'Personal Finance', ['personal-finance']),
  track('office-productivity', 'PC & Office Skills', ['office-productivity']),
  track('architecture', 'Software Architecture', ['architecture-foundations', 'architecture-expert']),
];

export function courseTrack(id: CourseId): LearningTrack | null {
  return LEARNING_TRACKS.find((item) => item.courses.some((entry) => entry.course === id)) ?? null;
}
