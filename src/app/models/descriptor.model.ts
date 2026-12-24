export interface NavItem {
  description: string;
  link: string;
}

// --- Hero ---
// One line of the Profile sheet: a label with a text or a list of technologies.
export interface HeroFact {
  label: string;
  text?: string;
  tags?: string[];
}

export interface HeroSection {
  id: string;
  type: 'HERO';
  style: string;
  primaryHeaderText: string;
  facts: HeroFact[];       // by day
  cvPath: string;
  ctaDownload: string;
  ctaEmail: string;
  email: string;
  role: string;
  // The scene's day and night: the switch in the bar, and what the sheet says in each.
  time: TimeLabels;
  nightFacts: HeroFact[];  // at night, as many as by day
  ctaProjects: string;     // at night the main action leads to Projects instead of the CV
  sceneAlt: { day: string; night: string };
  loadingLabel: string;  // while the scene downloads: its name and the caption's title
  loadingBytes: string;  // "{loaded} MB su {total} MB", in the caption
  pauseLabel: string;
  playLabel: string;
  radio: { on: string; off: string };  // the radio beside the subject: what pressing it does
}

export interface TimeLabels {
  label: string;        // name of the controls group
  toNight: string;      // the button by day
  toDay: string;        // the button at night
  nightStatus: string;  // announced when the time changes
  dayStatus: string;
}

// --- Skills ---
// Where a skill was used is not written here: it is read from the clients'
// stacks (Experience) and the projects' tags (Projects), by name.
export interface CoreSkill {
  name: string;
  // The stack and tag names that count as using it.
  uses: string[];
}

export interface SkillArea {
  name: string;
  skills: string[];
}

export interface SkillsSection {
  id: string;
  type: 'SKILLS';
  style: string;
  title: string;
  lead: string;  // one line beside the title
  coreLabel: string;  // name of the group of core skills
  core: CoreSkill[];
  evidence: EvidenceLabels;
  clientsLabel: string;
  projectsLabel: string;
  tableLabel: string;  // name of the group with every skill by area
  unusedNote: string;  // what the dashed outline means
  areas: SkillArea[];
}

// "3 clients in production and 2 side projects"; {n} is the number.
export interface EvidenceLabels {
  client: string;
  clients: string;
  project: string;
  projects: string;
  and: string;
}

// --- Experience ---
export interface ExperienceProject {
  client: string;
  // Where the full name does not fit: a closed panel, the pictures in Skills.
  shortName?: string;
  sector: string;
  // The picture of the engagement: it says the sector before the text does.
  art: string;
  headline: string;
  description: string;
  // What it changed, with a figure: set large, in red.
  result?: { value: string; text: string };
  // Technologies used on the engagement: the Skills section reads them too.
  stack: string[];
}

export interface ExperienceElement {
  company: string;
  note?: string;  // beside the name: who the work was for. The role is in the lead, once
  period: string;
  projects: ExperienceProject[];
}

export interface ExperienceSection {
  id: string;
  type: 'EXPERIENCE';
  style: string;
  title: string;
  lead: string;  // one line beside the title
  // Name of the strip of clients.
  navLabel: string;
  stackLabel: string;
  elements: ExperienceElement[];
}

// --- Education ---
export interface EducationElement {
  institution: string;
  degree: string;
  period: string;
  location: string;
  result?: string;      // the grade: set large, in red
  resultNote?: string;
  duration?: string;    // of a course with no grade
  description: string;
}

export interface EducationSection {
  id: string;
  type: 'EDUCATION';
  style: string;
  title: string;
  lead: string;  // one line under the title
  img: string;   // the subject, sitting on the last step
  imgAlt: string;
  elements: EducationElement[];  // latest first
}

// --- Projects ---
export interface ProjectElement {
  img: string;
  imgWidth: number;   // intrinsic size, set as width/height attributes to reserve space (no CLS)
  imgHeight: number;
  name: string;
  slug?: string;  // the address, when it no longer follows the name
  tagline: string;  // what it is, in a few words: on the tab that picks it
  // The story in three panels.
  case: string;
  what: string;
  how: string;
  link?: string;
  liveUrl?: string;
  tags?: string[];
}

export interface ProjectsSection {
  id: string;
  type: 'PROJECTS';
  style: string;
  title: string;
  lead: string;  // the caption of the scene
  linkLabel: string;
  liveDemoLabel: string;
  stackLabel: string;
  caseLabel: string;
  whatLabel: string;
  howLabel: string;
  // Name of the row of tabs that picks the project.
  navLabel: string;
  elements: ProjectElement[];
}

// --- Contacts ---
// Another way to reach me, under the email: a profile, or the CV to download.
export interface ContactChannel {
  label: string;
  text: string;
  href: string;
  download?: boolean;
  icon: ContactIcon;
}

export type ContactIcon = 'linkedin' | 'github' | 'file';

export interface ContactsSection {
  id: string;
  type: 'CONTACTS';
  style: string;
  mail: string;
  primaryTitleText: string;
  secondaryTitleText: string;
  writeLabel: string;
  copyLabel: string;
  copiedLabel: string;
  copiedStatus: string;  // announced to screen readers
  channels: ContactChannel[];
}

// --- Header ---
export interface HeaderSection {
  id: string;
  type: 'HEADER';
  animation: boolean;
  style?: string;
  nav: {
    navigationList: NavItem[];
    // Compact layouts show one tab for two topics, with a switch between them inside.
    mergeOnCompact?: { from: string; into: string; label: string };
  };
}

// --- Footer ---
export interface FooterSection {
  id: string;
  type: 'FOOTER';
  style: string;
  footerText: string;
  legalLinks: NavItem[];
}

export type DescriptorSection =
  | HeaderSection
  | HeroSection
  | SkillsSection
  | ExperienceSection
  | EducationSection
  | ProjectsSection
  | ContactsSection
  | FooterSection;
