import { describe, it, expect } from 'vitest';
import { formatFillOption, intToABC } from './util';

describe('intToABC', () => {
    it('uses zero-based labels across letter boundaries', () => {
        expect([0, 25, 26, 27, 51, 52, 701, 702].map(intToABC))
            .toEqual(['A', 'Z', 'AA', 'AB', 'AZ', 'BA', 'ZZ', 'AAA']);
    });
});

describe('formatFillOption', () => {
    it('continues after Z when adding blanks to existing options', () => {
        const options = formatFillOption('___ '.repeat(26), []);
        const extended = formatFillOption('___ '.repeat(28), options);
        expect(extended.slice(25).map(item => item.content))
            .toEqual(['答案Z', '答案AA', '答案AB']);
    });
});
