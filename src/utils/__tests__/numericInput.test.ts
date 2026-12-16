import { describe, expect, it } from 'vitest';
import {
  isValidNumericDraft,
  parseNumericDraft,
  resolveNumericBlur,
} from '../numericInput';

describe('numericInput helpers', () => {
  it('allows empty string so users can delete the last digit without snapping to 0', () => {
    expect(isValidNumericDraft('', false)).toBe(true);
    expect(isValidNumericDraft('', true)).toBe(true);
    expect(parseNumericDraft('')).toBeNull();
  });

  it('validates integer vs decimal drafts', () => {
    expect(isValidNumericDraft('1990', false)).toBe(true);
    expect(isValidNumericDraft('19.5', false)).toBe(false);
    expect(isValidNumericDraft('3.', true)).toBe(true);
    expect(isValidNumericDraft('.5', true)).toBe(true);
    expect(isValidNumericDraft('3.5', true)).toBe(true);
    expect(isValidNumericDraft('3.5.1', true)).toBe(false);
    expect(isValidNumericDraft('abc', true)).toBe(false);
  });

  it('parses complete numeric drafts and ignores incomplete dot', () => {
    expect(parseNumericDraft('.')).toBeNull();
    expect(parseNumericDraft('   ')).toBeNull();
    expect(parseNumericDraft('0')).toBe(0);
    expect(parseNumericDraft('3.')).toBe(3);
    expect(parseNumericDraft('3.5')).toBe(3.5);
    expect(parseNumericDraft('15000')).toBe(15000);
  });

  it('falls back on blur when left empty or incomplete', () => {
    expect(resolveNumericBlur('', 1990)).toBe(1990);
    expect(resolveNumericBlur('.', 0)).toBe(0);
    expect(resolveNumericBlur('1988', 1990)).toBe(1988);
    expect(resolveNumericBlur('0', 1990)).toBe(0);
  });
});
