// src/app/core/infrastructure/repositories/firebase-fight.repository.ts

import { inject, Injectable } from '@angular/core';
import { Observable, from, map } from 'rxjs';
import { orderBy, where, limit as firestoreLimit } from '@angular/fire/firestore';
import { FirebaseService } from '../services/firebase.service';
import { FightRepository } from '../../domain/ports/fight.repository';
import { Fight } from '../../domain/models/fight.model';

@Injectable({
    providedIn: 'root'
})
export class FirebaseFightRepository implements FightRepository {
    getAllFights(): Observable<Fight[]> {
        throw new Error('Method not implemented.');
    }
    getFightById(id: string): Observable<Fight> {
        throw new Error('Method not implemented.');
    }
    private firebaseService = inject(FirebaseService);
    private readonly COLLECTION = 'fights';

    getUpcomingFights(limit?: number): Observable<Fight[]> {
        const constraints = [
            where('status', '==', 'upcoming'),
            orderBy('date', 'asc')
        ];

        const queryRef = this.firebaseService.buildQuery(
            this.COLLECTION,
            limit ? [...constraints, firestoreLimit(limit)] : constraints
        );
        return from(
            this.firebaseService.getCollectionData<Fight>(this.COLLECTION, constraints)
        );
    }

    getFeaturedFight(): Observable<Fight | null> {
        const constraints = [
            where('featured', '==', true),
            where('status', '==', 'upcoming'),
            firestoreLimit(1)
        ];

        const queryRef = this.firebaseService.buildQuery(this.COLLECTION, constraints);
        return from(
            this.firebaseService.getCollectionData<Fight>(this.COLLECTION, constraints)
        ).pipe(
            map((fights: string | any[]) => fights.length > 0 ? fights[0] : null)
        );
    }

    getPastFights(limit?: number): Observable<Fight[]> {
        const constraints = [
            where('status', '==', 'completed'),
            orderBy('date', 'desc')
        ];

        const queryRef = this.firebaseService.buildQuery(
            this.COLLECTION,
            limit ? [...constraints, firestoreLimit(limit)] : constraints
        );
        return from(
            this.firebaseService.getCollectionData<Fight>(this.COLLECTION, constraints)
        );
    }
}