import { describe, expect, it } from 'vitest';
import { isProfane } from '../../src/utils/profanity';

describe('isProfane', () => {
  it.each(['shit', 'Sh1t', 'b1tch', 'F.U.C.K', 'fuuuuck', 'f u c k', 'big_sh1t', 'B4stard', 'ch00tiya'])('catches %s', (s) => {
    expect(isProfane(s)).toBe(true);
  });

  it.each(['Scunthorpe', 'Cassandra', 'Dickens', 'Kshitij', 'Ashish', 'Shitanshu', 'Assam', 'Hancock', 'Grape', 'Asha'])('allows %s', (s) => {
    expect(isProfane(s)).toBe(false);
  });
});
