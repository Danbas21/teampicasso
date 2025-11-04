/**
 * Get Active Sponsors Use Case
 * 
 * Retrieves active sponsors for display in the sponsors grid.
 * Sponsors are sorted by order field for consistent display.
 * 
 * Business Rules:
 * - Only active sponsors (isActive: true) are displayed
 * - Sponsors are sorted by order field (ascending)
 * - Supports minimum 21 sponsors for grid layout
 * - Logo URLs must be valid and accessible
 * - Sponsor data is cached for performance
 */

import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, tap, map } from 'rxjs/operators';

import { SponsorRepository } from '../../domain/ports/index';
import { ErrorHandlerService } from '../../infrastructure/services/error-handler.service';
import { LoadingService } from '../../infrastructure/services/loading.service';
import { NetworkError } from '../../domain/errors/app-errors';

import {Sponsor } from '../../domain/models/index';
/**
 * Sponsor with display properties
 */
export interface DisplaySponsor extends Sponsor {
  gridPosition: number;
}

/**
 * Sponsors grid configuration
 */
export interface SponsorsGridConfig {
  columns: number;
  rows: number;
  totalSlots: number;
}

/**
 * Use Case configuration
 */
export interface GetActiveSponsorsConfig {
  showLoading?: boolean;
  loadingMessage?: string;
  minCount?: number; // Minimum expected sponsors
}

@Injectable({
  providedIn: 'root'
})
export class GetActiveSponsorsUseCase {
  private readonly sponsorRepository = inject(SponsorRepository);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly loadingService = inject(LoadingService);

  // Grid configuration for 21+ sponsors
  private readonly DEFAULT_GRID: SponsorsGridConfig = {
    columns: 7,
    rows: 3,
    totalSlots: 21
  };

  /**
   * Execute use case: Get active sponsors sorted by order
   * 
   * @param config Optional configuration
   * @returns Observable of Sponsor array
   * 
   * @example
   * this.getActiveSponsorsUseCase.execute().subscribe({
   *   next: (sponsors) => console.log(sponsors),
   *   error: (error) => console.error(error)
   * });
   */
  execute(config?: GetActiveSponsorsConfig): Observable<Sponsor[]> {
    const loadingId = config?.showLoading !== false
      ? this.loadingService.start({
          message: config?.loadingMessage || 'Cargando patrocinadores...'
        })
      : null;

    return this.sponsorRepository.getActiveSponsorsSorted().pipe(
      // Validate minimum count if specified
      tap(sponsors => {
        if (config?.minCount && sponsors.length < config.minCount) {
          console.warn(
            `Expected at least ${config.minCount} sponsors, got ${sponsors.length}`
          );
        }
      }),

      // Success: stop loading
      tap(() => {
        if (loadingId) {
          this.loadingService.stop(loadingId);
        }
      }),

      // Error handling
      catchError(error => {
        if (loadingId) {
          this.loadingService.stop(loadingId);
        }

        const transformedError = this.transformError(error);
        this.errorHandler.handleError(transformedError, 'GetActiveSponsorsUseCase');
        return throwError(() => transformedError);
      })
    );
  }

  /**
   * Get sponsors with grid position data
   * Useful for rendering in specific grid layout
   */
  executeWithGridData(config?: GetActiveSponsorsConfig): Observable<DisplaySponsor[]> {
    return this.execute(config).pipe(
      map(sponsors => sponsors.map((sponsor, index) => ({
        ...sponsor,
        gridPosition: index + 1
      })))
    );
  }

  /**
   * Get sponsors grouped by rows
   * Useful for responsive grid layouts
   */
  getGroupedByRows(
    rowSize: number = this.DEFAULT_GRID.columns,
    config?: GetActiveSponsorsConfig
  ): Observable<Sponsor[][]> {
    return this.execute(config).pipe(
      map(sponsors => {
        const rows: Sponsor[][] = [];
        for (let i = 0; i < sponsors.length; i += rowSize) {
          rows.push(sponsors.slice(i, i + rowSize));
        }
        return rows;
      })
    );
  }

