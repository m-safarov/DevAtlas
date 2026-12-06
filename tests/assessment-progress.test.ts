// @vitest-environment node
import {beforeEach,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({user:vi.fn(),client:vi.fn(),from:vi.fn(),select:vi.fn(),eq:vi.fn(),order:vi.fn(),limit:vi.fn(),in:vi.fn()}));
vi.mock('@/lib/account/require-user',()=>({authenticatedUser:mocks.user}));
vi.mock('@/lib/supabase/server',()=>({getSupabaseServerClient:mocks.client}));
import {GET} from '@/app/api/assessments/progress/route';
const request=()=>new Request('https://example.test/api/assessments/progress?courseId=html&lessonId=html-day-01&userId=forged',{headers:{authorization:'Bearer valid'}});
beforeEach(()=>{
 vi.resetAllMocks();mocks.user.mockResolvedValue({id:'actual-user'});
 const chain={select:mocks.select,eq:mocks.eq,order:mocks.order,limit:mocks.limit,in:mocks.in};
 mocks.client.mockReturnValue({from:mocks.from});mocks.from.mockReturnValue(chain);
 mocks.select.mockReturnValue(chain);mocks.eq.mockReturnValue(chain);mocks.order.mockReturnValue(chain);
 mocks.limit.mockResolvedValue({data:[{attempt_id:'real',mastered:true}],error:null});
 mocks.in.mockResolvedValue({data:[{lesson_id:'html-day-01'}],error:null});
});
it('requires identity and derives the history owner from it',async()=>{
 const response=await GET(request());expect(response.status).toBe(200);expect(response.headers.get('Cache-Control')).toContain('no-store');
 expect(mocks.eq).toHaveBeenCalledWith('user_id','actual-user');expect(mocks.limit).toHaveBeenCalledWith(20);
 expect(await response.json()).toEqual({attempts:[{attempt_id:'real',mastered:true}]});
 mocks.user.mockResolvedValue(null);expect((await GET(request())).status).toBe(401);
});
it('reports absent migration, service and network failure without fabricating history',async()=>{
 mocks.limit.mockResolvedValue({data:null,error:{code:'42P01'}});expect((await GET(request())).status).toBe(503);
 mocks.limit.mockRejectedValue(new Error('offline'));expect((await GET(request())).status).toBe(503);
 mocks.client.mockReturnValue(null);expect((await GET(request())).status).toBe(503);
});

it('includes previously verified HTML work while reporting that the course has too few checkpoints to gate', async () => {
  const request = new Request('https://example.test/api/assessments/progress?view=checkpoints&courseId=html', {
    headers: { authorization: 'Bearer valid' },
  });
  const response = await GET(request);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    eligible: false, required: 10, available: 1, credits: 1, next: null, unlocked: null,
  });
  expect(mocks.from).toHaveBeenCalledWith('react_mentor_checkpoint_credits');
  expect(mocks.eq).toHaveBeenCalledWith('user_id', 'actual-user');
  expect(mocks.in).toHaveBeenCalledWith('lesson_id', ['html-day-01']);
  mocks.in.mockResolvedValue({ data: null, error: { code: '42P01' } });
  expect((await GET(request)).status).toBe(503);
});

it('reports unsupported courses without pretending that zero is an earned or missing pass', async () => {
  const response = await GET(new Request('https://example.test/api/assessments/progress?view=checkpoints&courseId=react', {
    headers: { authorization: 'Bearer valid' },
  }));
  expect(await response.json()).toEqual({
    eligible: false, required: 10, available: 0, credits: 0, next: null, unlocked: null,
  });
  expect(mocks.from).not.toHaveBeenCalled();
});
