/**
 * Error Handler Service
 * 
 * Centralizes error handling, logging, and user notifications.
 * Transforms technical errors into user-friendly messages.
 */

import { Injectable, inject, signal } from '@angular/core';
import { 
  AppError, 
  FirebaseError, 
  NetworkError, 
  ValidationError,
  isAppError,
  ERROR_MESSAGES 
} from '../../domain/errors/app-errors';

/**
 * Error notification interface for UI display
 */
export interface ErrorNotification {
  id: string;
  message: string;
  type: 'error' | 'warning' | 'info';
  code?: string;
  timestamp: Date;
  duration?: number; // milliseconds
}

@Injectable({
  providedIn: 'root'
})
export class ErrorHandlerService {
  /**
   * Signal to track current error notifications
   * UI components can subscribe to this for toast/snackbar display
   */
  private _notifications = signal<ErrorNotification[]>([]);
  public readonly notifications = this._notifications.asReadonly();

  /**
   * Track if errors should be logged to console (dev mode)
   */
  private readonly isDevelopment = true; // TODO: Use environment config

  /**
   * Handle any error and convert it to user-friendly notification
   */
  handleError(error: unknown, context?: string): void {
    const notification = this.createNotification(error, context);
    this.addNotification(notification);
    
    if (this.isDevelopment) {
      this.logError(error, context);
    }

    // TODO: Send to external error tracking (Sentry, LogRocket, etc.)
    // this.sendToErrorTracking(error, context);
  }

  /**
   * Create error notification from any error type
   */
  private createNotification(error: unknown, context?: string): ErrorNotification {
    let message: string;
    let code: string | undefined;

    if (isAppError(error)) {
      // Custom application error
      message = error.message;
      code = error.code;
    } else if (error instanceof Error) {
      // Generic JavaScript error
      message = this.mapGenericError(error);
      code = 'UNKNOWN_ERROR';
    } else if (typeof error === 'string') {
      // String error message
      message = error;
      code = 'UNKNOWN_ERROR';
    } else {
      // Unknown error type
      message = ERROR_MESSAGES.UNKNOWN_ERROR;
      code = 'UNKNOWN_ERROR';
    }

    // Add context if provided
    if (context) {
      message = `${context}: ${message}`;
    }

    return {
      id: this.generateId(),
      message,
      type: 'error',
      code,
      timestamp: new Date(),
      duration: 5000 // 5 seconds default
    };
  }

  /**
   * Map generic errors to user-friendly messages
   */
  private mapGenericError(error: Error): string {
    const errorMessage = error.message.toLowerCase();

    // Network errors
    if (errorMessage.includes('network') || 
        errorMessage.includes('fetch') ||
        errorMessage.includes('connection')) {
      return ERROR_MESSAGES.NETWORK_ERROR;
    }

    // Firebase specific errors
    if (errorMessage.includes('firebase') || 
        errorMessage.includes('firestore')) {
      return ERROR_MESSAGES.FIREBASE_ERROR;
    }

    // Permission errors
    if (errorMessage.includes('permission') || 
        errorMessage.includes('unauthorized')) {
      return ERROR_MESSAGES.PERMISSION_DENIED;
    }

    return ERROR_MESSAGES.UNKNOWN_ERROR;
  }

  /**
   * Add notification to the queue
   */
  private addNotification(notification: ErrorNotification): void {
    this._notifications.update(notifications => [...notifications, notification]);

    // Auto-remove after duration
    if (notification.duration) {
      setTimeout(() => {
        this.removeNotification(notification.id);
      }, notification.duration);
    }
  }

  /**
   * Remove notification by ID
   */
  removeNotification(id: string): void {
    this._notifications.update(notifications => 
      notifications.filter(n => n.id !== id)
    );
  }

  /**
   * Clear all notifications
   */
  clearAll(): void {
    this._notifications.set([]);
  }

  /**
   * Log error to console with context
   */
  private logError(error: unknown, context?: string): void {
    const timestamp = new Date().toISOString();
    const prefix = context ? `[${context}]` : '[ERROR]';
    
    console.group(`${prefix} ${timestamp}`);
    
    if (isAppError(error)) {
      console.error('Code:', error.code);
      console.error('Message:', error.message);
      console.error('Status:', error.statusCode);
      console.error('Operational:', error.isOperational);
      if ((error as any).originalError) {
        console.error('Original:', (error as any).originalError);
      }
    } else {
      console.error('Error:', error);
    }
    
    if (error instanceof Error) {
      console.error('Stack:', error.stack);
    }
    
    console.groupEnd();
  }

  /**
   * Transform Firebase errors to custom AppErrors
   */
  transformFirebaseError(error: any, operation: string): AppError {
    const code = error?.code || 'unknown';
    
    switch (code) {
      case 'permission-denied':
        return new FirebaseError(
          'No tienes permisos para acceder a esta información.',
          error
        );
      
      case 'not-found':
        return new FirebaseError(
          'La información solicitada no existe.',
          error
        );
      
      case 'unavailable':
      case 'deadline-exceeded':
        return new NetworkError('Servicio temporalmente no disponible.');
      
      case 'resource-exhausted':
        return new FirebaseError(
          'Se alcanzó el límite de solicitudes.',
          error
        );
      
      case 'invalid-argument':
      case 'failed-precondition':
        return new ValidationError(
          'Los datos proporcionados no son válidos.',
          undefined,
          { operation }
        );
      
      default:
        return new FirebaseError(
          `Error en ${operation}: ${error?.message || 'Error desconocido'}`,
          error
        );
    }
  }

  /**
   * Generate unique ID for notifications
   */
  private generateId(): string {
    return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Check if there are any active notifications
   */
  hasNotifications(): boolean {
    return this._notifications().length > 0;
  }

  /**
   * Get notifications count
   */
  getNotificationsCount(): number {
    return this._notifications().length;
  }
}