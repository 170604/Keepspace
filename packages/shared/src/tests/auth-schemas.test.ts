import { describe, it, expect } from 'vitest';
import {
  loginWithPasswordSchema,
  verifyOtpSchema,
  resendOtpSchema,
  registerSchema,
  updateProfileSchema,
} from '../schemas/auth';
import type { UserRoleType } from '../types/database';

describe('Auth Validation Schemas', () => {
  describe('loginWithPasswordSchema', () => {
    it('should validate correct email and password', () => {
      const valid = loginWithPasswordSchema.safeParse({
        email: 'user@keepspace.in',
        password: 'Password123!',
      });
      expect(valid.success).toBe(true);
    });

    it('should reject invalid email format', () => {
      const invalid = loginWithPasswordSchema.safeParse({
        email: 'invalid-email',
        password: 'Password123!',
      });
      expect(invalid.success).toBe(false);
    });

    it('should reject passwords shorter than 8 characters', () => {
      const invalid = loginWithPasswordSchema.safeParse({
        email: 'user@keepspace.in',
        password: 'short',
      });
      expect(invalid.success).toBe(false);
    });
  });

  describe('verifyOtpSchema', () => {
    it('should accept 6-digit numeric OTP', () => {
      const valid = verifyOtpSchema.safeParse({
        email: 'user@keepspace.in',
        token: '123456',
      });
      expect(valid.success).toBe(true);
    });

    it('should reject non-numeric OTP', () => {
      const invalid = verifyOtpSchema.safeParse({
        email: 'user@keepspace.in',
        token: '12A456',
      });
      expect(invalid.success).toBe(false);
    });

    it('should reject OTP of incorrect length', () => {
      const invalid = verifyOtpSchema.safeParse({
        email: 'user@keepspace.in',
        token: '12345',
      });
      expect(invalid.success).toBe(false);
    });
  });

  describe('resendOtpSchema', () => {
    it('should validate valid email address for resend', () => {
      const valid = resendOtpSchema.safeParse({
        email: 'user@keepspace.in',
      });
      expect(valid.success).toBe(true);
    });

    it('should reject invalid email for resend', () => {
      const invalid = resendOtpSchema.safeParse({
        email: 'not-an-email',
      });
      expect(invalid.success).toBe(false);
    });
  });

  describe('registerSchema', () => {
    it('should validate valid customer registration data', () => {
      const valid = registerSchema.safeParse({
        fullName: 'Aarav Patel',
        email: 'aarav@example.in',
        phoneNumber: '9876543210',
        password: 'SecurePassword123',
        confirmPassword: 'SecurePassword123',
        roleIntent: 'customer',
      });
      expect(valid.success).toBe(true);
    });

    it('should validate valid host registration data', () => {
      const valid = registerSchema.safeParse({
        fullName: 'Priya Sharma',
        email: 'priya@warehouse.in',
        phoneNumber: '+91 9876543210',
        password: 'HostPassword123',
        confirmPassword: 'HostPassword123',
        roleIntent: 'host_individual',
      });
      expect(valid.success).toBe(true);
    });

    it('should reject mismatched passwords', () => {
      const invalid = registerSchema.safeParse({
        fullName: 'Aarav Patel',
        email: 'aarav@example.in',
        password: 'SecurePassword123',
        confirmPassword: 'DifferentPassword123',
        roleIntent: 'customer',
      });
      expect(invalid.success).toBe(false);
    });

    it('should reject passwords lacking uppercase or number', () => {
      const invalid = registerSchema.safeParse({
        fullName: 'Aarav Patel',
        email: 'aarav@example.in',
        password: 'alllowercasepassword',
        confirmPassword: 'alllowercasepassword',
        roleIntent: 'customer',
      });
      expect(invalid.success).toBe(false);
    });

    it('should reject invalid Indian mobile numbers', () => {
      const invalid = registerSchema.safeParse({
        fullName: 'Aarav Patel',
        email: 'aarav@example.in',
        phoneNumber: '12345',
        password: 'SecurePassword123',
        confirmPassword: 'SecurePassword123',
        roleIntent: 'customer',
      });
      expect(invalid.success).toBe(false);
    });
  });

  describe('updateProfileSchema', () => {
    it('should accept valid profile updates', () => {
      const valid = updateProfileSchema.safeParse({
        fullName: 'Rajesh Kumar',
        phoneNumber: '9876543210',
        bio: 'Residential host in Indiranagar, Bengaluru offering clean dry room storage.',
        avatarUrl: 'https://images.keepspace.in/avatars/user-123.jpg',
      });
      expect(valid.success).toBe(true);
    });

    it('should reject bio exceeding 500 characters', () => {
      const invalid = updateProfileSchema.safeParse({
        fullName: 'Rajesh Kumar',
        bio: 'x'.repeat(501),
      });
      expect(invalid.success).toBe(false);
    });
  });
});

describe('Role Authorization Matrix & Guard Logic', () => {
  // Pure role evaluation helper matching AuthContext hasRole implementation
  function checkHasRole(userRoles: UserRoleType[], required: UserRoleType | UserRoleType[]): boolean {
    if (Array.isArray(required)) {
      return required.some((r) => userRoles.includes(r));
    }
    return userRoles.includes(required);
  }

  it('should authorize Customer with customer role', () => {
    const customerRoles: UserRoleType[] = ['customer'];
    expect(checkHasRole(customerRoles, 'customer')).toBe(true);
    expect(checkHasRole(customerRoles, 'admin')).toBe(false);
    expect(checkHasRole(customerRoles, ['host_individual', 'host_business'])).toBe(false);
  });

  it('should authorize Host with host_individual or host_business role', () => {
    const individualHostRoles: UserRoleType[] = ['customer', 'host_individual'];
    const commercialHostRoles: UserRoleType[] = ['customer', 'host_business'];

    expect(checkHasRole(individualHostRoles, ['host_individual', 'host_business'])).toBe(true);
    expect(checkHasRole(commercialHostRoles, ['host_individual', 'host_business'])).toBe(true);
    expect(checkHasRole(individualHostRoles, 'admin')).toBe(false);
  });

  it('should authorize Admin exclusively with admin role', () => {
    const adminRoles: UserRoleType[] = ['customer', 'admin'];
    expect(checkHasRole(adminRoles, 'admin')).toBe(true);

    const nonAdminRoles: UserRoleType[] = ['customer', 'host_business'];
    expect(checkHasRole(nonAdminRoles, 'admin')).toBe(false);
  });

  it('should reject empty roles', () => {
    const emptyRoles: UserRoleType[] = [];
    expect(checkHasRole(emptyRoles, 'customer')).toBe(false);
    expect(checkHasRole(emptyRoles, 'admin')).toBe(false);
  });
});
