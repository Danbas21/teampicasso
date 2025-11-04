// src/app/core/infrastructure/services/firebase.service.ts

import { inject, Injectable } from '@angular/core';
import { Firestore, collection, doc, getDoc, getDocs, addDoc, 
         query, where, orderBy, limit, Timestamp } from '@angular/fire/firestore';
import { Storage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  private firestore = inject(Firestore);
  private storage = inject(Storage);

  // Firestore methods
  getCollection(collectionName: string) {
    return collection(this.firestore, collectionName);
  }

  getDocument(collectionName: string, docId: string) {
    return doc(this.firestore, collectionName, docId);
  }

  async getDocumentData<T>(collectionName: string, docId: string): Promise<T | null> {
    const docRef = this.getDocument(collectionName, docId);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? docSnap.data() as T : null;
  }

  async getCollectionData<T>(collectionName: string): Promise<T[]> {
    const collectionRef = this.getCollection(collectionName);
    const querySnapshot = await getDocs(collectionRef);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
  }

  async addDocument<T>(collectionName: string, data: T): Promise<string> {
    const collectionRef = this.getCollection(collectionName);
    const docRef = await addDoc(collectionRef, {
      ...data,
      createdAt: Timestamp.now()
    });
    return docRef.id;
  }

  // Storage methods
  async uploadFile(path: string, file: File): Promise<string> {
    const storageRef = ref(this.storage, path);
    await uploadBytes(storageRef, file);
    return getDownloadURL(storageRef);
  }

  // Query builder helper
  buildQuery(collectionName: string, constraints: any[]) {
    const collectionRef = this.getCollection(collectionName);
    return query(collectionRef, ...constraints);
  }
}