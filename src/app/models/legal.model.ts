export type LegalDocKey = 'privacy' | 'terms';

export interface LegalLink {
  label: string;
  href: string;
}

export interface LegalSection {
  heading: string;
  paragraphs: string[];
  links?: LegalLink[];
}

export interface LegalDocument {
  title: string;
  description: string;
  updated: string;
  sections: LegalSection[];
}

export interface LegalContent {
  ui: {
    home: string;
    updatedLabel: string;
    privacy: string;
    terms: string;
  };
  privacy: LegalDocument;
  terms: LegalDocument;
}
