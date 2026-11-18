import { loadStudioChildHistory, type StudioHistoryParent } from './studioVersionChildrenBatch';

const parents = (n: number): StudioHistoryParent[] =>
  Array.from({ length: n }, (_, i) => ({ id: i + 1, userId: 44, children: 1 }));

test('100 parent versions use only four grouped child requests', async () => {
  const batch = jest.fn(async (ids: number[]) =>
    Object.fromEntries(ids.map((id) => [String(id), [{ id: id + 100, parentId: id, userId: 44 }]]))
  );
  const old = jest.fn();
  const data = await loadStudioChildHistory(parents(100), batch, old);
  expect(batch).toHaveBeenCalledTimes(4);
  expect(data).toHaveLength(100);
  expect(old).not.toHaveBeenCalled();
});

test('falls back to existing owner-scoped endpoint when backend batch is unavailable', async () => {
  const batch = jest.fn().mockRejectedValue(new Error('not deployed'));
  const old = jest.fn(async (parent: StudioHistoryParent) => [
    { parentId: parent.id, userId: parent.userId },
  ]);
  const data = await loadStudioChildHistory(parents(3), batch, old);
  expect(data).toHaveLength(3);
  expect(old).toHaveBeenCalledTimes(3);
});

test('batch drops another users child version without exposing it', async () => {
  const batch = jest.fn(async () => ({
    '1': [
      { parentId: 1, userId: 99 },
      { parentId: 1, userId: 44 },
    ],
  }));
  const data = await loadStudioChildHistory(parents(1), batch, jest.fn());
  expect(data).toEqual([{ parentId: 1, userId: 44 }]);
});

test('parents with no children generate no network calls', async () => {
  const batch = jest.fn();
  const old = jest.fn();
  const data = await loadStudioChildHistory([{ id: 20, userId: 44, children: 0 }], batch, old);
  expect(data).toEqual([]);
  expect(batch).not.toHaveBeenCalled();
});
