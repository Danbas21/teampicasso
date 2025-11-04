// src/app/core/infrastructure/repositories/firebase-comment.repository.ts

import { inject, Injectable } from '@angular/core';
import { Observable, from } from 'rxjs';
import { orderBy, where, limit as firestoreLimit } from '@angular/fire/firestore';
import { FirebaseService } from '../services/firebase.service';
import { CommentRepository, CommentSubmission } from '../../domain/ports/comment.repository';
import { Comment, CreateCommentDto } from '../../domain/models/comment.model';

@Injectable({
    providedIn: 'root'
})
export class FirebaseCommentRepository implements CommentRepository {
     getCommentCount(): Observable<number> {
        throw new Error('Method not implemented.');
    }
     getApprovedCommentsPaginated(limit: string, lastId?: string): Observable<Comment[]> {
        throw new Error('Method not implemented.');
    }
     canSubmitComment(ipHash: string): Observable<boolean> {
        throw new Error('Method not implemented.');
    }
    getAllComments(boxerId: string): Observable<Comment[]> {
        throw new Error('Method not implemented.');
    }
  createComment(dto: CreateCommentDto): Observable<Comment> {
        throw new Error('Method not implemented.');
    }
     approveComment(commentId: string): Observable<boolean> {
        throw new Error('Method not implemented.');
    }
     deleteComment(commentId: string): Observable<boolean> {
        throw new Error('Method not implemented.');
    }
     getCommentsPaginated(boxerId: string, limit: number, lastCommentId?: string): Observable<{ comments: Comment[]; hasMore: boolean; }> {
        throw new Error('Method not implemented.');
    }
    private firebaseService = inject(FirebaseService);
    private readonly COLLECTION = 'comments';

    getApprovedComments(boxerId: string): Observable<Comment[]> {
        const constraints = [
            where('isApproved', '==', true),
            where('boxerId', '==', boxerId),
            orderBy('createdAt', 'desc')
        ];

        return from(
            this.firebaseService.getCollectionData<Comment>(this.COLLECTION, constraints)
        );
    }

    submitComment(comment: CommentSubmission): Observable<string> {
        const commentData = {
            ...comment,
            isApproved: false, // Requiere moderación
            createdAt: new Date()
        };

        return from(
            this.firebaseService.addDocument(this.COLLECTION, commentData)
        );
    }
}