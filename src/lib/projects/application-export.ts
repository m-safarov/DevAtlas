import type JSZip from 'jszip';
import type { ActiveInterfaceLocale } from '@/lib/locale';
import type { BrowserFinal } from '@/content/projects/browser-finals';
import { WORKSHOPS } from '@/content/projects/application-finals';

type App = NonNullable<BrowserFinal['app']>;
const help = {
  en: {
    nextjs:
      'Install Node.js 22 or newer. In this folder run npm install and npm run dev. Open http://localhost:3000. Search for studio and open a result. Open /api/workshops/paper and /api/workshops/missing to compare the HTTP responses.',
    backend:
      'With Node.js 22 or newer run node server.mjs. Open http://127.0.0.1:4173. Add a booking, try a duplicate and cancel it. Closing the process clears its in-memory reservations.',
    mobile:
      'In the DevAtlas preview you can test the checklist immediately. For a device, use a blank Expo project with App.js as its entry. Copy App.js and the items, toggle and screen folders into that project, then run npx expo start from it. If your project uses Expo Router, import this App from its index screen instead.',
  },
  ru: {
    nextjs:
      'Установите Node.js 22 или новее. В этой папке выполните npm install и npm run dev. Откройте http://localhost:3000. Найдите studio и откройте результат. Сравните ответы /api/workshops/paper и /api/workshops/missing.',
    backend:
      'С Node.js 22 или новее выполните node server.mjs. Откройте http://127.0.0.1:4173. Добавьте бронь, проверьте повтор и отмену. При остановке сервера список очищается.',
    mobile:
      'В DevAtlas список можно проверить сразу. Для телефона возьмите пустой проект Expo, у которого точка входа App.js. Скопируйте App.js и папки items, toggle, screen в этот проект и выполните в нём npx expo start. Если используется Expo Router, импортируйте App с первого экрана.',
  },
  tg: {
    nextjs:
      'Node.js 22 ё навтар лозим аст. Дар ҳамин ҷузвдон npm install ва npm run dev иҷро кунед. http://localhost:3000-ро кушоед. Калимаи studio-ро ҷӯед ва натиҷаро кушоед. Ҷавобҳои /api/workshops/paper ва /api/workshops/missing-ро муқоиса кунед.',
    backend:
      'Бо Node.js 22 ё навтар node server.mjs-ро иҷро кунед. http://127.0.0.1:4173-ро кушоед. Ҷой банд кунед, такрор ва бекоркуниро санҷед. Ҳангоми қатъи сервер рӯйхат пок мешавад.',
    mobile:
      'Дар DevAtlas рӯйхатро ҳозир санҷидан мумкин аст. Барои телефон лоиҳаи холии Expo бо файли асосии App.js гиред. App.js ва ҷузвдонҳои items, toggle, screen-ро он ҷо гузоред ва npx expo start иҷро кунед. Агар Expo Router истифода шавад, App-ро дар экрани ибтидоӣ import кунед.',
  },
};
export const applicationLabels = {
  en: {
    run: 'Run my application',
    update: 'Refresh preview',
    search: 'Search',
    open: 'Available only',
    name: 'Name',
    seats: 'Seats',
    add: 'Book seats',
    remove: 'Cancel booking',
    list: 'Packing list',
    load: 'Load list',
    packed: 'Packed only',
    ready: 'Ready',
    failed: 'Check your three stages and rerun.',
    pending: 'Running…',
    result: 'Result',
    start: 'Run the tests',
    browser: 'Preview',
    input: 'Try your own JSON arguments',
    runInput: 'Run with my input',
    invalid: 'Enter a JSON array of arguments.',
    offline:
      'Run node check.mjs in the extracted folder to test your own code. Requires Node.js 22 or newer.',
  },
  ru: {
    run: 'Запустить моё приложение',
    update: 'Обновить предпросмотр',
    search: 'Поиск',
    open: 'Только со свободными местами',
    name: 'Имя',
    seats: 'Места',
    add: 'Забронировать',
    remove: 'Отменить бронь',
    list: 'Список вещей',
    load: 'Открыть список',
    packed: 'Только собранные',
    ready: 'Готово',
    failed: 'Проверьте три этапа и повторите запуск.',
    pending: 'Выполняется…',
    result: 'Результат',
    start: 'Запустить тесты',
    browser: 'Предпросмотр',
    input: 'Ваши аргументы в JSON',
    runInput: 'Запустить с моими данными',
    invalid: 'Введите массив аргументов в JSON.',
    offline:
      'В распакованной папке выполните node check.mjs для проверки своего кода. Нужен Node.js 22 или новее.',
  },
  tg: {
    run: 'Иҷрои барномаи ман',
    update: 'Нав кардани пешнамоиш',
    search: 'Ҷустуҷӯ',
    open: 'Танҳо бо ҷойҳои холӣ',
    name: 'Ном',
    seats: 'Ҷойҳо',
    add: 'Банд кардан',
    remove: 'Бекор кардани банд',
    list: 'Рӯйхати ашё',
    load: 'Кушодани рӯйхат',
    packed: 'Танҳо ҷамъшуда',
    ready: 'Омода',
    failed: 'Се марҳиларо санҷед ва аз нав иҷро кунед.',
    pending: 'Иҷро мешавад…',
    result: 'Натиҷа',
    start: 'Иҷрои санҷишҳо',
    browser: 'Пешнамоиш',
    input: 'Аргументҳои худ дар JSON',
    runInput: 'Иҷро бо додаҳои ман',
    invalid: 'Массиви аргументҳоро дар JSON нависед.',
    offline:
      'Барои санҷиши коди худ дар ҷузвдони кушодашуда node check.mjs иҷро кунед. Node.js 22 ё навтар лозим аст.',
  },
};
export function appInstructions(app: App, locale: ActiveInterfaceLocale) {
  return help[locale][app];
}

