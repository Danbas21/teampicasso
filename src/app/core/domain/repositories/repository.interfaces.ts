/**
 * Repository Interfaces (Ports)
 * 
 * Define contracts for data access operations.
 * Use Cases depend on these abstractions, not concrete implementations.
 * This follows Dependency Inversion Principle (SOLID).
 */

import { Observable } from 'rxjs';

/**
 * Boxer entity interface
 */
export interface Boxer {
  id: string;
  fullName: string;
  ringName: string;
  record: {
    wins: number;
    losses: number;
    draws: number;
    knockouts: number;
  };
  rankings: {
    world: number;
    mexico: number;
  };
  titles: Title[];
  socialMedia: {
    instagram: string;
    tiktok: string;
    facebook: string;
  };
  profileImage: string;
  heroImage: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Title entity
 */
export interface Title {
  name: string;
  organization: string;
  weight: string;
  yearWon: number;
}

/**
 * Fight entity interface
 */
export interface Fight {
  id: string;
  opponent: string;
  date: Date;
  venue: string;
  city: string;
  country: string;
  status: 'upcoming' | 'completed';
  result?: 'win' | 'loss' | 'draw';
  method?: string;
  round?: number;
  featured: boolean;
  posterImage?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Comment entity interface
 */
export interface Comment {
  id: string;
  name: string;
  message: string;
  isApproved: boolean;
  ipHash?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Comment submission data
 */
export interface CommentSubmission {
  name: string;
  message: string;
  ipHash?: string;
}

/**
 * Sponsor entity interface
 */
export interface Sponsor {
  id: string;
  name: string;
  logoUrl: string;
  websiteUrl?: string;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Repository interface for Boxer data
 */
export interface IBoxerRepository {
  /**
   * Get boxer information
   * Should implement caching to reduce Firestore reads
   */
  getBoxer(): Observable<Boxer>;

  /**
   * Get boxer with cache control
   * @param forceRefresh If true, bypass cache
   */
  getBoxerWithCache(forceRefresh?: boolean): Observable<Boxer>;
}

/**
 * Repository interface for Fight data
 */
export interface IFightRepository {
  /**
   * Get all fights
   */
  getAllFights(): Observable<Fight[]>;

  /**
   * Get upcoming fights only
   */
  getUpcomingFights(): Observable<Fight[]>;

  /**
   * Get featured fight (for banner)
   */
  getFeaturedFight(): Observable<Fight | null>;

  /**
   * Get fight by ID
   */
  getFightById(id: string): Observable<Fight>;

  /**
   * Get past fights (completed)
   */
  getPastFights(): Observable<Fight[]>;
}

/**
 * Repository interface for Comment data
 */
export interface ICommentRepository {
  /**
   * Get all approved comments
   */
  getApprovedComments(): Observable<Comment[]>;

  /**
   * Get approved comments with pagination
   */
  getApprovedCommentsPaginated(limit: string, lastId?: string): Observable<Comment[]>;

  /**
   * Submit a new comment
   * Comment will be unapproved by default (requires moderation)
   */
  submitComment(comment: CommentSubmission): Observable<string>;

  /**
   * Check if IP has recently submitted a comment (rate limiting)
   */
  canSubmitComment(ipHash: string): Observable<boolean>;

  /**
   * Get comment count (approved only)
   */
  getCommentCount(): Observable<number>;
}

/**
 * Repository interface for Sponsor data
 */
export interface ISponsorRepository {
  /**
   * Get all active sponsors
   */
  getActiveSponsors(): Observable<Sponsor[]>;

  /**
   * Get active sponsors ordered by order field
   */
  getActiveSponsorsSorted(): Observable<Sponsor[]>;

  /**
   * Get sponsor by ID
   */
  getSponsorById(id: string): Observable<Sponsor>;
}