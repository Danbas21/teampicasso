/**
 * Submit Comment Use Case
 * 
 * Handles comment submission with complete validation, sanitization,
 * rate limiting, and spam prevention.
 * 
 * Business Rules:
 * - Comments must be validated before submission
 * - All content must be sanitized (XSS prevention)
 * - Rate limiting: 1 comment per IP per 5 minutes
 * - Comments default to isApproved: false (require moderation)
 * - IP address is hashed for privacy (GDPR compliance)
 * - Spam detection is applied before submission
 */

import { Injectable, inject } from '@angular/core';
import { Observable, throwError, of, timer } from 'rxjs';
import { catchError, tap, switchMap, map } from 'rxjs/operators';

import {CommentRepository, CommentSubmission,  } from '../../domain/ports/index';
import {Comment  } from '../../domain/models/index';

import { ErrorHandlerService } from '../../infrastructure/services/error-handler.service';
import { LoadingService } from '../../infrastructure/services/loading.service';
import { ValidationError, RateLimitError } from '../../domain/errors/app-errors';
import { 
  sanitizeCommentInput, 
  validateSanitizedOutput 
} from '../../domain/utils/sanitizer.util';
import { detectSpam } from '../../domain/validators/comment-validators';

/**
 * Comment input data from form
 */
export interface CommentInput {
  name: string;
  message: string;
}

/**
 * Comment submission result
 */
export interface SubmitCommentResult {
  success: boolean;
  commentId?: string;
  message: string;
  requiresModeration: boolean;
}

/**
 * Use Case configuration
 */