export function addApplication(zip: JSZip, app: App, locale: ActiveInterfaceLocale, title: string) {
  const labels = applicationLabels[locale];
  if (app === 'nextjs') {
    zip.file(
      'package.json',
      JSON.stringify(
        {
          name: 'workshop-directory',
          private: true,
          type: 'module',
          scripts: {
            dev: 'next dev --webpack',
            build: 'next build --webpack',
            start: 'next start',
          },
          dependencies: { next: '16.4.5', react: '19.2.8', 'react-dom': '19.2.8' },
        },
        null,
        2,
      ),
    );
    zip.file('data.js', 'export default ' + JSON.stringify(WORKSHOPS, null, 2) + ';\n');
    zip.file(
      'app/layout.jsx',
      `export const metadata={title:${JSON.stringify(title)}};
export default function Layout({children}){return <html lang="${locale}"><body style={{fontFamily:"system-ui",maxWidth:760,margin:"2rem auto",padding:"1rem"}}>{children}</body></html>}
`,
    );
    zip.file(
      'app/page.jsx',
      `import Link from 'next/link';
import query from '../query/solution.js';
import listing from '../listing/solution.js';
import data from '../data.js';
export default async function Home({searchParams}){
  const filter=query(await searchParams);
  const slugs=listing(data,filter);
  return <main><h1>{${JSON.stringify(title)}}</h1><form><label>{${JSON.stringify(labels.search)}} <input name="q" defaultValue={filter.term}/></label>
  <label><input name="open" type="checkbox" value="1" defaultChecked={filter.open}/>{${JSON.stringify(labels.open)}}</label>
  <button>{${JSON.stringify(labels.search)}}</button></form>
  <p>{slugs.length}</p><ul>{slugs.map(slug=><li key={slug}><Link href={'/workshops/'+slug}>{data.find(w=>w.slug===slug).title}</Link></li>)}</ul></main>;
}
`,
    );
    zip.file(
      'app/workshops/[slug]/page.jsx',
      `import {notFound} from 'next/navigation';
import Link from 'next/link';
import detail from '../../../detail/solution.js';
import data from '../../../data.js';
export default async function Workshop({params}){
  const result=detail(data,(await params).slug);
  if(result.status===404)notFound();
  return <main><Link href="/">← ${title}</Link><h1>{result.workshop.title}</h1><p>${labels.seats}: {result.workshop.seats}</p></main>;
}
`,
    );
    zip.file(
      'app/api/workshops/[slug]/route.js',
      `import detail from '../../../../detail/solution.js';
import data from '../../../../data.js';
export async function GET(_request,{params}){
  const result=detail(data,(await params).slug);
  return Response.json(result.workshop,{status:result.status});
}
`,
    );
  } else if (app === 'backend') {
    zip.file(
      'package.json',
      JSON.stringify(
        {
          name: 'community-bookings',
          private: true,
          type: 'module',
          scripts: { start: 'node server.mjs', test: 'node check.mjs' },
        },
        null,
        2,
      ),
    );
    zip.file(
      'server.mjs',
      `import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import validate from './validate/solution.js';
import change from './change/solution.js';
import summary from './summary/solution.js';

let records=[];
function reply(res,status,value){res.writeHead(status,{'content-type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));}
async function booking(req){let text='';for await(const chunk of req){text+=chunk;if(text.length>8192)return null;}try{return validate(JSON.parse(text))}catch{return null}}
const server=createServer(async(req,res)=>{
  try {
    const {pathname,searchParams}=new URL(req.url,'http://localhost');
    if(req.method==='GET' && pathname==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(await readFile(new URL('index.html',import.meta.url)));return;}
    if(pathname!=='/reservations')return reply(res,404,{error:'unknown path'});
    if(req.method==='GET')return reply(res,200,summary(records));
    let action;
    if(req.method==='POST'){const item=await booking(req);if(!item)return reply(res,400,{error:'invalid booking'});action={...item,type:'add'};}
    else if(req.method==='DELETE'){action={type:'remove',name:searchParams.get('name')};}
    else {res.setHeader('allow','GET, POST, DELETE');return reply(res,405,{error:'method'});}
    const update=change(records,action);
    if(update.status<300)records=update.records;
    return reply(res,update.status,summary(records));
  }catch(error){reply(res,500,{error:String(error.message)})}
});
const port=Number(process.env.PORT||4173);
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
`,
    );
    zip.file(
      'index.html',
      `<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><main style="font:1rem system-ui;max-width:42rem;margin:2rem auto"><h1>${title}</h1><form><label>${labels.name} <input name="person" required></label><label>${labels.seats} <input name="count" type="number" min="1" max="4" value="1"></label><button>${labels.add}</button><button type="button" id="cancel">${labels.remove}</button></form><pre role="status"></pre></main><script>
const form=document.querySelector('form'),statusBox=document.querySelector('pre');
async function request(url,init){try{const res=await fetch(url,init);statusBox.textContent='HTTP '+res.status+'\\n'+JSON.stringify(await res.json(),null,2);}catch(error){statusBox.textContent=String(error)}}
form.onsubmit=e=>{e.preventDefault();request('/reservations',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:form.elements.person.value,seats:Number(form.elements.count.value)})})};
document.querySelector('#cancel').onclick=()=>request('/reservations?name='+encodeURIComponent(form.elements.person.value.trim()),{method:'DELETE'});
request('/reservations');</script></html>`,
    );
  } else {
    zip.file(
      'App.js',
      `import React,{useState} from 'react';
import {View,Text,TextInput,Button,ScrollView,Switch} from 'react-native';
import makeItems from './items/solution.js';
import toggle from './toggle/solution.js';
import screen from './screen/solution.js';
export default function App(){
  const [input,setInput]=useState('Map, Rope, Hat'),[items,setItems]=useState([]),[packedOnly,setPackedOnly]=useState(false);
  const view=screen(items,packedOnly);
  return <ScrollView contentContainerStyle={{padding:24,paddingTop:58,gap:12}}><Text accessibilityRole="header" style={{fontSize:24}}>${title}</Text>
    <Text>${labels.list}</Text><TextInput accessibilityLabel="${labels.list}" style={{borderWidth:1,padding:10}} value={input} onChangeText={setInput}/>
    <Button title="${labels.load}" onPress={()=>setItems(makeItems(input))}/>
    <View style={{flexDirection:'row',alignItems:'center',gap:12}}><Text>${labels.packed}</Text><Switch accessibilityLabel="${labels.packed}" value={packedOnly} onValueChange={setPackedOnly}/></View>
    <Text>{view.packed} / {view.total} {view.ready?'✓':''}</Text>
    {view.visible.map(name=><Button key={name} title={(items.find(i=>i.name===name)?.packed?'✓ ':'○ ')+name} onPress={()=>setItems(previous=>toggle(previous,name))}/>)}
  </ScrollView>;
}
`,
    );
  }
}
