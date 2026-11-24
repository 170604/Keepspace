import { describe, it, expect } from 'vitest';
import { formatINR, isValidEmail } from './index';
import { APP_NAME, APP_TAGLINE } from '../constants';

describe('Shared Constants', () => {
  it('should have KeepSpace branding defined', () => {
    expect(APP_NAME).toBe('KeepSpace');
    expect(APP_TAGLINE).toBe('Storage made simple.');
  });
});

describe('formatINR utility', () => {
  it('should format paise into Indian Rupees correctly', () => {
    // 100 paise = 1 INR
    const formatted = formatINR(149950);
    // Should format as ₹1,499.50 (accounting for non-breaking space if any)
    expect(formatted.replace(/\u00a0/g, ' ')).toMatch(/₹\s?1,499\.50/);
  });

  it('should handle zero paise correctly', () => {
    const formatted = formatINR(0);
    expect(formatted.replace(/\u00a0/g, ' ')).toMatch(/₹\s?0(\.00)?/);
  });
});

describe('isValidEmail utility', () => {
  it('should validate valid emails', () => {
    expect(isValidEmail('user@keepspace.in')).toBe(true);
    expect(isValidEmail('host.storage@company.co.in')).toBe(true);
  });

  it('should reject invalid emails', () => {
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidEmail('@domain.com')).toBe(false);
    expect(isValidEmail('user@')).toBe(false);
  });
});
