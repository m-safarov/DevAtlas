// @vitest-environment node
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {describe,expect,it,vi} from 'vitest';
import { GET as getCatalogStatus } from '@/app/api/courses/route';
import { LEARNING_TOPICS } from '@/content/course';
import {COURSE_CATALOG} from '@/content/courses/catalog';
import {COURSE_IDS} from '@/lib/courses/ids';
import {importedAuditLessons,loadAuditData,summarizeCourse,type AuditLesson} from '../scripts/lib/course-audit';
import type {CourseContent} from '@/lib/courses/schema';
import * as contentLoader from '@/lib/courses/base-content';

describe('complete source-backed course audits',()=>{
  it('serves catalog status metadata that agrees with every real course', async () => {
    const expected = await Promise.all(COURSE_CATALOG.map(async (course) => {
      if (course.id === 'react') {
        return {
          id: course.id,
          ready: true,
          lessons: LEARNING_TOPICS.filter((topic) => topic.month <= 2).length,
          files: 0,
        };
      }

      const { lessons, files } = await contentLoader.loadLocalCourseContent(course.id);
      return {
        id: course.id,
        ready: lessons.length > 0,
        lessons: lessons.filter((lesson) => lesson.day !== undefined).length || lessons.length,
        files: files.length,
        accessTier: 'starter',
      };
    }));

    const response = await getCatalogStatus();
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=60');
    expect(await response.json()).toEqual(expected);
  }, 30000);

  it('loads all catalog courses, including React and Next.js, with honest day totals',async()=>{
    const {rows}=await loadAuditData();
    expect(new Set(rows.map(row=>row.courseId))).toEqual(new Set(COURSE_IDS));
    expect(rows).toHaveLength(COURSE_CATALOG.length);
    expect(rows.find(row=>row.courseId==='react')).toMatchObject({publishedDays:60});
    expect(rows.find(row=>row.courseId==='nextjs')).toMatchObject({publishedDays:20});
    for(const row of rows){
      expect(row.publishedDays).toBe(COURSE_CATALOG.find(course=>course.id===row.courseId)?.publishedDays);
      expect(row.requiredAccessTier).toBe('starter');
      expect(row.practices,row.courseId).toBeGreaterThan(0);
      expect(row.totalQuestions,row.courseId).toBeGreaterThan(0);
      expect(row.staleHits,row.courseId).toEqual([]);
    }
  },30000);

  it('fails if a real course loader is missing or broken instead of reporting partial coverage',async()=>{
    const original=contentLoader.loadLocalCourseContent;
    const loader=vi.spyOn(contentLoader,'loadLocalCourseContent').mockImplementation(id=>id==='nextjs'?Promise.reject(new Error('Missing Next.js curriculum')):original(id));
    try {await expect(loadAuditData()).rejects.toThrow('Missing Next.js curriculum');}
    finally {loader.mockRestore();}
  },30000);

  it('does not inflate daily quiz coverage with unscheduled library questions',()=>{
    const fixture:AuditLesson={id:'day',day:1,sections:1,theoryWords:70,codeExamples:0,recordedOutputs:0,questionIds:['q1'],practiceCount:1,practiceKind:'written',practiceWords:30,hasReferenceAnswer:true,sources:1,capstone:false,texts:{}};
    const library={...fixture,id:'library',day:null,questionIds:Array.from({length:20},(_,index)=>`reference-${index}`)};
    const summary=summarizeCourse('fixture',[fixture,library],1);
    expect(summary).toMatchObject({publishedDays:1,libraryLessons:1,totalQuestions:21,questionsPerDay:1});
    expect(summary.flags).toContain('few-questions');
  });

  it('counts repeated React quiz IDs once in totals while retaining daily assignments',()=>{
    const fixture:AuditLesson={id:'one',day:1,sections:1,theoryWords:70,codeExamples:1,recordedOutputs:0,questionIds:['shared-q'],practiceCount:1,practiceKind:'manual',practiceWords:30,hasReferenceAnswer:false,sources:1,capstone:false,texts:{}};
    expect(summarizeCourse('fixture',[fixture,{...fixture,id:'two',day:2}],1)).toMatchObject({publishedDays:2,totalQuestions:1,questionsPerDay:1,codeDays:2,codePracticeDays:0});
  });

  it('detects capitalized Tajik scope claims as well as Russian and English',()=>{
    const fixture:AuditLesson={id:'one',day:1,sections:1,theoryWords:70,codeExamples:0,recordedOutputs:0,questionIds:['q'],practiceCount:1,practiceKind:'manual',practiceWords:30,hasReferenceAnswer:false,sources:1,capstone:false,texts:{tg:['Рӯзи 1 аз 2.','Ин модули дурӯза аст.']}};
    const summary=summarizeCourse('fixture',[fixture,{...fixture,id:'two',day:2,texts:{}},{...fixture,id:'three',day:3,texts:{}}],1);
    expect(summary.staleHits).toContainEqual({id:'one',loc:'tg',sample:'claims 2 days, actually 3'});
    expect(summary.flags).toContain('stale-copy');
    expect(summary.staleHits).toContainEqual({id:'one',loc:'tg',sample:'дурӯза'});
    expect(summarizeCourse('short',[fixture,{...fixture,id:'two',day:2,texts:{}}],1).staleHits).toEqual([]);
  });

  it('matches the application schedule for legacy courses without explicit day numbers',()=>{
    const text={ru:'Example',tg:'Мисол'};
    const course:CourseContent={courseId:'html',sources:[],files:[],lessons:[{id:'reference',title:text,summary:text,level:'beginner',sourceIds:[],sections:[],questions:[]}]};
    expect(importedAuditLessons(course).map(lesson=>lesson.day)).toEqual([1]);
    const scheduled={...course,lessons:[{...course.lessons[0],id:'day',day:1},course.lessons[0]]};
    expect(importedAuditLessons(scheduled).map(lesson=>lesson.day)).toEqual([1,null]);
  });

  it('scans localized rubric and reference text rather than only summaries and theory',()=>{
    const text={ru:'Example',tg:'Мисол',en:'Example'};
    const course:CourseContent={courseId:'html',sources:[],files:[],lessons:[{id:'example',title:text,summary:text,level:'beginner',sourceIds:[],sections:[],questions:[],practice:{kind:'written',task:text,hint:text,solution:'Reference',referenceAnswer:{...text,tg:'Рӯзи 1 аз 2.'},criteria:[{...text,en:'Day 1 of 2.'}]}}]};
    const row=importedAuditLessons(course)[0];
    expect(row.texts.tg).toContain('Рӯзи 1 аз 2.');
    expect(row.texts.en).toContain('Day 1 of 2.');
  });

  it('runs the documented CLI without silently skipping TypeScript-backed courses',()=>{
    const output=execFileSync(process.execPath,[path.join(process.cwd(),'scripts/track-coverage-report.mjs')],{encoding:'utf8',timeout:30000});
    const total=COURSE_CATALOG.reduce((sum,course)=>sum+(course.publishedDays??0),0);
    expect(output).not.toContain('file missing');
    expect(output).toContain('| Track | Beginner | Advanced |');
    expect(output).toContain('react: 60d');
    expect(output).toContain('nextjs: 20d');
    expect(output).toContain(`Courses audited: ${COURSE_CATALOG.length}/${COURSE_CATALOG.length}`);
    expect(output).toContain(`Total scheduled days across track stages (including React): ${total}`);
    expect(output).toContain(`Total scheduled days across track stages (excluding React): ${total-60}`);
  },40000);
});
