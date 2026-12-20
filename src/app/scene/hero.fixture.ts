import { HeroSection } from '../models/descriptor.model';

export const HERO: HeroSection = {
  id: 'home',
  type: 'HERO',
  style: 'SECTION',
  imgPath: 'assets/scene/poster-day-wide.webp',
  primaryHeaderText: 'Manfredi Piraino',
  bio: 'Bio by day',
  cvPath: 'assets/cv.pdf',
  ctaDownload: 'Download CV',
  ctaEmail: 'Email me',
  email: 'me@example.com',
  role: 'Full Stack Software Engineer',
  time: { label: 'Time of day', toNight: 'Make it night', toDay: 'Make it day', nightStatus: 'It is night now', dayStatus: 'It is day now' },
  nightBio: 'Bio at night',
  ctaProjects: 'See the projects',
  sceneAlt: { day: 'Above Rome by day', night: 'Above Rome at night' },
  pauseLabel: 'Pause animation',
  playLabel: 'Play animation',
};
