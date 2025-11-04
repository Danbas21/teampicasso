
import { Observable } from 'rxjs';


import { Sponsor } from '../../domain/models/sponsor.model';


export interface SponsorRepositoryI {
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


export abstract class SponsorRepository implements SponsorRepositoryI {
    abstract getActiveSponsors(): Observable<Sponsor[]>;
    abstract getActiveSponsorsSorted(): Observable<Sponsor[]>;
    abstract getSponsorById(id: string): Observable<Sponsor>;
}