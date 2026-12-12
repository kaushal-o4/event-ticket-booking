import { beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp, daysFromNow, sampleEvent } from './helpers';

describe('GET /api/events/search', () => {
  let ctx: ReturnType<typeof buildTestApp>;
  let token: string;

  const codes = (res: { body: { events: { code: string }[] } }) => res.body.events.map((e) => e.code);
  const search = (query: Record<string, string>) =>
    ctx.api.get('/api/events/search').query(query).set('Authorization', token);

  beforeEach(async () => {
    ctx = buildTestApp();
    const admin = await ctx.adminToken();
    const add = (overrides: Record<string, unknown>) =>
      ctx.api.post('/api/events').set('Authorization', admin).send(sampleEvent(overrides));

    await add({ code: 'ROCK', name: 'Rock Night', venue: 'Arena Pune', category: 'concert', price: 500, startsAt: daysFromNow(5) });
    await add({ code: 'JAZZ', name: 'Jazz Evening', venue: 'Blue Frog Mumbai', category: 'concert', price: 1200, startsAt: daysFromNow(15) });
    await add({ code: 'DEVCON', name: 'DevCon India', venue: 'Expo Centre Pune', category: 'conference', price: 2500, startsAt: daysFromNow(30) });
    await add({ code: 'IPL', name: 'Cricket Final', venue: 'Wankhede Mumbai', category: 'sports', price: 800, startsAt: daysFromNow(45) });
    token = await ctx.userToken();
  });

  it('returns every upcoming event when no filter is given', async () => {
    expect(codes(await search({}))).toEqual(['ROCK', 'JAZZ', 'DEVCON', 'IPL']);
  });

  it('matches name partially and case-insensitively', async () => {
    expect(codes(await search({ name: 'night' }))).toEqual(['ROCK']);
  });

  it('matches venue partially', async () => {
    expect(codes(await search({ venue: 'pune' }))).toEqual(['ROCK', 'DEVCON']);
  });

  it('filters by category', async () => {
    expect(codes(await search({ category: 'concert' }))).toEqual(['ROCK', 'JAZZ']);
  });

  it('filters by date range (inclusive)', async () => {
    const res = await search({ from: daysFromNow(10), to: daysFromNow(30) });
    expect(codes(res)).toEqual(['JAZZ', 'DEVCON']);
  });

  it('filters by price range (inclusive)', async () => {
    expect(codes(await search({ minPrice: '800', maxPrice: '1200' }))).toEqual(['JAZZ', 'IPL']);
  });

  it('combines filters', async () => {
    expect(codes(await search({ venue: 'mumbai', maxPrice: '1000' }))).toEqual(['IPL']);
  });

  it('includes past events only when the date range asks for them', async () => {
    ctx.setNow(daysFromNow(20)); // ROCK and JAZZ have started
    expect(codes(await search({}))).toEqual(['DEVCON', 'IPL']);
    expect(codes(await search({ from: daysFromNow(0) }))).toEqual(['ROCK', 'JAZZ', 'DEVCON', 'IPL']);
  });

  it.each([
    [{ category: 'circus' }, /category/],
    [{ minPrice: 'cheap' }, /minPrice/],
    [{ from: 'someday' }, /from/],
    [{ minPrice: '900', maxPrice: '100' }, /minPrice/],
  ])('rejects invalid filters %# with 400', async (query, message) => {
    const res = await search(query);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(message);
  });
});
