// src/app/core/infrastructure/repositories/firebase-boxer.repository.ts

import { inject, Injectable } from '@angular/core';
import { Observable, from, map } from 'rxjs';
import { FirebaseService } from '../services/firebase.service';
import { BoxerRepository } from '../../domain/ports/boxer.repository';
import { Boxer } from '../../domain/models/boxer.model';

@Injectable({
  providedIn: 'root'
})
export class FirebaseBoxerRepository implements BoxerRepository {
  getBoxerWithCache(forceRefresh?: boolean): Observable<Boxer> {
    throw new Error('Method not implemented.');
  }
   getBoxerById(id: string): Observable<Boxer | null> {
    throw new Error('Method not implemented.');
  }
   getPrimaryBoxer(): Observable<Boxer | null> {
    throw new Error('Method not implemented.');
  }
   updateBoxer(id: string, data: Partial<Boxer>): Observable<boolean> {
    throw new Error('Method not implemented.');
  }
   updateRecord(id: string, record: Partial<Boxer['record']>): Observable<boolean> {
    throw new Error('Method not implemented.');
  }
  private firebaseService = inject(FirebaseService);
  private readonly COLLECTION = 'boxer';
  private readonly DOC_ID = 'rey-david-picasso';

  getBoxerInfo(): Observable<Boxer | null> {
    return from(
      this.firebaseService.getDocumentData<Boxer>(this.COLLECTION, this.DOC_ID)
    );
  }

  updateBoxerInfo(boxer: Partial<Boxer>): Observable<void> {
    // Para futuro panel admin
    throw new Error('Not implemented - Admin panel only');
  }
}