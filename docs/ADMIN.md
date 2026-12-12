# Админ-панели DevAtlas

Соҳиб ва админ аз танзимоти ҳисоб ба `/admin` мегузаранд. Сервер дар ҳар дархост нақш ва тасдиқи дуқадамиро месанҷад. Барои дидани корбари муайян `/admin/users/[userId]` ва барои таҳрири курс `/admin/courses/[courseId]` истифода мешаванд.

## Нақшҳо

| Нақш   | Чӣ тавр пайдо мешавад                                                 | Чӣ карда метавонад                                                                  |
| ------ | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Соҳиб  | `app_metadata.app_owner = true` дар Supabase Auth | Ҳамаи амалҳои админ. Танҳо соҳиб нақши админро медиҳад ё мегирад ва матни курсҳоро тағйир медиҳад. |
| Админ  | `app_metadata.app_role = admin` аз ҷониби соҳиб | Идора кардани обунаҳои дастӣ, бастан ва нест кардани ҳисоби корбари одӣ, фиристодани паём ва дидани журнал |
| Корбар | —                                                                     | Ба `/api/admin/*` дастрасӣ надорад                                                   |

Соҳиб ва админ бидуни пардохт ба имкониятҳои Ultra дастрасӣ доранд. Барои соҳиб `app_role`-и алоҳида лозим нест. Сервер танҳо қимати мантиқии `true`-ро барои `app_owner` қабул мекунад. Агар корбар обунаи пардохтшуда дошта бошад, панел тариф ва муҳлати онро алоҳида нишон медиҳад. Анҷоми обуна ба ҳуқуқи нақш таъсир намерасонад. Дастрасии Ultra танзимоти провайдер ва [маҳдудияти хароҷоти ёвар](AI-BUDGETS.md)-ро тағйир намедиҳад.

Сервер қоидаҳои амалҳоро дар `forbiddenReason` аз `src/lib/account/admin-users.ts` месанҷад.

- Ҳисоби соҳиб аз маҳрум кардани нақш, бастан ва нест кардан муҳофизат шудааст (`owner_protected`). Админ обунаи дастии соҳибро дароз карда метавонад. Танҳо соҳиб онро бо обунаи нави дастӣ иваз мекунад. Кӯтоҳ ё бекор кардани он дар панел манъ аст.
- Нақши админро танҳо соҳиб медиҳад ё мегирад (`owner_required`). Аз худ гирифтан мумкин нест.
- Админ худашро ва админи дигарро блок ё нест карда наметавонад (`cannot_target_self`, `admin_protected`). Аввал соҳиб нақши админро мегирад.
- Корбари email-тасдиқнашуда ё блокшударо админ кардан мумкин нест.

UI тугмаҳои манъшударо пинҳон мекунад, вале қарорро ҳамеша server мебарорад.

## Ҳамааш аз куҷо меояд

| Чӣ                       | Дар куҷо                                                                      |
| ------------------------ | ----------------------------------------------------------------------------- |
| Рӯйхати корбарон         | Supabase Auth (`auth.users`), хондан бо service-role дар server              |
| Обунаи пардохтшуда        | `public.react_mentor_memberships` (`expert` = Ultra) |
| Дастрасии дастӣ           | `public.react_mentor_plan_grants`, аз ҷумла `granted_by`, `granted_at` ва `revision` |
| Тарифи бартаридошта аз пардохт ва дастрасии дастӣ | `public.react_mentor_effective_memberships` |
| Мукофоти даъват           | `public.devatlas_referral_rewards` |
| Огоҳии тағйири тариф      | `public.react_mentor_plan_events` |
| Матни нашршуда ва таърихи таҳрир | `public.devatlas_content_records`, `public.devatlas_content_revisions` |
| Нақш ва соҳиб            | `auth.users.raw_app_meta_data` → `app_role`, `app_owner`                     |
| Блок                     | Supabase Auth `banned_until` (тавассути `ban_duration`)                      |
| Паёмҳо ба корбар         | `public.react_mentor_notifications`                                          |
| Журнали амалҳо           | `public.react_mentor_admin_audit`                                            |
| 2FA                      | Supabase Auth MFA (TOTP), сатҳи `aal2`                                       |

## Муҳофизат

Пеш аз хондан ё тағйир додани маълумот дар `/api/admin/*` сервер `requireAdmin`-ро аз `src/lib/account/require-admin.ts` даъват мекунад.

