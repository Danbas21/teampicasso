// ========================================
// PORT: BOXER REPOSITORY INTERFACE
// ========================================

import { Observable } from 'rxjs';
import { Boxer } from '../models/boxer.model';

/**
 * Port (interfaz) que define el contrato para acceder a datos de boxeadores.
 * Esta interfaz será implementada por adaptadores concretos (Firebase, HTTP API, etc.)
 * 
 * Principio: Dependency Inversion (SOLID)
 * La lógica de negocio depende de esta abstracción, no de implementaciones concretas.
 */
export abstract class BoxerRepository {
  abstract getBoxerWithCache(forceRefresh?: boolean): Observable<Boxer>;
  /**
   * Obtiene los datos completos de un boxeador por su ID
   */
  abstract getBoxerById(id: string): Observable<Boxer | null>;

  /**
   * Obtiene el boxeador principal (Rey David Picasso)
   * Para esta landing, siempre será el mismo boxeador
   */
  abstract getPrimaryBoxer(): Observable<Boxer | null>;

  /**
   * Actualiza información del boxeador (para futuro panel admin)
   */
  abstract updateBoxer(id: string, data: Partial<Boxer>): Observable<boolean>;

  /**
   * Actualiza las estadísticas del récord
   */
  abstract updateRecord(id: string, record: Partial<Boxer['record']>): Observable<boolean>;
}
