import { HeroSection } from '../models/descriptor.model';

export const HERO: HeroSection = {
  id: 'home',
  type: 'HERO',
  style: 'SECTION',
  primaryHeaderText: 'Manfredi Piraino',
  facts: [{ label: 'Now', text: 'Consultant' }, { label: 'I use', tags: ['Angular', 'Java'] }],
  cvPath: 'assets/cv.pdf',
  ctaDownload: 'Download CV',
  ctaEmail: 'Email me',
  email: 'me@example.com',
  role: 'Full Stack Software Engineer',
  time: { label: 'Time of day', toNight: 'Make it night', toDay: 'Make it day', nightStatus: 'It is night now', dayStatus: 'It is day now' },
  nightFacts: [{ label: 'Evenings', text: 'Side projects' }, { label: 'I use', tags: ['OpenAI'] }],
  ctaProjects: 'See the projects',
  sceneAlt: { day: 'Above Rome by day', night: 'Above Rome at night' },
  loadingLabel: 'Loading scene',
  loadingBytes: '{loaded} of {total} MB',
  pauseLabel: 'Pause animation',
  playLabel: 'Play animation',
  radio: { on: 'Turn the radio on', off: 'Turn the radio off' },
};