1. Сервер токенро бо `auth.getUser` месанҷад. Нақш аз `app_metadata`-и ҷавоби Supabase Auth хонда мешавад. Маълумоти профил, `localStorage` ва майдонҳои дархост ҳуқуқ намедиҳанд.
2. Аккаунти блокшуда (`banned_until` дар оянда) рад мешавад (`account_banned`).
3. Ҳисоб бояд почтаи электронии тасдиқшуда дошта бошад. Воридшавии беном ҳуқуқи админ намедиҳад.
4. Сатҳи сессия бояд `aal2` бошад. Барои ин ҳангоми воридшавӣ рамзи барномаи тасдиқро ворид кунед.
5. Танҳо баъди санҷиш сервер аз калиди махфии Supabase истифода мебарад. Браузер ин калидро намегирад.

Ҳангоми кушодани панел `POST /api/admin/page-session` барои роҳи `/admin` кукии `HttpOnly` месозад. Муҳлати он 15 дақиқа аст. Дархости `DELETE` аз ҳамон сайт танҳо кукиро пок мекунад. Агар сессияи панел ба охир расад, панелро аз танзимоти ҳисоб аз нав кушоед.

Ҳамаи body-ҳо бо zod санҷида мешаванд ва андозаашон маҳдуд аст (413 барои калон).

## Маршрутҳо

| Маршрут                         | Method | Body / параметрҳо                                                     |
| ------------------------------- | ------ | --------------------------------------------------------------------- |
| `/api/admin/users`              | GET    | `page`, `filter` = all / paid / free / expired / admins / banned / strikes, `q` (email), `scope=users` барои корбарони одӣ |
| `/api/admin/users/[userId]`     | GET    | Маълумоти як ҳисоб, обуна, дастрасии дастӣ ва маҳдудиятҳои ёвар |
| `/api/admin/users`              | DELETE | `{ userId, confirmEmail }`                                            |
| `/api/admin/memberships`        | POST   | `userId`, `expectedRevision`, `action` = grant / extend / shorten / revoke. Барои `grant` инчунин `tier` = pro / expert. Барои ҳама ба ҷуз `revoke` шумораи рӯзҳо дар `days` лозим аст. |
| `/api/admin/roles`              | POST   | `{ userId, action: grant\|revoke }` — танҳо соҳиб                      |
| `/api/admin/bans`               | POST   | `ban {userId, days: 1–3650 \| null}` (null = доимӣ), `unban {userId}` |
| `/api/admin/notifications`      | POST   | `{ userId, message }` (1–500 аломат, матни одӣ)                       |
| `/api/admin/audit`              | GET    | `limit` (1–100, пешфарз 30)                                           |
| `/api/admin/content/[courseId]` | GET    | Як сабт аз рӯйи `record` ё `day`. Бе параметр матни худи курс бармегардад. |
| `/api/admin/content/[courseId]` | POST   | Танҳо соҳиб. `action` = preview / save / publish / restore. Бо ҳар амал `record`, `base`, `expected` ва `fields` фиристода мешаванд. Барои барқарорсозӣ рақами нусха дар `restore` лозим аст. |
| `/api/admin/content-history` | GET | `page`, 20 сабт дар як саҳифа |
| `/api/admin/integrations` | GET | Ҳолати пайвастҳо ва дастрасии анбори таҳрирҳо |

Ҳангоми ҷустуҷӯи ҳисоб `404 user_not_found` маънои онро дорад, ки ҳисоб ёфт нашуд. Агар Supabase Auth дастнорас бошад, сервер `503 unavailable` бармегардонад.

## Обуна