  /**
   * Get sponsor count
   */
  getCount(): Observable<number> {
    return this.execute({ showLoading: false }).pipe(
      map(sponsors => sponsors.length)
    );
  }

  /**
   * Get sponsors for specific grid size
   * Fills empty slots if needed
   */
  getForGrid(
    gridConfig: SponsorsGridConfig = this.DEFAULT_GRID,
    config?: GetActiveSponsorsConfig
  ): Observable<(Sponsor | null)[]> {
    return this.execute(config).pipe(
      map(sponsors => {
        const result: (Sponsor | null)[] = [...sponsors];
        
        // Fill remaining slots with null for empty spaces
        while (result.length < gridConfig.totalSlots) {
          result.push(null);
        }

        return result.slice(0, gridConfig.totalSlots);
      })
    );
  }

  /**
   * Get sponsors with validated logo URLs
   * Filters out sponsors with invalid/broken logos
   */
  getWithValidLogos(config?: GetActiveSponsorsConfig): Observable<Sponsor[]> {
    return this.execute(config).pipe(
      map(sponsors => sponsors.filter(sponsor => 
        sponsor.logoUrl && 
        sponsor.logoUrl.trim().length > 0 &&
        this.isValidUrl(sponsor.logoUrl)
      ))
    );
  }

  /**
   * Get featured sponsors (first N sponsors)
   * Useful for highlighting main sponsors
   */
  getFeatured(count: number = 6, config?: GetActiveSponsorsConfig): Observable<Sponsor[]> {
    return this.execute(config).pipe(
      map(sponsors => sponsors.slice(0, count))
    );
  }

  /**
   * Get sponsors by category (if categorization is needed in future)
   */
  getByOrder(minOrder: number, maxOrder: number): Observable<Sponsor[]> {
    return this.execute({ showLoading: false }).pipe(
      map(sponsors => sponsors.filter(sponsor => 
        sponsor.order >= minOrder && sponsor.order <= maxOrder
      ))
    );
  }

  /**
   * Check if sponsors grid is complete
   * Returns true if we have at least minCount sponsors
   */
  isGridComplete(minCount: number = this.DEFAULT_GRID.totalSlots): Observable<boolean> {
    return this.getCount().pipe(
      map(count => count >= minCount)
    );
  }

  /**
   * Get grid statistics
   */
  getGridStats(): Observable<{
    totalSponsors: number;
    expectedSlots: number;
    fillPercentage: number;
    emptySlots: number;
  }> {
    return this.execute({ showLoading: false }).pipe(
      map(sponsors => {
        const totalSponsors = sponsors.length;
        const expectedSlots = this.DEFAULT_GRID.totalSlots;
        const fillPercentage = (totalSponsors / expectedSlots) * 100;
        const emptySlots = Math.max(0, expectedSlots - totalSponsors);

        return {
          totalSponsors,
          expectedSlots,
          fillPercentage,
          emptySlots
        };
      })
    );
  }

  /**
   * Validate URL format
   */
  private isValidUrl(url: string): boolean {
    try {
      // Check if URL is from Firebase Storage or other valid sources
      if (url.startsWith('gs://') || url.startsWith('http://') || url.startsWith('https://')) {
        return true;
      }
      
      // Try parsing as URL
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Transform repository errors to domain errors
   */
  private transformError(error: any): Error {
    // Network errors
    if (error?.code === 'unavailable' || error?.message?.includes('network')) {
      return new NetworkError('No se pudieron cargar los patrocinadores.');
    }

    // Permission errors
    if (error?.code === 'permission-denied') {
      return this.errorHandler.transformFirebaseError(error, 'obtener patrocinadores');
    }

    // Default
    return this.errorHandler.transformFirebaseError(error, 'obtener patrocinadores');
  }
}