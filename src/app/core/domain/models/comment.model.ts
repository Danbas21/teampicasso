// ========================================
// DOMAIN MODEL: COMMENT
// ========================================

export interface Comment {
  id: string;
  boxerId: string;
  authorName: string;
  authorEmail?: string;
  content: string;
  rating?: number; // 1-5 stars opcional
  isApproved: boolean;
  isAnonymous: boolean;
  createdAt: Date;
  updatedAt?: Date;
  ipAddress?: string; // Para prevenir spam
}

// ========================================
// DTO para crear comentario
// ========================================

export interface CreateCommentDto {
  boxerId: string;
  authorName: string;
  authorEmail?: string;
  content: string;
  rating?: number;
  isAnonymous?: boolean;
}

// ========================================
// FACTORY FUNCTION
// ========================================

export function createComment(data: Partial<Comment>): Comment {
  return {
    id: data.id || '',
    boxerId: data.boxerId || '',
    authorName: data.authorName || 'Anónimo',
    authorEmail: data.authorEmail,
    content: data.content || '',
    rating: data.rating,
    isApproved: data.isApproved ?? false,
    isAnonymous: data.isAnonymous ?? true,
    createdAt: data.createdAt || new Date(),
    updatedAt: data.updatedAt,
    ipAddress: data.ipAddress
  };
}

// ========================================
// VALIDATION
// ========================================

export function validateComment(dto: CreateCommentDto): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!dto.content || dto.content.trim().length === 0) {
    errors.push('El comentario no puede estar vacío');
  }

  if (dto.content && dto.content.length > 500) {
    errors.push('El comentario no puede tener más de 500 caracteres');
  }

  if (!dto.authorName || dto.authorName.trim().length === 0) {
    errors.push('El nombre es requerido');
  }

  if (dto.rating && (dto.rating < 1 || dto.rating > 5)) {
    errors.push('La calificación debe estar entre 1 y 5');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}