- Соҳиб ё админ Pro ё Ultra-ро барои 1–3660 рӯз медиҳад. `grant` муҳлати навро аз лаҳзаи ҷорӣ ҳисоб мекунад. `extend` рӯзҳоро ба муҳлати боқимонда илова мекунад. Агар дастрасӣ ба охир расида бошад, муҳлати иловагӣ аз ҳозир сар мешавад. `shorten` муҳлатро то лаҳзаи ҷорӣ кӯтоҳ карда метавонад.
- `revoke` танҳо дастрасии дастиро бекор мекунад. Обунаи пардохтшуда ва мукофотҳои даъват боқӣ мемонанд. Агар ду тариф фаъол бошанд, Ultra бартарӣ дорад. Муштарӣ пардохтҳои такрории Dodo Payments-ро дар «Идоракунии обуна» идора мекунад. Тафсилот дар [роҳнамои пардохт](BILLING.md).
- Ҳар амал сарлавҳаи `Idempotency-Key` бо UUID-и нав ва майдони `expectedRevision` талаб мекунад. Қимати майдон аз `user.grant.revision` гирифта мешавад. Агар дастрасии дастӣ вуҷуд надошта бошад, `null` фиристед. Баъди қатъи алоқа дархости айнан якхеларо бо ҳамон калид такрор кунед. Барои тағйири корбар ё параметрҳо калиди нав лозим аст (`409 request_conflict`).
- Агар дар ин миён дастрасии дастиро дигар кас тағйир дода бошад, API `409 stale_grant` бармегардонад. Аввал кортро нав кунед. Ҷавоби муваффақ `{ requestId, user: null }` маънои онро дорад, ки тағйирот сабт шуд, вале хондани дубораи корт имкон надошт.
- Як амалиёти пойгоҳи додаҳо дастрасӣ, сабти журнал ва огоҳии корбарро якҷоя менависад. Пас аз навсозии тариф танҳо як равзанаи браузер огоҳиро тавассути `devatlas_claim_plan_event` мегирад. Дигар равзанаҳо ҳам тарифро нав мекунанд.

## Таҳрири курсҳо

Админ матни курс ва таърихи тағйиротро дида метавонад. Танҳо соҳиб матни курс, дарс, машқ ё саволро таҳрир мекунад. `preview` матнро бе сабт нишон медиҳад. `save` нусхаи кориро нигоҳ медорад. Хонандагон онро танҳо баъди `publish` мебинанд. `restore` нусхаи интихобшударо фавран нашр мекунад ва дар таърих сабти нав мегузорад. Нусхаи `0` матни аслии барномаро бармегардонад.

Дар ҳолати `409 revision_conflict` нусхаи дигар аллакай сабт шудааст. `409 source_changed` тағйири матни аслиро мефаҳмонад. Матни кори худро нигоҳ доред ва пеш аз сабти такрорӣ нусхаи ҷориро боз кунед.

## Филтр ва ҷустуҷӯ

- «Ҳама» бе ҷустуҷӯ — саҳифаҳои Supabase Auth (50 нафар).
- Филтр ё ҷустуҷӯ — server корбаронро саҳифа-саҳифа (то 5 × 1000 = 5000 нафар) мехонад ва дар server филтр мекунад. Агар корбарон бештар бошанд, панел огоҳӣ медиҳад (`truncated`).

## Блок

`ban_duration` дар Supabase Auth (`'168h'`, доимӣ `'876000h'` — мисоли ҳуҷҷати Supabase; бардоштан `'none'`).

Чӣ рӯй медиҳад:

- Корбар дигар ворид шуда наметавонад ва токенашро нав карда наметавонад (Supabase хатои `user_banned` медиҳад).
- API-и мо (`requireAdmin`, `authenticatedUser`) ӯро дарҳол рад мекунад.
- RLS дар база ҳам дарҳол рад мекунад: `react_mentor_session_allowed()` акнун `auth.users.banned_until`-ро месанҷад (миграцияи `20261116000000_admin_tools.sql`). Прогресс, профил, подписка, чат ва паёмҳо барои ӯ баста мешаванд.

**Маҳдудият (ростқавлона):**

- Supabase session-и кушодаро маҷбуран намебандад. Access token-и ҳозира то мӯҳлаташ (одатан то 1 соат) ҳамчун JWT эътибор дорад. Ҳамаи policy-ҳои ҷадвалҳо ва Storage-и аватарҳо дар ин проект `react_mentor_session_allowed()`-ро месанҷанд, бинобар ин маълумот дарҳол баста мешавад; вале чизи нав, ки ин функсияро истифода намебарад, то тамом шудани токен кушода мемонад.
- Саҳифаи кушода дар браузери ӯ худ ба худ пӯшида намешавад; дархостҳо хато медиҳанд ва навсозии токенро Supabase рад мекунад. Чӣ тавр сайт ин ҳолатро ба корбар нишон медиҳад, дар браузер санҷида нашудааст.
- Дар Supabase-и воқеӣ санҷида нашудааст, ки `auth.getUser` барои корбари блокшуда маҳз чӣ бармегардонад. Барои ҳамин код `banned_until`-ро худаш месанҷад ва ба он такя намекунад.

