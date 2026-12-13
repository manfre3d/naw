import { splitLead } from './split-lead';

describe('splitLead', () => {
  it('splits after the first sentence', () => {
    expect(splitLead('First one. Second one. Third.')).toEqual({ lead: 'First one.', rest: 'Second one. Third.' });
  });

  it('keeps everything in the lead when no period is followed by a space', () => {
    expect(splitLead('Uses Node.js and WaveSurfer.js')).toEqual({ lead: 'Uses Node.js and WaveSurfer.js', rest: '' });
    expect(splitLead('Single sentence.')).toEqual({ lead: 'Single sentence.', rest: '' });
  });

  it('ignores dots inside words such as file extensions', () => {
    expect(splitLead('Built on Node.js today. More here.')).toEqual({ lead: 'Built on Node.js today.', rest: 'More here.' });
  });

  it('treats any whitespace after the period as a boundary and trims both parts', () => {
    expect(splitLead('  One.\n  Two. ')).toEqual({ lead: 'One.', rest: 'Two.' });
  });

  it('handles an empty string', () => {
    expect(splitLead('')).toEqual({ lead: '', rest: '' });
  });
});
