

import { Observable } from 'rxjs';
import { Fight } from '../../domain/models/fight.model';





// export interface FightRepository {
//     getUpcomingFights(limit?: number): Observable<Fight[]>;
//     getFeaturedFight(): Observable<Fight | null>;
//     getPastFights(limit?: number): Observable<Fight[]>;
// }


export interface  FightRepository {
    
    
   getAllFights(): Observable<Fight[]>;
 
   /**
    * Get upcoming fights only
    */
   getUpcomingFights(): Observable<Fight[]>;
 
   /**
    * Get featured fight (for banner)
    */
   getFeaturedFight(): Observable<Fight | null>;
 
   /**
    * Get fight by ID
    */
   getFightById(id: string): Observable<Fight>;
 
   /**
    * Get past fights (completed)
    */
   getPastFights(): Observable<Fight[]>;
}   


export abstract class FightRepositoryI implements FightRepository {
    abstract getAllFights(): Observable<Fight[]>;
    abstract getUpcomingFights(): Observable<Fight[]>;
    abstract getFeaturedFight(): Observable<Fight | null>;
    abstract getFightById(id: string): Observable<Fight>;
    abstract getPastFights(): Observable<Fight[]>;


    


    
}