import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;

  const create = () => {
    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('subDescriptor', { id: 'header', type: 'HEADER', animation: false, nav: { navigationList: [{ description: 'Skills', link: '#skills' }] } });
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderComponent]
    })
    .compileComponents();
  });

  afterEach(() => document.getElementById('home')?.remove());

  it('should create', () => {
    create();
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('starts on the band, as prerendered', () => {
    create();
    expect(component.onBand()).toBeTrue();
  });

  it('reflects the band state as a host class', () => {
    create();
    const host: HTMLElement = fixture.nativeElement;
    component.onBand.set(true);
    fixture.detectChanges();
    expect(host.classList).toContain('on-band');

    component.onBand.set(false);
    fixture.detectChanges();
    expect(host.classList).not.toContain('on-band');
  });

  it('falls back to glass on pages without the hero', async () => {
    create();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(component.onBand()).toBeFalse();
    expect(fixture.nativeElement.classList).not.toContain('on-band');
  });

  it('stays on the band while the hero is in view below the header', async () => {
    const hero = document.createElement('div');
    hero.id = 'home';
    hero.style.height = '2000px';
    document.body.prepend(hero);

    create();
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r, 100));
    fixture.detectChanges();
    expect(component.onBand()).toBeTrue();
  });
});
