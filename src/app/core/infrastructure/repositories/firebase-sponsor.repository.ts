// src/app/core/infrastructure/repositories/firebase-sponsor.repository.ts

import { inject, Injectable } from '@angular/core';
import { Observable, from } from 'rxjs';
import { orderBy, where } from '@angular/fire/firestore';
import { FirebaseService } from '../services/firebase.service';
import { SponsorRepository } from '../../domain/ports/sponsor.repository';
import { Sponsor } from '../../domain/models/sponsor.model';

@Injectable({
    providedIn: 'root'
})
export class FirebaseSponsorRepository implements SponsorRepository {
    getActiveSponsorsSorted(): Observable<Sponsor[]> {
        throw new Error('Method not implemented.');
    }
    getSponsorById(id: string): Observable<Sponsor> {
        throw new Error('Method not implemented.');
    }
    private firebaseService = inject(FirebaseService);
    private readonly COLLECTION = 'sponsors';

    getActiveSponsors(): Observable<Sponsor[]> {
        const constraints = [
            where('isActive', '==', true),
            orderBy('order', 'asc')
        ];

        return from(
            this.firebaseService.getCollectionData<Sponsor>(this.COLLECTION, constraints)
        );
    }
}