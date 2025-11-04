// ========================================
// DOMAIN MODEL: SPONSOR
// ========================================

export interface Sponsor {
  id: string;
  name: string;
  logoUrl: string;
  website?: string;
  description?: string;
  category: SponsorCategory;
  displayOrder: number;
  isActive: boolean;
  partnershipStartDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type SponsorCategory = 
  | 'sports-brand'      // Adidas, Cleto Reyes
  | 'beverage'          // Michelob Ultra
  | 'construction'      // Cemix
  | 'telecommunications'// Telmex
  | 'sports-organization' // Pumas, WBC
  | 'retail'            // ESTO
  | 'technology'
  | 'financial'
  | 'other';

// ========================================
// FACTORY FUNCTION
// ========================================

export function createSponsor(data: Partial<Sponsor>): Sponsor {
  return {
    id: data.id || '',
    name: data.name || '',
    logoUrl: data.logoUrl || '',
    website: data.website,
    description: data.description,
    category: data.category || 'other',
    displayOrder: data.displayOrder ?? 999,
    isActive: data.isActive ?? true,
    partnershipStartDate: data.partnershipStartDate,
    createdAt: data.createdAt || new Date(),
    updatedAt: data.updatedAt || new Date()
  };
}

// ========================================
// PREDEFINED SPONSORS (desde el Media Kit)
// ========================================

export const INITIAL_SPONSORS: Partial<Sponsor>[] = [
  { name: 'Michelob Ultra', category: 'beverage', displayOrder: 1 },
  { name: 'Adidas', category: 'sports-brand', displayOrder: 2 },
  { name: 'Cemix', category: 'construction', displayOrder: 3 },
  { name: 'Pumas UNAM', category: 'sports-organization', displayOrder: 4 },
  { name: 'Caliente', category: 'other', displayOrder: 5 },
  { name: 'Ring Telmex', category: 'telecommunications', displayOrder: 6 },
  { name: 'YAOCA', category: 'sports-brand', displayOrder: 7 },
  { name: 'DUBO', category: 'other', displayOrder: 8 },
  { name: 'Cleto Reyes', category: 'sports-brand', displayOrder: 9 },
  { name: 'ESTO', category: 'retail', displayOrder: 10 },
  { name: 'WBC', category: 'sports-organization', displayOrder: 11 },
  { name: 'VMC Tequila Cocktails', category: 'beverage', displayOrder: 12 },
  { name: 'The IAB', category: 'other', displayOrder: 13 },
  { name: 'Banco Mifel', category: 'financial', displayOrder: 14 },
  { name: 'Paquetexpress', category: 'other', displayOrder: 15 },
  { name: 'NABOHI', category: 'other', displayOrder: 16 },
  { name: 'Hacienda Nueva Vida', category: 'other', displayOrder: 17 },
  { name: 'Tijuana 664', category: 'other', displayOrder: 18 },
  { name: 'Norm Cota Autographs', category: 'retail', displayOrder: 19 },
  { name: 'Smart Fit', category: 'sports-brand', displayOrder: 20 },
  { name: 'IBH International Business Hub', category: 'other', displayOrder: 21 }
];