export interface SubmitCommentConfig {
  skipRateLimit?: boolean; // For testing
  showLoading?: boolean;
  loadingMessage?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SubmitCommentUseCase {
  private readonly commentRepository = inject(CommentRepository);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly loadingService = inject(LoadingService);

  // Rate limiting: 5 minutes cooldown
  private readonly RATE_LIMIT_MINUTES = 5;

  /**
   * Execute use case: Submit a new comment
   * 
   * @param input Comment data from user
   * @param config Optional configuration
   * @returns Observable of submission result
   * 
   * @example
   * this.submitCommentUseCase.execute({
   *   name: 'Juan Pérez',
   *   message: '¡Gran pelea! Mucho éxito campeón.'
   * }).subscribe({
   *   next: (result) => {
   *     if (result.success) {
   *       console.log('Comment submitted:', result.commentId);
   *     }
   *   },
   *   error: (error) => console.error('Submission failed:', error)
   * });
   */
  execute(
    input: CommentInput,
    config?: SubmitCommentConfig
  ): Observable<SubmitCommentResult> {
    const loadingId = config?.showLoading !== false
      ? this.loadingService.start({
          message: config?.loadingMessage || 'Enviando comentario...'
        })
      : null;

    // Step 1: Validate input
    const validationError = this.validateInput(input);
    if (validationError) {
      if (loadingId) this.loadingService.stop(loadingId);
      this.errorHandler.handleError(validationError, 'SubmitCommentUseCase');
      return throwError(() => validationError);
    }

    // Step 2: Sanitize input
    const sanitized = sanitizeCommentInput(input.name, input.message);
    
    // Step 3: Validate sanitized output
    if (!validateSanitizedOutput(sanitized.name) || !validateSanitizedOutput(sanitized.message)) {
      if (loadingId) this.loadingService.stop(loadingId);
      const error = new ValidationError('El contenido contiene caracteres no permitidos.');
      this.errorHandler.handleError(error, 'SubmitCommentUseCase');
      return throwError(() => error);
    }

    // Step 4: Detect spam
    const spamCheck = detectSpam(sanitized.message);
    if (spamCheck.isSpam) {
      if (loadingId) this.loadingService.stop(loadingId);
      const error = new ValidationError(
        `Comentario rechazado: ${spamCheck.reason}`,
        'message'
      );
      this.errorHandler.handleError(error, 'SubmitCommentUseCase');
      return throwError(() => error);
    }

    // Step 5: Generate IP hash for rate limiting
    const ipHash = this.generateIpHash();

    // Step 6: Check rate limit
    if (!config?.skipRateLimit) {
      return this.commentRepository.canSubmitComment(ipHash).pipe(
        switchMap(canSubmit => {
          if (!canSubmit) {
            if (loadingId) this.loadingService.stop(loadingId);
            const error = new RateLimitError(
              `Debes esperar ${this.RATE_LIMIT_MINUTES} minutos entre comentarios.`,
              this.RATE_LIMIT_MINUTES * 60 // seconds
            );
            this.errorHandler.handleError(error, 'SubmitCommentUseCase');
            return throwError(() => error);
          }

          // Step 7: Submit comment
          return this.submitComment(sanitized, ipHash, loadingId);
        }),
        catchError(error => {
          if (loadingId) this.loadingService.stop(loadingId);
          const transformedError = this.transformError(error);
          this.errorHandler.handleError(transformedError, 'SubmitCommentUseCase');
          return throwError(() => transformedError);
        })
      );
    }

    // Skip rate limit (for testing)
    return this.submitComment(sanitized, ipHash, loadingId);
  }

  /**
   * Submit comment to repository
   */
  private submitComment(
    sanitized: { name: string; message: string },
    ipHash: string,
    loadingId: string | null
  ): Observable<SubmitCommentResult> {
    const commentSubmission: CommentSubmission = {
      name: sanitized.name,
      message: sanitized.message,
      ipHash
    };

    return this.commentRepository.submitComment(commentSubmission).pipe(
      map(commentId => {
        if (loadingId) this.loadingService.stop(loadingId);

        return {
          success: true,
          commentId,
          message: 'Comentario enviado exitosamente. Será visible después de moderación.',
          requiresModeration: true
        };
      }),
      catchError(error => {
        if (loadingId) this.loadingService.stop(loadingId);
        const transformedError = this.transformError(error);
        this.errorHandler.handleError(transformedError, 'SubmitCommentUseCase');
        return throwError(() => transformedError);
      })
    );
  }

  /**
   * Validate comment input
   * Returns error if validation fails, null if valid
   */
  private validateInput(input: CommentInput): ValidationError | null {
    const errors: Record<string, string> = {};

    // Validate name
    if (!input.name || input.name.trim().length === 0) {
      errors['name'] = 'El nombre es requerido';
    } else if (input.name.trim().length < 2) {
      errors['name'] = 'El nombre debe tener al menos 2 caracteres';
    } else if (input.name.trim().length > 50) {
      errors['name'] = 'El nombre no puede exceder 50 caracteres';
    }

    // Validate message
    if (!input.message || input.message.trim().length === 0) {
      errors['message'] = 'El mensaje es requerido';
    } else if (input.message.trim().length < 10) {
      errors['message'] = 'El mensaje debe tener al menos 10 caracteres';
    } else if (input.message.trim().length > 500) {
      errors['message'] = 'El mensaje no puede exceder 500 caracteres';
    }

    // Check word count
    const words = input.message?.trim().split(/\s+/).filter(w => w.length > 0) || [];
    if (words.length < 3) {
      errors['message'] = 'El mensaje debe contener al menos 3 palabras';
    }

    if (Object.keys(errors).length > 0) {
      return new ValidationError(
        'Los datos del comentario no son válidos',
        undefined,
        errors
      );
    }

    return null;
  }

  /**
   * Generate IP hash for privacy and rate limiting
   * In production, this should use actual IP from request
   * For now, we use a session-based identifier
   */
  private generateIpHash(): string {
    // Check if we already have a session hash
    if (typeof window !== 'undefined' && window.sessionStorage) {
      let sessionHash = window.sessionStorage.getItem('comment_session_hash');
      
      if (!sessionHash) {
        // Generate new session hash
        sessionHash = this.simpleHash(
          navigator.userAgent + 
          Date.now().toString() + 
          Math.random().toString()
        );
        window.sessionStorage.setItem('comment_session_hash', sessionHash);
      }
      
      return sessionHash;
    }

    // Fallback for SSR or when storage is not available
    return this.simpleHash(
      (typeof navigator !== 'undefined' ? navigator.userAgent : 'server') + 
      Date.now().toString()
    );
  }

  /**
   * Simple hash function (not cryptographically secure, but sufficient for rate limiting)
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Check if user can submit comment (rate limit check)
   */
  canSubmit(): Observable<boolean> {
    const ipHash = this.generateIpHash();
    return this.commentRepository.canSubmitComment(ipHash).pipe(
      catchError(() => of(true)) // On error, allow submission
    );
  }

  /**
   * Get remaining cooldown time (if rate limited)
   * Returns seconds remaining, or 0 if can submit
   */
  getRemainingCooldown(): Observable<number> {
    // This would need to be implemented in the repository
    // For now, return 0
    return of(0);
  }

  /**
   * Transform repository errors to domain errors
   */
  private transformError(error: any): Error {
    // Already a domain error
    if (error instanceof ValidationError || error instanceof RateLimitError) {
      return error;
    }

    // Firebase errors
    if (error?.code === 'permission-denied') {
      return this.errorHandler.transformFirebaseError(error, 'enviar comentario');
    }

    if (error?.code === 'resource-exhausted') {
      return new RateLimitError('Se alcanzó el límite de comentarios. Intenta más tarde.');
    }

    // Network errors
    if (error?.code === 'unavailable' || error?.message?.includes('network')) {
      return this.errorHandler.transformFirebaseError(error, 'enviar comentario');
    }

    // Default
    return this.errorHandler.transformFirebaseError(error, 'enviar comentario');
  }
}