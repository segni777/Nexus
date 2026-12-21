import { readInsightPayload } from './insight-payload';

describe('insight payload validation', () => {
  it.each([null, [], 'invalid', 42])('rejects non-record payload %j', (value) => {
    expect(readInsightPayload(value)).toEqual({});
  });
  it('omits malformed fields while retaining valid ones', () => {
    expect(
      readInsightPayload({ sentiment: 'positive', confidence: Infinity, highlights: ['ok', 1] }),
    ).toEqual({ sentiment: 'positive' });
  });
  it('retains a valid zero confidence and highlights', () => {
    expect(
      readInsightPayload({ sentiment: 'neutral', confidence: 0, highlights: ['A', 'B'] }),
    ).toEqual({ sentiment: 'neutral', confidence: 0, highlights: ['A', 'B'] });
  });
});
