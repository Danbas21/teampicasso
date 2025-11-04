import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideClientHydration, withEventReplay, withIncrementalHydration } from '@angular/platform-browser';


import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';
import { getStorage, provideStorage } from '@angular/fire/storage';


import { environment } from '../environments/environment';

// Repository implementations
import { BoxerRepository } from './core/domain/ports/boxer.repository';
import { FirebaseBoxerRepository } from './core/infrastructure/repositories/firebase-boxer.repository';
import { FightRepository, FightRepositoryI } from './core/domain/ports/fight.repository';
import { FirebaseFightRepository } from './core/infrastructure/repositories/firebase-fight.repository';
import { CommentRepository } from './core/domain/ports/comment.repository';
import { FirebaseCommentRepository } from './core/infrastructure/repositories/firebase-comment.repository';
import { SponsorRepository } from './core/domain/ports/sponsor.repository';
import { FirebaseSponsorRepository } from './core/infrastructure/repositories/firebase-sponsor.repository';
import { provideHttpClient, withFetch } from '@angular/common/http';


export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideHttpClient(withFetch(),),
    provideRouter(routes), 
    provideClientHydration(withEventReplay(), withIncrementalHydration()),
// Firebase
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideFirestore(() => getFirestore()),
    provideStorage(() => getStorage()),

     // Repository Providers (Dependency Injection)
     { provide: BoxerRepository, useClass: FirebaseBoxerRepository },
     { provide: FightRepositoryI, useClass: FirebaseFightRepository },
     { provide: CommentRepository, useClass: FirebaseCommentRepository },
     { provide: SponsorRepository, useClass: FirebaseSponsorRepository }
  ]
};
