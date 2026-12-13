export interface LeadSplit {
  lead: string;
  rest: string;
}

/** Splits text after its first sentence: the first period followed by whitespace. */
export function splitLead(text: string): LeadSplit {
  const match = /\.\s+/.exec(text);
  if (!match) {
    return { lead: text.trim(), rest: '' };
  }
  const end = match.index + 1;
  return { lead: text.slice(0, end).trim(), rest: text.slice(end).trim() };
}
