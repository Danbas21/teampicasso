/**
 * Custom Error Types for Team Picasso Application
 * 
 * Defines specific error classes for different failure scenarios
 * to enable granular error handling and user-friendly messages.
 */

/**
 * Base application error class
 * All custom errors extend from this
 */
export abstract class AppError extends Error {
    constructor(
      message: string,
      public readonly code: string,
      public readonly statusCode: number = 500,
      public readonly isOperational: boolean = true
    ) {
      super(message);
      this.name = this.constructor.name;
      Error.captureStackTrace(this, this.constructor);
    }
  }
  
  /**
   * Firebase-specific errors
   */
  export class FirebaseError extends AppError {
    constructor(
      message: string,
      public readonly originalError?: any
    ) {
      super(message, 'FIREBASE_ERROR', 500);
    }
  }
  
  /**
   * Network/connectivity errors
   */
  export class NetworkError extends AppError {
    constructor(message: string = 'Error de conexión. Verifica tu internet.') {
      super(message, 'NETWORK_ERROR', 503);
    }
  }
  
  /**
   * Data not found errors
   */
  export class NotFoundError extends AppError {
    constructor(
      public readonly resource: string,
      message?: string
    ) {
      super(
        message || `No se encontró el recurso: ${resource}`,
        'NOT_FOUND',
        404
      );
    }
  }
  
  /**
   * Validation errors for user input
   */
  export class ValidationError extends AppError {
    constructor(
      message: string,
      public readonly field?: string,
      public readonly validationErrors?: Record<string, string>
    ) {
      super(message, 'VALIDATION_ERROR', 400);
    }
  }
  
  /**
   * Rate limiting errors
   */
  export class RateLimitError extends AppError {
    constructor(
      message: string = 'Demasiadas solicitudes. Intenta nuevamente más tarde.',
      public readonly retryAfter?: number // seconds
    ) {
      super(message, 'RATE_LIMIT', 429);
    }
  }
  
  /**
   * Permission/Authorization errors
   */
  export class PermissionError extends AppError {
    constructor(message: string = 'No tienes permisos para realizar esta acción.') {
      super(message, 'PERMISSION_DENIED', 403);
    }
  }
  
  /**
   * Storage errors (file upload/download)
   */
  export class StorageError extends AppError {
    constructor(
      message: string,
      public readonly operation: 'upload' | 'download' | 'delete'
    ) {
      super(message, 'STORAGE_ERROR', 500);
    }
  }
  
  /**
   * Data parsing/serialization errors
   */
  export class ParseError extends AppError {
    constructor(
      message: string = 'Error al procesar los datos.',
      public readonly data?: any
    ) {
      super(message, 'PARSE_ERROR', 500);
    }
  }
  
  /**
   * Timeout errors
   */
  export class TimeoutError extends AppError {
    constructor(
      message: string = 'La operación tardó demasiado tiempo.',
      public readonly timeoutMs?: number
    ) {
      super(message, 'TIMEOUT', 408);
    }
  }
  
  /**
   * Type guard to check if error is an AppError
   */
  export function isAppError(error: any): error is AppError {
    return error instanceof AppError;
  }
  
  /**
   * Error code to user-friendly message mapping
   */
  export const ERROR_MESSAGES: Record<string, string> = {
    FIREBASE_ERROR: 'Error del servidor. Intenta nuevamente.',
    NETWORK_ERROR: 'Error de conexión. Verifica tu internet.',
    NOT_FOUND: 'No se encontró la información solicitada.',
    VALIDATION_ERROR: 'Los datos ingresados no son válidos.',
    RATE_LIMIT: 'Demasiadas solicitudes. Espera un momento.',
    PERMISSION_DENIED: 'No tienes permisos para esta acción.',
    STORAGE_ERROR: 'Error al procesar archivos.',
    PARSE_ERROR: 'Error al procesar la información.',
    TIMEOUT: 'La operación tardó demasiado tiempo.',
    UNKNOWN_ERROR: 'Ocurrió un error inesperado.'
  };