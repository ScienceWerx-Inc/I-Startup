import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The free version (score and readiness band) has no course: the course, its lessons and
 * every course API open only after the one-time payment for the full report, or when an
 * admin built the course for the founder. These tests drive the real route handlers over an
 * in-memory store.
 */

type Doc = Record<string, unknown>;
const store = new Map<string, Map<string, Doc>>();
const table = (name: string) => {
  if (!store.has(name)) store.set(name, new Map());
  return store.get(name)!;
};

function query(name: string, filters: [string, unknown][] = []) {
  return {
    where: (field: string, _op: string, value: unknown) => query(name, [...filters, [field, value]]),
    limit: () => query(name, filters),
    orderBy: () => query(name, filters),
    get: async () => {
      const docs = [...table(name).entries()]
        .filter(([, d]) => filters.every(([f, v]) => d[f] === v))
        .map(([id, d]) => ({ id, data: () => d, get: (f: string) => d[f], exists: true }));
      return { docs, empty: docs.length === 0 };
    },
  };
}

vi.mock('@/lib/db', () => ({
  col: (name: string) => ({
    ...query(name),
    doc: (id: string) => ({
      get: async () => {
        const d = table(name).get(id);
        return { id, exists: Boolean(d), data: () => d, get: (f: string) => d?.[f] };
      },
      create: async (d: Doc) => {
        if (table(name).has(id)) throw Object.assign(new Error('exists'), { code: 6 });
        table(name).set(id, d);
      },
      update: async (d: Doc) => table(name).set(id, { ...table(name).get(id), ...d }),
    }),
  }),
  rows: async (q: { get: () => Promise<{ docs: { id: string; data: () => Doc }[] }> }) =>
    (await q.get()).docs.map((d) => ({ id: d.id, ...d.data() })),
  db: () => {
    throw new Error('transactions are not reached by a locked course');
  },
  nowIso: () => '2026-12-03T00:00:00.000Z',
  isAlreadyExists: (e: { code?: number }) => e?.code === 6,
}));

const session = { userId: null as string | null };
vi.mock('@/lib/account', () => ({
  sessionUserId: async () => session.userId,
  currentUser: async () => (session.userId ? { id: session.userId, email: `${session.userId}@example.com`, full_name: 'F' } : null),
}));

const completeLesson = vi.fn(async () => ({ progress: { percent: 50 }, completion: { complete: false } }));
vi.mock('@/brico/lms', () => ({
  lessonContentId: (id: string) => `lc_${id}`,
  lms: () => ({ completeLesson, canAccessLesson: async () => ({ allowed: true }), enroll: async () => ({ ok: true }) }),
  lmsRepos: () => {
    const none = { get: async () => null };
    return { courses: none, enrollments: none, progress: none, curricula: none, certificates: none, lessonContent: none };
  },
}));
vi.mock('@/brico/assessment', () => ({ assessment: () => ({}), assessmentRepos: () => ({}) }));
vi.mock('@/lib/gap-course/ai', () => ({}));
vi.mock('@/lib/lessons/narration-clips', () => ({ slideClip: vi.fn() }));

const company = { value: null as null | { id: string; lead_user_id: string; members: { user_id: string }[] } };
vi.mock('@/lib/company', () => ({
  getCompany: async () => company.value,
  companyForUser: async () => company.value,
  ensureCompany: async () => company.value,
  isMember: (c: typeof company.value, userId: string) => Boolean(c?.members.some((m) => m.user_id === userId)),
  memberUserIds: (c: NonNullable<typeof company.value>) => c.members.map((m) => m.user_id),
}));

const { courseAccess } = await import('@/lib/payments');
const { courseUnlocked } = await import('@/lib/gap-course/service');
const { getCourseView } = await import('@/lib/gap-course/view');
const course = await import('@/app/api/course/route');
const checkpoint = await import('@/app/api/course/checkpoint/route');
const progress = await import('@/app/api/course/progress/route');
const quiz = await import('@/app/api/course/quiz/route');
const review = await import('@/app/api/course/review/route');
const narration = await import('@/app/api/course/narration/route');

const FOUNDER = 'founder-1';
const REPORT = '11111111-2222-4333-8444-555555555555';
const COURSE = `gap_${REPORT}`;
const LESSON = 'les_abc123';

function seedJob(extra: Doc = {}) {
  table('reports').set(REPORT, { user_id: FOUNDER });
  table('courseJobs').set(REPORT, {
    id: REPORT,
    user_id: FOUNDER,
    course_id: COURSE,
    status: 'ready',
    plan: { modules: [], startup: { name: 'X' }, finalScore: 300 },
    modules: [{ id: 'sec_1', key: 'market', title: 'M', lessons: [{ id: LESSON, title: 'L', status: 'done' }] }],
    created_at: '2026-12-01T00:00:00.000Z',
    ...extra,
  });
}

const pay = (userId: string, product: 'report' | 'course', status: 'paid' | 'pending' = 'paid') =>
  table('purchases').set(`p_${userId}_${product}`, { user_id: userId, product, status });

