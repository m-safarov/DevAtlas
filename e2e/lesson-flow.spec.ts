import {test,expect} from '@playwright/test';
import html from '../src/content/courses/html.json';
test('lesson flow teaches prediction and independently editable HTML structure',async({page})=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{
  if(window.top!==window.self)return;
  const key='react-mentor-learning-v2';
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:2,state:{language:'ru',contentLanguage:'ru'}}));
 });
 await page.goto('/courses/html/home?day=2');
 await expect(page.getByRole('alert').filter({hasText:'Сначала изучите урок и отправьте тест за день 1.'})).toBeVisible();
 await page.goto('/courses/html/home?day=1');
 const tabs=page.getByRole('group',{name:'Мой день',exact:true});
 await expect(tabs.getByRole('button',{name:'Изучить',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(tabs.getByRole('button',{name:'Практика',exact:true})).toBeVisible();
 const prediction=page.locator('#html-day-01-flow-understand');
 await prediction.locator('summary').click();
 await prediction.getByRole('radio').nth(1).check();
 await expect(prediction.getByRole('status')).toContainText('Попробуйте ещё раз');
 await prediction.getByRole('radio').first().check();
 await expect(prediction.getByRole('status')).toContainText('Прогноз верный');
 await page.getByText('Посмотреть на примере',{exact:true}).click();
 const demo=page.locator('.html-document-explorer');
 const frame=demo.frameLocator('iframe');
 await expect(frame.getByRole('heading')).toHaveText('Встреча в субботу');
 await demo.getByRole('textbox').fill('Мой клуб');
 await expect(demo.locator('.demo-browser-tab')).toContainText('Мой клуб');
 await expect(frame.getByRole('heading')).toHaveText('Встреча в субботу');
 await demo.getByRole('button',{name:'h1',exact:true}).click();
 await demo.getByRole('textbox').fill('Встреча завтра');
 await expect(frame.getByRole('heading')).toHaveText('Встреча завтра');
 await expect(demo.locator('.demo-browser-tab')).toContainText('Мой клуб');
 // Input is literal text, never parsed into a new executable element.
 await demo.getByRole('textbox').fill('<img src=x onerror=alert(1)>');
 await expect(frame.getByRole('heading')).toHaveText('<img src=x onerror=alert(1)>');
 await expect(frame.locator('img,script')).toHaveCount(0);
 await expect(demo.locator('iframe')).toHaveAttribute('sandbox','');
 await expect(page.locator('[data-lesson-section]')).toHaveCount(5);
 for(const width of [320,390,1280]){
  await page.setViewportSize({width,height:800});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 const lesson=html.lessons.find(item=>item.day===1)!;
 const examLink=page.locator('#html-day-01').getByRole('link',{name:'Ответы и интервью',exact:true});
 await examLink.click();
 await expect(page).toHaveURL('/courses/html/answers?day=1');
 const exam=page.getByRole('region',{name:'Проверка дня',exact:true});
 await expect(exam.getByRole('button',{name:'Начать',exact:true})).toBeDisabled();
 await page.goBack();
 await page.getByRole('button',{name:'Прочитал и понял',exact:true}).click();
 await expect(page.getByRole('button',{name:'Изучено',exact:true})).toBeDisabled();
 await examLink.click();
 await exam.getByRole('button',{name:'Начать',exact:true}).click();
 const questions=exam.locator('.course-question');
 await expect(questions).toHaveCount(lesson.questions.length);
 await questions.first().getByRole('radio').nth(lesson.questions[0].correctIndex).check();
 await exam.getByRole('button',{name:'Отправить ответы',exact:true}).click();
 const result=page.getByRole('region',{name:'Разбор результата',exact:true});
 await expect(result).toContainText(`${Math.round(100/lesson.questions.length)}%`);
 await result.locator('a[href$="#html-day-01-section-3"]').click();
 const theory=page.locator('#html-day-01-section-3');
 await expect(theory).toHaveJSProperty('open',true);
 await expect.poll(()=>theory.evaluate(element=>{
   const top=element.getBoundingClientRect().top;
   return window.scrollY>0&&top>=0&&top<=160;
 })).toBe(true);
 await page.goto('/courses/html/home?day=2');
 await expect(page.locator('#html-day-02 > header > h2')).toBeVisible();
});
