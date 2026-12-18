export interface LinkElement {
  link: string;
  label: string;
}

export interface NavItem {
  description: string;
  link: string;
}

// --- Hero ---
export interface HeroSection {
  id: string;
  type: 'HERO';
  style: string;
  imgPath: string;
  portraitModelPath?: string;
  primaryHeaderText: string;
  bio: string;
  availableForWork: boolean;
  availableText: string;
  cvPath: string;
  ctaDownload: string;
  ctaEmail: string;
  email: string;
  role: string;
  turnHintPointer: string;
  turnHintTouch: string;
  // The scene's two outfits: the switch on the scene, and what the intro says in each.
  outfit: OutfitLabels;
  offBio: string;          // the intro off hours (bio is the one at work)
  ctaProjects: string;     // off hours the main action leads to Projects instead of the CV
  sceneAlt: { work: string; off: string };
  pauseLabel: string;
  playLabel: string;
}

export interface OutfitLabels {
  label: string;       // name of the switch group
  work: string;
  off: string;
  workStatus: string;  // announced when the outfit changes
  offStatus: string;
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
  lead: string;  // one line under the title
  core: CoreSkill[];
  // Evidence under each core skill: "In production" Avio Aero, ...; "Side projects" Double-O Agent, ...
  productionLabel: string;
  sideProjectsLabel: string;
  // Title of the card with the areas.
  tableLabel: string;
  areas: SkillArea[];
}

// --- Experience ---
export interface ExperienceProject {
  client: string;
  name: string;
  // Industry, shown under the client in the list.
  sector: string;
  // Technologies used on the engagement: the Skills section reads them too.
  stack: string[];
  description: string;
}

export interface ExperienceElement {
  company: string;
  role: string;
  period: string;
  projects: ExperienceProject[];
}

export interface ExperienceSection {
  id: string;
  type: 'EXPERIENCE';
  style: string;
  title: string;
  lead: string;  // one line under the title
  // Name of the list of clients.
  navLabel: string;
  roleLabel: string;
  stackLabel: string;
  elements: ExperienceElement[];
}

// --- Education ---
export interface EducationElement {
  institution: string;
  degree: string;
  period: string;
  location: string;
  grade?: string;
  description: string;
}

export interface EducationSection {
  id: string;
  type: 'EDUCATION';
  style: string;
  title: string;
  lead: string;  // one line under the title
  elements: EducationElement[];
}

// --- Projects ---
export interface ProjectElement {
  img: string;
  imgWidth: number;   // intrinsic size, set as width/height attributes to reserve space (no CLS)
  imgHeight: number;
  name: string;
  description: string;
  link?: string;
  liveUrl?: string;
  tags?: string[];
}

export interface ProjectsSection {
  id: string;
  type: 'PROJECTS';
  style: string;
  title: string;
  lead: string;  // one line under the title
  linkLabel: string;
  liveDemoLabel: string;
  stackLabel: string;
  // Name of the row of thumbnails that picks the project.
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
  writeLabel: string;    // label of the email card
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
  linkElements: LinkElement[];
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
