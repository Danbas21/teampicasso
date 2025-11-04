/**
 * Loading Service
 * 
 * Manages loading states using Angular Signals for reactive UI updates.
 * Supports multiple concurrent loading operations with unique identifiers.
 */

import { Injectable, signal, computed } from '@angular/core';

/**
 * Loading state interface for tracking individual operations
 */
export interface LoadingState {
  id: string;
  message?: string;
  startTime: Date;
}

/**
 * Loading configuration for operations
 */
export interface LoadingConfig {
  id?: string;
  message?: string;
  minDuration?: number; // Minimum duration in ms (prevents flickering)
}

@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  /**
   * Signal tracking all active loading states
   * Private to prevent external mutation
   */
  private _loadingStates = signal<Map<string, LoadingState>>(new Map());

  /**
   * Computed signal: is ANY operation loading?
   */
  public readonly isLoading = computed(() => this._loadingStates().size > 0);

  /**
   * Computed signal: count of active loading operations
   */
  public readonly loadingCount = computed(() => this._loadingStates().size);

  /**
   * Computed signal: get all loading messages
   */
  public readonly loadingMessages = computed(() => {
    return Array.from(this._loadingStates().values())
      .map(state => state.message)
      .filter((msg): msg is string => !!msg);
  });

  /**
   * Default minimum duration to prevent UI flickering (ms)
   */
  private readonly DEFAULT_MIN_DURATION = 300;

  /**
   * Start a loading operation
   * Returns the operation ID for later stopping
   */
  start(config?: LoadingConfig): string {
    const id = config?.id || this.generateId();
    
    const loadingState: LoadingState = {
      id,
      message: config?.message,
      startTime: new Date()
    };

    this._loadingStates.update(states => {
      const newStates = new Map(states);
      newStates.set(id, loadingState);
      return newStates;
    });

    return id;
  }

  /**
   * Stop a loading operation by ID
   * Respects minimum duration to prevent flickering
   */
  async stop(id: string, minDuration?: number): Promise<void> {
    const state = this._loadingStates().get(id);
    if (!state) {
      return;
    }

    const elapsed = Date.now() - state.startTime.getTime();
    const minimumDuration = minDuration ?? this.DEFAULT_MIN_DURATION;
    
    if (elapsed < minimumDuration) {
      // Wait for remaining time to prevent flickering
      await this.delay(minimumDuration - elapsed);
    }

    this._loadingStates.update(states => {
      const newStates = new Map(states);
      newStates.delete(id);
      return newStates;
    });
  }

  /**
   * Check if a specific operation is loading
   */
  isOperationLoading(id: string): boolean {
    return this._loadingStates().has(id);
  }

  /**
   * Get loading message for a specific operation
   */
  getLoadingMessage(id: string): string | undefined {
    return this._loadingStates().get(id)?.message;
  }

  /**
   * Stop all loading operations immediately
   */
  stopAll(): void {
    this._loadingStates.set(new Map());
  }

  /**
   * Wrap an async operation with automatic loading state management
   * 
   * @example
   * const data = await loadingService.wrap(
   *   fetchData(),
   *   { message: 'Cargando datos...' }
   * );
   */
  async wrap<T>(
    operation: Promise<T>,
    config?: LoadingConfig
  ): Promise<T> {
    const id = this.start(config);
    
    try {
      const result = await operation;
      await this.stop(id, config?.minDuration);
      return result;
    } catch (error) {
      await this.stop(id, config?.minDuration);
      throw error;
    }
  }

  /**
   * Create a scoped loading tracker for component-level loading states
   * 
   * @example
   * export class MyComponent {
   *   private loadingTracker = this.loadingService.createTracker();
   *   isLoading = this.loadingTracker.isLoading;
   * }
   */
  createTracker(): LoadingTracker {
    return new LoadingTracker(this);
  }

  /**
   * Utility: delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Generate unique ID for loading operations
   */
  private generateId(): string {
    return `loading_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get all active loading state IDs
   */
  getActiveIds(): string[] {
    return Array.from(this._loadingStates().keys());
  }

  /**
   * Get elapsed time for a loading operation (ms)
   */
  getElapsedTime(id: string): number | null {
    const state = this._loadingStates().get(id);
    if (!state) {
      return null;
    }
    return Date.now() - state.startTime.getTime();
  }
}

/**
 * Scoped loading tracker for component-level isolation
 * Automatically cleans up loading states on destroy
 */
export class LoadingTracker {
  private readonly trackedIds = new Set<string>();
  
  /**
   * Computed signal: is this tracker loading anything?
   */
  public readonly isLoading = computed(() => {
    return Array.from(this.trackedIds).some(id => 
      this.loadingService.isOperationLoading(id)
    );
  });

  constructor(private readonly loadingService: LoadingService) {}

  /**
   * Start a tracked loading operation
   */
  start(config?: LoadingConfig): string {
    const id = this.loadingService.start(config);
    this.trackedIds.add(id);
    return id;
  }

  /**
   * Stop a tracked loading operation
   */
  async stop(id: string, minDuration?: number): Promise<void> {
    await this.loadingService.stop(id, minDuration);
    this.trackedIds.delete(id);
  }

  /**
   * Wrap operation with tracking
   */
  async wrap<T>(
    operation: Promise<T>,
    config?: LoadingConfig
  ): Promise<T> {
    const id = this.start(config);
    
    try {
      const result = await operation;
      await this.stop(id, config?.minDuration);
      return result;
    } catch (error) {
      await this.stop(id, config?.minDuration);
      throw error;
    }
  }

  /**
   * Clean up all tracked loading states
   * Call this in ngOnDestroy
   */
  destroy(): void {
    this.trackedIds.forEach(id => {
      this.loadingService.stop(id);
    });
    this.trackedIds.clear();
  }

  /**
   * Get count of tracked loading operations
   */
  getTrackedCount(): number {
    return this.trackedIds.size;
  }
}