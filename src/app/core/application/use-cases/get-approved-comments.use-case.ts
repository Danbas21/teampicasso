/**
 * Get Approved Comments Use Case
 * 
 * Retrieves approved comments for public display.
 * Supports pagination for better performance with large comment lists.
 * 
 * Business Rules:
 * - Only approved comments (isApproved: true) are returned
 * - Comments are sorted by creation date (newest first)
 * - Supports pagination to avoid loading all comments at once
 * - Comments are sanitized before display (done in repository layer)
 */

import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, tap, map } from 'rxjs/operators';
import { Comment } from '../../domain/models/comment.model';
import { CommentRepository,  } from '../../domain/ports/index';
import { ErrorHandlerService } from '../../infrastructure/services/error-handler.service';
import { LoadingService } from '../../infrastructure/services/loading.service';
import { NetworkError } from '../../domain/errors/app-errors';

/**
 * Comment with display-friendly properties
 */
export interface DisplayComment extends Comment {
  timeAgo: string;
  initials: string;
  avatarColor: string;
}

/**
 * Paginated comments result
 */
export interface PaginatedCommentsResult {
  comments: DisplayComment[];
  hasMore: boolean;
  total: number;
  lastId?: string;
}

/**
 * Use Case configuration
 */
export interface GetApprovedCommentsConfig {
  limit?: number;
  lastId?: string;
  showLoading?: boolean;
  loadingMessage?: string;
}

@Injectable({
  providedIn: 'root'
})
export class GetApprovedCommentsUseCase {
  private readonly commentRepository = inject(CommentRepository);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly loadingService = inject(LoadingService);

  // Default pagination limit
  private readonly DEFAULT_LIMIT = 10;

  /**
   * Execute use case: Get approved comments
   * 
   * @param config Optional configuration with pagination
   * @returns Observable of Comment array
   * 
   * @example
   * this.getApprovedCommentsUseCase.execute({ limit: 20 }).subscribe({
   *   next: (comments) => console.log(comments),
   *   error: (error) => console.error(error)
   * });
   */
  execute(config?: GetApprovedCommentsConfig): Observable<Comment[]> {
    const loadingId = config?.showLoading !== false
      ? this.loadingService.start({
          message: config?.loadingMessage || 'Cargando comentarios...'
        })
      : null;

    const limit = config?.limit || this.DEFAULT_LIMIT;

    return this.commentRepository.getCommentsPaginated('defaultBoxerId', limit, config?.lastId).pipe(
      map(result => result.comments),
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
        this.errorHandler.handleError(transformedError, 'GetApprovedCommentsUseCase');
        return throwError(() => transformedError);
      })
    );
  }

  /**
   * Get comments with enriched display data
   * Includes time ago, initials, avatar color, etc.
   */
  executeEnriched(config?: GetApprovedCommentsConfig): Observable<DisplayComment[]> {
    return this.execute(config).pipe(
      map(comments => comments.map(comment => this.enrichComment(comment)))
    );
  }

  /**
   * Get paginated comments with metadata
   * Includes hasMore flag and total count
   */
  executePaginated(config?: GetApprovedCommentsConfig): Observable<PaginatedCommentsResult> {
    const limit = config?.limit || this.DEFAULT_LIMIT;

    return this.execute(config).pipe(
      map(comments => ({
        comments: comments.map(c => this.enrichComment(c)),
        hasMore: comments.length === limit,
        total: comments.length,
        lastId: comments.length > 0 ? comments[comments.length - 1].id : undefined
      }))
    );
  }

  /**
   * Get comment count
   * Useful for displaying total number of comments
   */
  getCount(): Observable<number> {
    return this.commentRepository.getCommentCount().pipe(
      catchError(error => {
        const transformedError = this.transformError(error);
        this.errorHandler.handleError(transformedError, 'GetCommentCount');
        return throwError(() => transformedError);
      })
    );
  }

  /**
   * Get latest N comments (for display on home page)
   */
  getLatest(count: number = 5): Observable<DisplayComment[]> {
    return this.executeEnriched({ 
      limit: count, 
      showLoading: false 
    });
  }

  /**
   * Check if there are any comments
   */
  hasComments(): Observable<boolean> {
    return this.getCount().pipe(
      map(count => count > 0),
      catchError(() => [false])
    );
  }

  /**
   * Load more comments (for infinite scroll)
   */
  loadMore(lastId: string, limit?: number): Observable<DisplayComment[]> {
    return this.executeEnriched({
      limit: limit || this.DEFAULT_LIMIT,
      lastId,
      showLoading: true,
      loadingMessage: 'Cargando más comentarios...'
    });
  }

  /**
   * Enrich comment with display properties
   */
  private enrichComment(comment: Comment): DisplayComment {
    return {
      ...comment,
      timeAgo: this.getTimeAgo(comment.createdAt),
      initials: this.getInitials(comment.authorName),
      avatarColor: this.getAvatarColor(comment.authorName)
    };
  }

  /**
   * Get time ago string (e.g., "hace 2 horas")
   */
  private getTimeAgo(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSeconds < 60) {
      return 'Ahora mismo';
    } else if (diffMinutes < 60) {
      return `Hace ${diffMinutes} ${diffMinutes === 1 ? 'minuto' : 'minutos'}`;
    } else if (diffHours < 24) {
      return `Hace ${diffHours} ${diffHours === 1 ? 'hora' : 'horas'}`;
    } else if (diffDays < 7) {
      return `Hace ${diffDays} ${diffDays === 1 ? 'día' : 'días'}`;
    } else if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return `Hace ${weeks} ${weeks === 1 ? 'semana' : 'semanas'}`;
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return `Hace ${months} ${months === 1 ? 'mes' : 'meses'}`;
    } else {
      const years = Math.floor(diffDays / 365);
      return `Hace ${years} ${years === 1 ? 'año' : 'años'}`;
    }
  }

  /**
   * Get initials from name (for avatar display)
   */
  private getInitials(name: string): string {
    const words = name.trim().split(/\s+/);
    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    }
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  }

  /**
   * Generate consistent avatar color based on name
   * Uses simple hash to ensure same name always gets same color
   */
  private getAvatarColor(name: string): string {
    const colors = [
      '#F2D780', // Jasmine (brand color)
      '#325290', // Yin Mn Blue
      '#979DAC', // Light Gray
      '#8B7355', // Brown
      '#D4A574', // Tan
      '#5A6C8F', // Steel Blue
    ];

    // Simple hash function
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }

    const index = Math.abs(hash) % colors.length;
    return colors[index];
  }

  /**
   * Transform repository errors to domain errors
   */
  private transformError(error: any): Error {
    // Network errors
    if (error?.code === 'unavailable' || error?.message?.includes('network')) {
      return new NetworkError('No se pudieron cargar los comentarios.');
    }

    // Permission errors
    if (error?.code === 'permission-denied') {
      return this.errorHandler.transformFirebaseError(error, 'obtener comentarios');
    }

    // Default
    return this.errorHandler.transformFirebaseError(error, 'obtener comentarios');
  }
}