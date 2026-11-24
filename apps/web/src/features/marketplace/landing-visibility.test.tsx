import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import type { UserRoleType } from '@keepspace/shared';
import { MarketplaceBrowsePage } from './MarketplaceBrowsePage';
import { AnimatedForklift } from '../../components/common/AnimatedForklift';
import { Footer } from '../../components/layout/Footer';

// Mock Supabase
vi.mock('../../lib/supabase', () => {
  return {
    supabase: {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        })),
      })),
      isSupabaseConfigured: false,
    },
    isSupabaseConfigured: false,
  };
});

let mockAuthState: {
  isAuthenticated: boolean;
  isHost: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  user: unknown;
  profile: unknown;
  roles: UserRoleType[];
  error: string | null;
  hasRole: () => boolean;
} = {
  isAuthenticated: false,
  isHost: false,
  isAdmin: false,
  isLoading: false,
  user: null,
  profile: null,
  roles: [],
  error: null,
  hasRole: () => false,
};

vi.mock('../../context/AuthContext', () => {
  return {
    useAuth: () => mockAuthState,
  };
});

describe('Landing Page UI Updates & Authentication Gating', () => {
  describe('AnimatedForklift Component', () => {
    it('renders the decorative forklift illustration and ensures overflow containment', () => {
      const html = renderToString(<AnimatedForklift />);
      
      // Image source uses the uploaded illustration
      expect(html).toContain('src="/images/forklift-operator.png"');
      expect(html).toContain('alt="KeepSpace Logistics Forklift"');
      
      // Forklift animation class for right-to-left and left-to-right patrol
      expect(html).toContain('forklift-animated');
      
      // Overflow protection to prevent horizontal scrollbars on any viewport
      expect(html).toContain('overflow-hidden');
    });
  });

  describe('Footer Component', () => {
    it('renders the branding footer with integrated forklift patrol', () => {
      const html = renderToString(
        <MemoryRouter>
          <Footer />
        </MemoryRouter>
      );

      expect(html).toContain('KeepSpace');
      expect(html).toContain('forklift-animated');
      expect(html).toContain('₹50,000 Booking Protection');
      expect(html).toContain('100% KYC Verified Hosts');
      expect(html).toContain('List Your Storage Space');
    });
  });

  describe('Logged-out Homepage Experience (isAuthenticated: false)', () => {
    it('renders complete branding, value proposition, categories, how it works, trust, become a host, forklift and footer', () => {
      mockAuthState = {
        isAuthenticated: false,
        isHost: false,
        isAdmin: false,
        isLoading: false,
        user: null,
        profile: null,
        roles: [],
        error: null,
        hasRole: () => false,
      };

      const html = renderToString(
        <MemoryRouter initialEntries={['/']}>
          <MarketplaceBrowsePage />
        </MemoryRouter>
      );

      // 1. Hero section
      expect(html).toContain('Find Storage Space');
      expect(html).toContain('Near You');
      expect(html).toContain('Verified Marketplace');

      // 2. Search / CTA area
      expect(html).toContain('Search Spaces');
      expect(html).toContain('All Cities');

      // 3. Brand Introduction
      expect(html).toContain('India&#x27;s Modern Storage Network');
      expect(html).toContain('Physical Storage Made Simple, Affordable &amp; Hyper-Local');
      expect(html).toContain('Hyper-Local Convenience');

      // 4. Storage Category Introduction
      expect(html).toContain('Storage Spaces Tailored for Every Need');
      expect(html).toContain('Warehouse Storage');
      expect(html).toContain('Self Storage Units');
      expect(html).toContain('Garage Storage');
      expect(html).toContain('Private Rooms');

      // 5. How KeepSpace works
      expect(html).toContain('How KeepSpace Works');
      expect(html).toContain('Search &amp; Choose');
      expect(html).toContain('Reserve &amp; Pay in INR');
      expect(html).toContain('Digital QR Handover');

      // 6. Trust / security section
      expect(html).toContain('Your Goods Are Safe &amp; Backed by India&#x27;s Trusted Network');
      expect(html).toContain('100% Identity-Verified Hosts');
      expect(html).toContain('₹50,000 Protection Guarantee');

      // 7. Become a Host section
      expect(html).toContain('Have Extra Space? Earn Up to ₹1,50,000/Month as a Host');
      expect(html).toContain('List Your Space Now');

      // 8. Forklift animation & Footer
      expect(html).toContain('forklift-animated');
      expect(html).toContain('/images/forklift-operator.png');
      expect(html).toContain('KeepSpace Technologies Pvt. Ltd. All rights reserved.');

      // CRITICAL: Logged-out users must NOT see listing results or cards
      expect(html).not.toContain('All Verified Spaces Across India');
      expect(html).not.toContain('Showing');
      expect(html).not.toContain('available storage spaces');
      expect(html).not.toContain('Starting at');
    });
  });

  describe('Logged-in Marketplace Experience (isAuthenticated: true)', () => {
    it('renders the live marketplace listing section for authenticated customers', () => {
      mockAuthState = {
        isAuthenticated: true,
        isHost: false,
        isAdmin: false,
        isLoading: false,
        user: { id: 'usr-123' } as any,
        profile: { id: 'usr-123', full_name: 'Rahul Sharma' } as any,
        roles: ['customer'],
        error: null,
        hasRole: () => true,
      };

      const html = renderToString(
        <MemoryRouter initialEntries={['/']}>
          <MarketplaceBrowsePage />
        </MemoryRouter>
      );

      // Authenticated users see the marketplace section header
      expect(html).toContain('All Verified Spaces Across India');
      expect(html).toContain('available storage spaces');
      expect(html).toContain('Showing');

      // Footer and animated forklift are also present
      expect(html).toContain('forklift-animated');
      expect(html).toContain('/images/forklift-operator.png');
      expect(html).toContain('KeepSpace Technologies Pvt. Ltd. All rights reserved.');
    });
  });
});
