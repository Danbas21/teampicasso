// ========================================
// PORT: COMMENT REPOSITORY INTERFACE
// ========================================

import { Observable } from 'rxjs';
import { Comment, CreateCommentDto } from '../models/comment.model';


export interface CommentSubmission {
  name: string;
  message: string;
  ipHash?: string;
}
/**
 * Port (interfaz) que define el contrato para gestionar comentarios.
 * Implementación independiente del backend (Firebase, REST API, etc.)
 */
export abstract class CommentRepository {
 

  abstract getCommentCount(): Observable<number>;
  /**
   * Obtiene todos los comentarios aprobados de un boxeador
   */
  abstract getApprovedComments(boxerId: string): Observable<Comment[]>;

  /**
   * Obtiene todos los comentarios (aprobados y pendientes) - para admin
   */
  abstract getAllComments(boxerId: string): Observable<Comment[]>;

  /**
   * Crea un nuevo comentario
   */
  abstract createComment(dto: CreateCommentDto): Observable<Comment>;

  /**
   * Aprueba un comentario (para futuro panel admin)
   */
  abstract approveComment(commentId: string): Observable<boolean>;

  /**
   * Elimina un comentario
   */
  abstract deleteComment(commentId: string): Observable<boolean>;

  /**
   * Obtiene comentarios con paginación
   */
  abstract getCommentsPaginated(
    boxerId: string, 
    limit: number, 
    lastId?: string
  ): Observable<{ comments: Comment[]; hasMore: boolean }>;

  
  
    /**
     * Get approved comments with pagination
     */
   abstract getApprovedCommentsPaginated(limit: string, lastId?: string): Observable<Comment[]>;
  
    /**
     * Submit a new comment
     * Comment will be unapproved by default (requires moderation)
     */
    abstract submitComment(comment: CommentSubmission): Observable<string>;
  
    /**
     * Check if IP has recently submitted a comment (rate limiting)
     */
    abstract canSubmitComment(ipHash: string): Observable<boolean>;
  
 
  
  
}
