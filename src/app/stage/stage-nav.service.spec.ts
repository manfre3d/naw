import { StageNav, projectSlug, slugify, stageHref } from './stage-nav.service';

describe('StageNav', () => {
  it('reads the topic and the item from the hash', () => {
    const nav = new StageNav();
    nav.setFromHash('#projects/py-tts');
    expect(nav.topic()).toBe('projects');
    expect(nav.item()).toBe('py-tts');

    nav.setFromHash('#skills');
    expect(nav.topic()).toBe('skills');
    expect(nav.item()).toBe('');

    nav.setFromHash('');
    expect(nav.topic()).toBe('');
  });

  it('updates the address before hashchange arrives', () => {
    const nav = new StageNav();
    nav.go('projects', 'py-tts');
    expect(nav.topic()).toBe('projects');
    expect(nav.item()).toBe('py-tts');
    expect(location.hash).toBe('#projects/py-tts');
    history.replaceState(null, '', location.pathname + location.search);
  });

  it('writes addresses and slugs', () => {
    expect(stageHref('projects')).toBe('#projects');
    expect(stageHref('projects', 'py-tts')).toBe('#projects/py-tts');
    expect(slugify('Double-O Agent')).toBe('double-o-agent');
    expect(slugify('Reale Mutua Assicurazioni')).toBe('reale-mutua-assicurazioni');
    expect(slugify('Università Pegaso')).toBe('universita-pegaso');
  });

  it('keeps a renamed project at the address already shared', () => {
    expect(projectSlug({ name: 'Viva Voce', slug: 'py-tts' })).toBe('py-tts');
    expect(projectSlug({ name: 'AiPocondriaco' })).toBe('aipocondriaco');
  });
});
