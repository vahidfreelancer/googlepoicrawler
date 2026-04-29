import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Logger } from '../../src/utils/logger';
import { PlacesService } from '../../src/services/places';

describe('PlacesService integration', () => {
  const originalApiKey = process.env.GOOGLE_API_KEY;

  beforeEach(() => {
    vi.useFakeTimers();
    process.env.GOOGLE_API_KEY = 'test-key';
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    if (originalApiKey === undefined) {
      delete process.env.GOOGLE_API_KEY;
    } else {
      process.env.GOOGLE_API_KEY = originalApiKey;
    }
  });

  it('retries on rate limits and eventually succeeds', async () => {
    const warnSpy = vi.spyOn(Logger, 'warn').mockImplementation(() => {});
    const fetchMock = vi.mocked(fetch);

    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        text: async () => JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED' } }),
      } as Response)
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        text: async () => JSON.stringify({ error: { status: 'OVER_QUERY_LIMIT' } }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ places: [{ id: 'poi-1' }] }),
      } as Response);

    // 1. Initiate the call. It returns a pending promise.
    const promise = PlacesService.getNearbyPlaces(38.5, -120.2, 200);

    // 2. Run all scheduled timers (the retries) to completion.
    // This will allow the entire async chain to execute.
    await vi.runAllTimersAsync();

    // 3. NOW the promise has settled. Await its final result.
    const result = await promise;

    expect(result).toEqual([{ id: 'poi-1' }]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(warnSpy).toHaveBeenCalledTimes(2);
  }, 10000);
});
