import { http, HttpResponse, delay } from 'msw';

export const mockConfig = { latency: 600, mode: 'ok' };

function makeServerVersion(op) {
  const entity = op.entity;
  const base = { ...entity, version: (entity.version ?? 1) + 1, lastModifiedAt: Date.now() };
  if (op.entityType === 'activity') {
    return {
      ...base,
      title: `${entity.title} (server edit)`,
      duration: entity.duration + 15,
      cost: Math.round(entity.cost * 1.1 * 100) / 100,
    };
  }
  if (op.entityType === 'day') return { ...base, title: `${entity.title} (server edit)` };
  return { ...base, name: `${entity.name} (server edit)` };
}

export const handlers = [
  http.post('/api/sync', async ({ request }) => {
    await delay(mockConfig.latency);
    const body = await request.json();

    if (mockConfig.mode === '500') {
      return HttpResponse.json({ message: 'Simulated server error' }, { status: 500 });
    }

    if (mockConfig.mode === '409' && !body.force) {
      const op = body.ops.find((candidate) => candidate.type === 'upsert');
      if (op) {
        return HttpResponse.json(
          { message: 'Version conflict', entityType: op.entityType, server: makeServerVersion(op) },
          { status: 409 },
        );
      }
    }

    return HttpResponse.json({ ok: true, syncedAt: Date.now() });
  }),
];
