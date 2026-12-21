import { TestBed } from '@angular/core/testing';

import { DemoWarmup } from './demo-warmup.service';

describe('DemoWarmup', () => {
  let warmup: DemoWarmup;
  let fetchSpy: jasmine.Spy;

  beforeEach(() => {
    jasmine.clock().install().mockDate(new Date(2026, 11, 21));
    fetchSpy = spyOn(window, 'fetch').and.resolveTo(new Response());
    warmup = TestBed.inject(DemoWarmup);
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    delete (navigator as { connection?: unknown }).connection;
  });

  it('calls every demo once, without cookies or referrer', () => {
    warmup.wake(['https://a.test', 'https://b.test']);
    warmup.wake(['https://a.test', 'https://b.test']);
    expect(fetchSpy.calls.allArgs().map(([url]) => url)).toEqual(['https://a.test', 'https://b.test']);
    expect(fetchSpy.calls.first().args[1]).toEqual(jasmine.objectContaining({ mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer' }));
  });

  it('calls again once a demo may have gone back to sleep', () => {
    warmup.wake(['https://a.test']);
    jasmine.clock().tick(10 * 60 * 1000);
    warmup.wake(['https://a.test']);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('may call again after a failure', async () => {
    fetchSpy.and.rejectWith(new TypeError('offline'));
    warmup.wake(['https://a.test']);
    await Promise.resolve().then(() => undefined);
    warmup.wake(['https://a.test']);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('calls nothing with Save-Data', () => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
    warmup.wake(['https://a.test']);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
