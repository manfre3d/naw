import { Location, PlatformLocation } from '@angular/common';
import { MockPlatformLocation } from '@angular/common/testing';
import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';

describe('NotFoundComponent', () => {
  async function open(address: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: PlatformLocation, useFactory: () => new MockPlatformLocation({ startUrl: `http://site.test${address}` }) },
      ],
    });
    const harness = await RouterTestingHarness.create(address);
    return harness.routeNativeElement!;
  }
  const links = (el: HTMLElement) => [...el.querySelectorAll('main a')].map((a) => a.getAttribute('href'));

  for (const address of ['/404', '/no/such/page']) {
    it(`answers ${address} without changing it, with a way to every topic`, async () => {
      const el = await open(address);
      expect(el.querySelector('h1')?.textContent).toBe('This page does not exist');
      expect(TestBed.inject(Location).path()).toBe(address);
      expect(links(el)).toEqual(['./', '#projects', '#experience', '#skills', '#education', '#contacts']);
    });
  }

  it('speaks Italian under /it/, and its links stay there', async () => {
    const el = await open('/it/nessuna');
    expect(el.querySelector('h1')?.textContent).toBe('Questa pagina non esiste');
    expect(links(el)).toEqual(['it/', 'it/#projects', 'it/#experience', 'it/#skills', 'it/#education', 'it/#contacts']);
  });

  it('stays out of search results', async () => {
    await open('/nope');
    expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe('noindex, follow');
  });
});
