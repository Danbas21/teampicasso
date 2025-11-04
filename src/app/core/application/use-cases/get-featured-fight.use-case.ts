/**
 * Get Featured Fight Use Case
 * 
 * Retrieves the featured fight for display in the spectacular banner.
 * Only one fight should be featured at a time (business rule).
 * 
 * Business Rules:
 * - Only upcoming fights can be featured
 * - Maximum one featured fight at a time
 * - Returns null if no featured fight exists
 * - Featured fights should be prominently displayed
 */

import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, tap, map } from 'rxjs/operators';

import {FightRepositoryI  } from '../../domain/ports/index';
import { Fight } from '../../domain/models/fight.model';
import { ErrorHandlerService } from '../../infrastructure/services/error-handler.service';
import { LoadingService } from '../../infrastructure/services/loading.service';
import { NetworkError } from '../../domain/errors/app-errors';

/**
 * Featured fight with additional computed properties
 */
export interface FeaturedFightData {
  fight: Fight;
  daysUntilFight: number;
  isPastDue: boolean;
  formattedDate: string;
  timeUntilFight: string;
}

/**
 * Use Case configuration
 */
export interface GetFeaturedFightConfig {
  showLoading?: boolean;
  loadingMessage?: string;
}

@Injectable({
  providedIn: 'root'
})
export class GetFeaturedFightUseCase {
  private readonly fightRepository = inject(FightRepositoryI);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly loadingService = inject(LoadingService);

  /**
   * Execute use case: Get featured fight
   * 
   * @param config Optional configuration
   * @returns Observable of Fight or null if no featured fight
   * 
   * @example
   * this.getFeaturedFightUseCase.execute().subscribe({
   *   next: (fight) => {
   *     if (fight) {
   *       console.log('Featured fight:', fight);
   *     } else {
   *       console.log('No featured fight');
   *     }
   *   }
   * });
   */
  execute(config?: GetFeaturedFightConfig): Observable<Fight | null> {
    const loadingId = config?.showLoading !== false
      ? this.loadingService.start({
          message: config?.loadingMessage || 'Cargando próxima pelea...'
        })
      : null;

    return this.fightRepository.getFeaturedFight().pipe(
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
        this.errorHandler.handleError(transformedError, 'GetFeaturedFightUseCase');
        return throwError(() => transformedError);
      })
    );
  }

  /**
   * Get featured fight with enriched data
   * Includes computed properties like days until fight, formatted date, etc.
   */
  executeEnriched(config?: GetFeaturedFightConfig): Observable<FeaturedFightData | null> {
    return this.execute(config).pipe(
      map(fight => fight ? this.enrichFightData(fight) : null)
    );
  }

  /**
   * Check if featured fight exists
   * Returns boolean without loading the full fight data
   */
  hasFeaturedFight(): Observable<boolean> {
    return this.execute({ showLoading: false }).pipe(
      map(fight => fight !== null)
    );
  }

  /**
   * Get days until featured fight
   * Returns null if no featured fight
   */
  getDaysUntilFight(): Observable<number | null> {
    return this.execute({ showLoading: false }).pipe(
      map(fight => {
        if (!fight) return null;
        return this.calculateDaysUntil(fight.date);
      })
    );
  }

  /**
   * Get upcoming fights (not just featured)
   * Useful for showing multiple upcoming fights
   */
  getUpcomingFights(): Observable<Fight[]> {
    const loadingId = this.loadingService.start({
      message: 'Cargando peleas próximas...'
    });

    return this.fightRepository.getUpcomingFights().pipe(
      tap(() => this.loadingService.stop(loadingId)),
      catchError(error => {
        this.loadingService.stop(loadingId);
        const transformedError = this.transformError(error);
        this.errorHandler.handleError(transformedError, 'GetUpcomingFights');
        return throwError(() => transformedError);
      })
    );
  }

  /**
   * Get fight opponent name (for quick display)
   */
  getOpponentName(): Observable<string | null> {
    return this.execute({ showLoading: false }).pipe(
      map(fight => fight?.opponent || null)
    );
  }

  /**
   * Get fight venue (for quick display)
   */
  getVenue(): Observable<string | null> {
    return this.execute({ showLoading: false }).pipe(
      map(fight => fight ? `${fight.venue}, ${fight.city}` : null)
    );
  }

  /**
   * Enrich fight data with computed properties
   */
  private enrichFightData(fight: Fight): FeaturedFightData {
    const now = new Date();
    const fightDate = new Date(fight.date);
    const daysUntilFight = this.calculateDaysUntil(fightDate);
    const isPastDue = daysUntilFight < 0;

    return {
      fight,
      daysUntilFight: Math.abs(daysUntilFight),
      isPastDue,
      formattedDate: this.formatDate(fightDate),
      timeUntilFight: this.formatTimeUntil(daysUntilFight)
    };
  }

  /**
   * Calculate days until date
   */
  private calculateDaysUntil(date: Date): number {
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  /**
   * Format date in Spanish locale
   */
  private formatDate(date: Date): string {
    return new Intl.DateTimeFormat('es-MX', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(date);
  }

  /**
   * Format time until fight in human-readable format
   */
  private formatTimeUntil(days: number): string {
    const absDays = Math.abs(days);

    if (absDays === 0) {
      return '¡Hoy!';
    } else if (absDays === 1) {
      return days > 0 ? 'Mañana' : 'Ayer';
    } else if (absDays < 7) {
      return days > 0 
        ? `En ${absDays} días`
        : `Hace ${absDays} días`;
    } else if (absDays < 30) {
      const weeks = Math.floor(absDays / 7);
      return days > 0
        ? `En ${weeks} ${weeks === 1 ? 'semana' : 'semanas'}`
        : `Hace ${weeks} ${weeks === 1 ? 'semana' : 'semanas'}`;
    } else {
      const months = Math.floor(absDays / 30);
      return days > 0
        ? `En ${months} ${months === 1 ? 'mes' : 'meses'}`
        : `Hace ${months} ${months === 1 ? 'mes' : 'meses'}`;
    }
  }

  /**
   * Transform repository errors to domain errors
   */
  private transformError(error: any): Error {
    // Network errors
    if (error?.code === 'unavailable' || error?.message?.includes('network')) {
      return new NetworkError('No se pudo cargar la información de peleas.');
    }

    // Permission errors
    if (error?.code === 'permission-denied') {
      return this.errorHandler.transformFirebaseError(error, 'obtener pelea destacada');
    }

    // Default
    return this.errorHandler.transformFirebaseError(error, 'obtener pelea destacada');
  }
}