## Паём ба корбар

- Админ дар корт «Паём фиристодан»-ро пахш мекунад ва то 500 аломат менависад.
- Server бо service-role ба `react_mentor_notifications` менависад. Корбар танҳо паёмҳои худашро мебинад (RLS) ва танҳо онҳоро бо RPC `react_mentor_mark_notification_read` хондашуда қайд мекунад. `created_by` ба корбар нишон дода намешавад.
- Браузер ҳар 10 сония (танҳо вақте ки вкладка намоён аст ва корбар ворид шудааст) паёмҳои нахондаро мепурсад. Агар корбар дар сайт бошад, паём дар 0–10 сония (бо шабака то ~15) ҳамчун toast пайдо мешавад, ҳангоми пайдо шудан хондашуда қайд мешавад ва баъд аз 8 сония худаш нест мешавад.
- Матн ҳамчун text нишон дода мешавад (React), HTML кор намекунад. Аломатҳои идоракунӣ дар server тоза мешаванд.
- Агар ҷадвал ҳанӯз набошад, toaster ором қатъ мегардад ва хатогӣ намепартояд.

## Журнали амалҳо

`react_mentor_admin_audit`: кӣ (id, email), чӣ, бар кӣ (id, email), кай, тафсилот (тариф, рӯзҳо, дарозии паём — **на матни паём**). RLS фаъол, policy нест; танҳо service-role `select` ва `insert` дорад — таърихро тағйир додан ё нест кардан аз server мумкин нест. Ҷадвал foreign key надорад, то сабт баъд аз нест кардани аккаунт боқӣ монад. Панел 30 сабти охиринро нишон медиҳад.

Барои дастрасии дастӣ хатои сабти журнал тамоми тағйиротро бекор мекунад. Барои амалҳои дигари ҳисоб сервер хатои журналро баъд аз иҷрои амал бо `admin audit write failed` қайд мекунад. Таърихи таҳрири курсҳо дар `devatlas_content_revisions` алоҳида нигоҳ дошта мешавад.

## Мигратсияҳо

Мигратсияҳои `supabase/migrations/`-ро бо тартиби вақт иҷро кунед. Пеш аз навсозӣ дар нусхаи ҷудогонаи пойгоҳи додаҳо гузаришро санҷед. Файлҳои нави тариф ва таҳрир барои иҷрои якдафъаинаанд.

1. `20261116000000_admin_tools.sql` ҷадвалҳои паём ва журналро месозад. Пеш аз мигратсияи тариф бояд мигратсияҳои пардохт ва `20261206063000_referral_rewards.sql` ҳам татбиқ шуда бошанд.
2. `20261212010000_plan_grants.sql` сабтҳои кӯҳнаи `source = 'admin'`-ро аз `react_mentor_memberships` ба `react_mentor_plan_grants` мегузаронад. Сабтҳои пардохт дар ҷадвали аввал мемонанд. Мигратсия намуди `react_mentor_effective_memberships`, ҷадвали огоҳӣ ва функсияи `devatlas_change_plan_grant`-ро месозад. То татбиқи он тағйири дастрасии дастӣ дастнорас аст.
3. `20261212020000_content_revisions.sql` ду ҷадвали таҳрир ва функсияи `devatlas_revise_content`-ро месозад. Танҳо баъди татбиқи он дар муҳити сервер `DEVATLAS_CONTENT_REVISIONS=1` гузоред. Агар қимат дигар бошад ё мавҷуд набошад, API-и таҳрир `503 content_not_enabled` бармегардонад ва курсҳо матни аслиро нишон медиҳанд. Агар хондани анбори таҳрирҳо муваққатан имконнопазир шавад, барнома низ матни аслиро нишон медиҳад.

Дархости зерин ҳолати ҷадвалҳоро бе тағйир додани маълумот месанҷад.

