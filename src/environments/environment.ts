// ========================================
// ENVIRONMENT CONFIGURATION - DEVELOPMENT
// ========================================

export const environment = {
    production: false,
    
    // Firebase Configuration
    // TODO: Reemplazar con tus credenciales de Firebase
    firebase: {
        apiKey: "AIzaSyCELOnvxlW-613ZLb5CTiDF94tyzVvgF0I",
        authDomain: "team-picasso-ss.firebaseapp.com",
        projectId: "team-picasso-ss",
        storageBucket: "team-picasso-ss.firebasestorage.app",
        messagingSenderId: "577316867535",
        appId: "1:577316867535:web:3896a4c1bcad82cafd96ba",
        measurementId: "G-6K545PRSBH"
    },
  
    // Boxer Configuration
    primaryBoxerId: 'rey-david-picasso',
  
    // API Endpoints (si usas Cloud Functions en el futuro)
    apiUrl: 'http://localhost:5001',
  
    // Feature Flags
    features: {
      commentsEnabled: true,
      moderationRequired: false, // true = comentarios requieren aprobación
      analyticsEnabled: false
    }
  };
  