const post = (body: unknown) =>
  new Request('http://test/api', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
const get = (qs: string) => new Request(`http://test/api?${qs}`);

beforeEach(() => {
  store.clear();
  company.value = null;
  session.userId = FOUNDER;
  completeLesson.mockClear();
  vi.unstubAllEnvs();
});

describe('courseAccess: only after the one-time payment', () => {
  it('is closed with no purchase, or only a pending one', async () => {
    expect(await courseAccess(FOUNDER)).toBe(false);
    pay(FOUNDER, 'report', 'pending');
    expect(await courseAccess(FOUNDER)).toBe(false);
  });

  it('opens with the paid full report ($49), or a paid legacy course purchase', async () => {
    pay(FOUNDER, 'report');
    expect(await courseAccess(FOUNDER)).toBe(true);
    store.clear();
    pay(FOUNDER, 'course');
    expect(await courseAccess(FOUNDER)).toBe(true);
  });

  it('has no env switch that opens it for free', async () => {
    vi.stubEnv('COURSE_PAYWALL', 'off');
    vi.stubEnv('REPORT_PAYWALL', 'off');
    expect(await courseAccess(FOUNDER)).toBe(false);
  });

  it("is open for a course an admin built for the founder, and for co-founders on the lead's payment", async () => {
    expect(await courseUnlocked({ user_id: FOUNDER, created_by: 'admin@example.com' })).toBe(true);
    expect(await courseUnlocked({ user_id: FOUNDER })).toBe(false);
    pay(FOUNDER, 'report');
    expect(await courseUnlocked({ user_id: FOUNDER })).toBe(true);
  });
});

describe('course API for a founder who has not paid', () => {
  beforeEach(() => seedJob());

  it('refuses to start, write or publish the course (402)', async () => {
    for (const body of [
      { op: 'start', reportId: REPORT },
      { op: 'lesson', reportId: REPORT, lessonId: LESSON },
      { op: 'finish', reportId: REPORT },
    ]) {
      const res = await course.POST(post(body));
      expect(res.status, body.op).toBe(402);
    }
  });

  it('does not hand back an existing course job (402)', async () => {
    expect((await course.GET(get(`reportId=${REPORT}`))).status).toBe(402);
  });

  it('refuses checkpoints and progress, and never reaches the LMS', async () => {
    expect((await checkpoint.POST(post({ courseId: COURSE, lessonId: LESSON, optionId: 'a' }))).status).toBe(402);
    expect((await progress.POST(post({ courseId: COURSE, lessonId: LESSON }))).status).toBe(402);
    expect(completeLesson).not.toHaveBeenCalled();
  });

  it('serves no quiz, review or narration (404)', async () => {
    expect((await quiz.GET(get(`courseId=${COURSE}&lessonId=quiz_abc123`))).status).toBe(404);
    expect((await quiz.POST(post({ op: 'start', courseId: COURSE, lessonId: 'quiz_abc123' }))).status).toBe(404);
    expect((await review.GET(get(`courseId=${COURSE}`))).status).toBe(404);
    expect((await narration.GET(get(`courseId=${COURSE}&lessonId=${LESSON}&slide=0&h=abc`))).status).toBe(404);
  });

  it('gives course pages nothing to render', async () => {
    expect(await getCourseView(FOUNDER, COURSE)).toBeNull();
  });
});

describe('course API once paid', () => {
  it('returns the job, records progress, and renders the course', async () => {
    seedJob();
    pay(FOUNDER, 'report');
    const res = await course.GET(get(`reportId=${REPORT}`));
    expect(res.status).toBe(200);
    expect((await res.json()).job).not.toBeNull();
    expect((await progress.POST(post({ courseId: COURSE, lessonId: LESSON }))).status).toBe(200);
    expect(completeLesson).toHaveBeenCalledOnce();
    expect(await getCourseView(FOUNDER, COURSE)).not.toBeNull();
  });

  it("opens the lead's course to a co-founder on the lead's payment, not before", async () => {
    seedJob();
    company.value = { id: 'c1', lead_user_id: FOUNDER, members: [{ user_id: FOUNDER }, { user_id: 'cofounder' }] };
    expect(await getCourseView('cofounder', COURSE)).toBeNull();
    pay(FOUNDER, 'report');
    expect(await getCourseView('cofounder', COURSE)).not.toBeNull();
  });

  it('opens an admin-built course without a purchase', async () => {
    seedJob({ created_by: 'admin@example.com' });
    expect(await getCourseView(FOUNDER, COURSE)).not.toBeNull();
  });
});

describe('signed out', () => {
  it('gets 401 from every course route', async () => {
    session.userId = null;
    expect((await course.GET(get(`reportId=${REPORT}`))).status).toBe(401);
    expect((await course.POST(post({ op: 'start', reportId: REPORT }))).status).toBe(401);
    expect((await checkpoint.POST(post({}))).status).toBe(401);
    expect((await progress.POST(post({}))).status).toBe(401);
    expect((await quiz.GET(get(''))).status).toBe(401);
    expect((await review.GET(get(''))).status).toBe(401);
    expect((await narration.GET(get(''))).status).toBe(401);
  });
});
