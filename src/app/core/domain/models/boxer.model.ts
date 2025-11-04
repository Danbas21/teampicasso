// ========================================
// DOMAIN MODEL: BOXER
// ========================================

export interface Boxer {
  id: string;
  firstName: string;
  lastName: string;
  nickname: string;
  fullName: string;
  bio: string;
  birthDate: Date;
  nationality: string;
  residence: string;
  division: string;
  stance: string;
  height: string;
  reach: string;
  record: BoxingRecord;
  titles: Title[];
  socialMedia: SocialMedia;
  profileImage: string;
  coverImage?: string;
  upcomingFights: Fight[];
  achievements: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface BoxingRecord {
  wins: number;
  losses: number;
  draws: number;
  knockouts: number;
  totalFights: number;
  koPercentage: number;
  worldRanking?: number;
  nationalRanking?: number;
}

export interface Title {
  id: string;
  name: string;
  organization: string; // WBC, WBO, IBF, WBA, etc.
  category: 'World' | 'Continental' | 'Regional' | 'National';
  dateWon: Date;
  imageUrl?: string;
  isActive: boolean;
}

export interface SocialMedia {
  instagram?: string;
  tiktok?: string;
  facebook?: string;
  twitter?: string;
  youtube?: string;
  followers?: {
    instagram: number;
    tiktok: number;
    facebook: number;
    total: number;
  };
}

export interface Fight {
  id: string;
  opponent: string;
  date: Date;
  venue: string;
  city: string;
  country: string;
  type: 'upcoming' | 'past';
  result?: 'win' | 'loss' | 'draw' | 'no-contest';
  method?: string; // KO, TKO, UD, SD, MD, Draw
  round?: number;
  totalRounds?: number;
  titleFight?: boolean;
  posterUrl?: string;


}

// ========================================
// FACTORY FUNCTION
// ========================================

export function createBoxer(data: Partial<Boxer>): Boxer {
  return {
    id: data.id || '',
    firstName: data.firstName || '',
    lastName: data.lastName || '',
    nickname: data.nickname || '',
    fullName: data.fullName || `${data.firstName} ${data.lastName}`,
    bio: data.bio || '',
    birthDate: data.birthDate || new Date(),
    nationality: data.nationality || '',
    residence: data.residence || '',
    division: data.division || '',
    stance: data.stance || '',
    height: data.height || '',
    reach: data.reach || '',
    record: data.record || {
      wins: 0,
      losses: 0,
      draws: 0,
      knockouts: 0,
      totalFights: 0,
      koPercentage: 0
    },
    titles: data.titles || [],
    socialMedia: data.socialMedia || {},
    profileImage: data.profileImage || '',
    coverImage: data.coverImage,
    upcomingFights: data.upcomingFights || [],
    achievements: data.achievements || [],
    isActive: data.isActive ?? true,
    createdAt: data.createdAt || new Date(),
    updatedAt: data.updatedAt || new Date()
  };
}

// ========================================
// TYPE GUARDS
// ========================================

export function isBoxer(obj: any): obj is Boxer {
  return obj && typeof obj.id === 'string' && typeof obj.firstName === 'string';
}
