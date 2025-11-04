/**
 * Get Boxer Info Use Case
 * 
 * Retrieves boxer information with intelligent caching strategy.
 * Reduces Firestore reads by caching data for 5 minutes.
 * 
 * Business Rules:
 * - Cache boxer data for 5 minutes to reduce costs
 * - Always return latest data on explicit refresh
 * - Handle network errors gracefully
 */

import { Injectable, inject } from '@angular/core';
import { Observable, throwError, of } from 'rxjs';
import { catchError, tap, map } from 'rxjs/operators';
import {BoxerRepository,  } from '../../domain/ports/index';
import {Boxer  } from '../../domain/models/index';

import { ErrorHandlerService } from '../../infrastructure/services/error-handler.service';
import { LoadingService } from '../../infrastructure/services/loading.service';
import { NotFoundError, NetworkError } from '../../domain/errors/app-errors';

/**
 * Use Case configuration
 */
export interface GetBoxerInfoConfig {
  forceRefresh?: boolean;
  showLoading?: boolean;
  loadingMessage?: string;
}

@Injectable({
  providedIn: 'root'
})
export class GetBoxerInfoUseCase {
  // Dependencies injected via new Angular DI pattern
  private readonly boxerRepository = inject(BoxerRepository);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly loadingService = inject(LoadingService);

  /**
   * Execute use case: Get boxer information
   * 
   * @param config Optional configuration
   * @returns Observable of Boxer data
   * 
   * @example
   * this.getBoxerInfoUseCase.execute().subscribe({
   *   next: (boxer) => console.log(boxer),
   *   error: (error) => console.error(error)
   * });
   */
  execute(config?: GetBoxerInfoConfig): Observable<Boxer> {
    const loadingId = config?.showLoading !== false 
      ? this.loadingService.start({ 
          message: config?.loadingMessage || 'Cargando información del boxeador...' 
        })
      : null;

    return this.boxerRepository.getBoxerWithCache(config?.forceRefresh).pipe(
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
        this.errorHandler.handleError(transformedError, 'GetBoxerInfoUseCase');
        return throwError(() => transformedError);
      })
    );
  }

  /**
   * Get boxer info synchronously if cached
   * Returns null if not in cache
   */
  getCached(): Boxer | null {
    // This would need to be implemented in the repository
    // For now, return null to indicate no sync access
    return null;
  }

  /**
   * Check if boxer data is available in cache
   */
  isCached(): boolean {
    // This would check the repository cache
    return false; // TODO: Implement cache check
  }

  /**
   * Force refresh boxer data
   * Bypasses cache and fetches fresh data from Firestore
   */
  refresh(): Observable<Boxer> {
    return this.execute({ 
      forceRefresh: true,
      showLoading: true,
      loadingMessage: 'Actualizando información...'
    });
  }

  /**
   * Get specific boxer field
   * Useful for displaying partial data
   */
  getField<K extends keyof Boxer>(field: K): Observable<Boxer[K]> {
    return this.execute({ showLoading: false }).pipe(
      map(boxer => boxer[field])
    );
  }

  /**
   * Get boxer record with formatted string
   */
  getRecordFormatted(): Observable<string> {
    return this.execute({ showLoading: false }).pipe(
      map(boxer => {
        const { wins, losses, draws, knockouts } = boxer.record;
        return `${wins}-${losses}-${draws} (${knockouts} KOs)`;
      })
    );
  }

  /**
   * Get boxer social media links
   */
  getSocialMediaLinks(): Observable<Array<{ platform: string; url: string; handle: string }>> {
    return this.execute({ showLoading: false }).pipe(
      map(boxer => [
        { 
          platform: 'Instagram', 
          url: `https://instagram.com/${boxer.socialMedia.instagram}`,
          handle: `@${boxer.socialMedia.instagram || ''}`
        },
        { 
          platform: 'TikTok', 
          url: `https://tiktok.com/@${boxer.socialMedia.tiktok}`,
          handle: `@${boxer.socialMedia.tiktok || ''}`
        },
        { 
          platform: 'Facebook', 
          url: `https://facebook.com/${boxer.socialMedia.facebook}`,
          handle: boxer.socialMedia.facebook || ''
        }
      ])
    );
  }

  /**
   * Transform repository errors to domain errors
   */
  private transformError(error: any): Error {
    // Network errors
    if (error?.code === 'unavailable' || error?.message?.includes('network')) {
      return new NetworkError('No se pudo conectar con el servidor. Verifica tu conexión.');
    }

    // Not found errors
    if (error?.code === 'not-found') {
      return new NotFoundError('boxer', 'No se encontró la información del boxeador.');
    }

    // Permission errors
    if (error?.code === 'permission-denied') {
      return this.errorHandler.transformFirebaseError(error, 'obtener información del boxeador');
    }

    // Default: return Firebase error
    return this.errorHandler.transformFirebaseError(error, 'obtener información del boxeador');
  }
}