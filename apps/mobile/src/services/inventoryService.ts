export interface MobileInventoryItem {
  id: string;
  bookingId: string;
  name: string;
  declaredQuantity: number;
  declaredCondition: 'brand_new' | 'excellent' | 'good' | 'fair' | 'fragile';
  category: string;
  notes?: string;
  inspectedQuantity?: number;
  inspectedCondition?: string;
}

export interface MobileManifest {
  bookingId: string;
  status: 'draft' | 'submitted' | 'under_inspection' | 'inspection_completed' | 'accepted_for_storage' | 'disputed';
  items: MobileInventoryItem[];
  customerNotes?: string;
  hostNotes?: string;
  storageLocationRef?: string;
  checkInDate?: string;
  checkOutDate?: string;
  isCustomerAcknowledged?: boolean;
}

const mockManifests: Record<string, MobileManifest> = {
  'demo-booking-1': {
    bookingId: 'demo-booking-1',
    status: 'inspection_completed',
    storageLocationRef: 'Bay A, Shelf 3',
    items: [
      {
        id: 'inv-1',
        bookingId: 'demo-booking-1',
        name: 'Books and Documents Box (Heavy)',
        declaredQuantity: 5,
        declaredCondition: 'excellent',
        category: 'Documents',
        inspectedQuantity: 5,
        inspectedCondition: 'excellent',
      },
      {
        id: 'inv-2',
        bookingId: 'demo-booking-1',
        name: 'Ergonomic Desk Chair',
        declaredQuantity: 1,
        declaredCondition: 'good',
        category: 'Furniture',
        inspectedQuantity: 1,
        inspectedCondition: 'good',
      },
    ],
  },
  'demo-booking-2': {
    bookingId: 'demo-booking-2',
    status: 'accepted_for_storage',
    storageLocationRef: 'Lockup Unit 12B',
    checkInDate: '2026-11-19T15:00:00Z',
    items: [
      {
        id: 'inv-3',
        bookingId: 'demo-booking-2',
        name: 'Household Electronics Box (Fragile)',
        declaredQuantity: 2,
        declaredCondition: 'fragile',
        category: 'Electronics',
        inspectedQuantity: 2,
        inspectedCondition: 'fragile',
      },
    ],
  },
};

export const inventoryService = {
  getMockManifest(bookingId: string = 'demo-booking-1'): MobileManifest {
    return mockManifests[bookingId] || mockManifests['demo-booking-1'];
  },

  async getManifest(bookingId: string): Promise<MobileManifest> {
    if (!mockManifests[bookingId]) {
      mockManifests[bookingId] = {
        bookingId,
        status: 'draft',
        items: [],
      };
    }
    return mockManifests[bookingId];
  },

  async addItem(
    bookingId: string,
    item: Omit<MobileInventoryItem, 'id' | 'bookingId'>
  ): Promise<MobileInventoryItem> {
    const manifest = await this.getManifest(bookingId);
    const newItem: MobileInventoryItem = {
      ...item,
      id: `item-${Date.now()}`,
      bookingId,
    };
    manifest.items.push(newItem);
    return newItem;
  },

  async submitManifest(bookingId: string, customerNotes?: string): Promise<MobileManifest> {
    const manifest = await this.getManifest(bookingId);
    manifest.status = 'submitted';
    manifest.customerNotes = customerNotes;
    return manifest;
  },

  async performCheckIn(bookingId: string, locationRef: string): Promise<MobileManifest> {
    const manifest = await this.getManifest(bookingId);
    manifest.status = 'accepted_for_storage';
    manifest.storageLocationRef = locationRef;
    manifest.checkInDate = new Date().toISOString();
    return manifest;
  },

  async acknowledgeReturn(bookingId: string): Promise<MobileManifest> {
    const manifest = await this.getManifest(bookingId);
    manifest.checkOutDate = new Date().toISOString();
    manifest.isCustomerAcknowledged = true;
    return manifest;
  },
};