```sql
select
  to_regclass('public.react_mentor_notifications') is not null as notifications_table,
  to_regclass('public.react_mentor_admin_audit') is not null as audit_table,
  (select relrowsecurity from pg_class where oid = 'public.react_mentor_notifications'::regclass) as notifications_rls,
  (select relrowsecurity from pg_class where oid = 'public.react_mentor_admin_audit'::regclass) as audit_rls,
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'react_mentor_memberships'
      and column_name in ('source', 'granted_by', 'granted_at')) as membership_columns,
  (select count(*) from pg_policies
    where schemaname = 'public' and tablename = 'react_mentor_admin_audit') as audit_policies,
  position('banned_until' in pg_get_functiondef('public.react_mentor_session_allowed()'::regprocedure)) > 0 as ban_check,
  has_table_privilege('anon', 'public.react_mentor_notifications', 'select') as anon_reads_notifications,
  has_table_privilege('authenticated', 'public.react_mentor_admin_audit', 'select') as users_read_audit;
```

Натиҷаи интизорӣ `true, true, true, true, 3, 0, true, false, false` аст.

Санҷиши зерин барои тариф ва таҳрир бояд дар ҳамаи сутунҳо `true` баргардонад.

```sql
select
  to_regclass('public.react_mentor_effective_memberships') is not null as membership_view,
  not exists (select from public.react_mentor_memberships where source = 'admin') as grants_moved,
  (select count(*) = 4 from pg_class
    where relnamespace = 'public'::regnamespace and relrowsecurity
      and relname in ('react_mentor_plan_grants', 'react_mentor_plan_events',
                      'devatlas_content_records', 'devatlas_content_revisions')) as rls_enabled,
  not has_function_privilege('authenticated',
    'public.devatlas_change_plan_grant(uuid,uuid,uuid,text,text,integer,uuid)', 'execute') as grant_restricted,
  not has_function_privilege('authenticated',
    'public.devatlas_revise_content(text,text,integer,uuid,text,jsonb,integer)', 'execute') as editor_restricted;
```

## Соҳиби сайт (як маротиба, бо SQL)

Панел соҳиб таъин намекунад. Барои таъини аввалия шахси масъули пойгоҳи додаҳо `USER_ID`-ро бо UUID-и ҳисоби санҷидашуда иваз мекунад. Аввал танҳо `SELECT`-ро иҷро карда, почта ва шахсияти соҳибро санҷед. `UPDATE` ба ҳисоби интихобшуда ҳамаи ҳуқуқҳои соҳибро медиҳад.

```sql
-- 1) Санҷиши шахсият ва ҳолати ҳисоб
select id, email, email_confirmed_at, is_anonymous, banned_until,
       raw_app_meta_data ->> 'app_role' as app_role, raw_app_meta_data -> 'app_owner' as app_owner
from auth.users
where id = 'USER_ID';

-- 2) Таъини соҳиби санҷидашуда
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"app_owner": true}'::jsonb
where id = 'USER_ID' and email_confirmed_at is not null and is_anonymous is not true
  and (banned_until is null or banned_until <= now())
returning id, email, raw_app_meta_data ->> 'app_role' as app_role, raw_app_meta_data -> 'app_owner' as app_owner;
```

Пас аз тағйири нақш аз нав бо тасдиқи дуқадамӣ ворид шавед ва панелро аз танзимот кушоед.

## Танзим

- Барои браузер `NEXT_PUBLIC_SUPABASE_URL` ва `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` лозиманд. Барои лоиҳаҳои кӯҳна `NEXT_PUBLIC_SUPABASE_ANON_KEY` ҳам дастгирӣ мешавад.
- Барои сервер `SUPABASE_SECRET_KEY` ё калиди пешинаи `SUPABASE_SERVICE_ROLE_KEY` лозим аст. Барои калиди махфӣ ҳеҷ гоҳ пешванди `NEXT_PUBLIC_` истифода набаред.
- Соҳиб ва админ бояд дар танзимоти ҳисоби худ тасдиқи дуқадамиро фаъол кунанд.

## Чӣ санҷида шуд ва чӣ не

- `tests/admin-api.test.ts` ҳуқуқи ҳисобҳо ва хатогиҳои Auth-ро бо мизоҷи санҷишӣ месанҷад. Барои амалҳои тариф аз PGlite истифода мебарад.
- `tests/admin-database.test.ts` ва `tests/plan-grants-database.test.ts` мигратсияҳо, RLS, муҳофизати соҳиб, журнал, огоҳӣ, пардохт ва мукофоти даъватро месанҷанд. `tests/admin-content-revisions.test.ts` сабт ва барқарорсозии матни курсҳоро фаро мегирад.
- Воридшавӣ бо ҳисоби воқеӣ ва татбиқи мигратсияҳо дар Supabase-и истеҳсолӣ санҷида нашудаанд.
