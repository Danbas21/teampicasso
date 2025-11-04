/**
 * Comment Validators
 * 
 * Custom validators for comment form fields.
 * Validates name length, message content, and prevents spam patterns.
 */

import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validation configuration constants
 */
export const VALIDATION_RULES = {
  NAME: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 50,
    PATTERN: /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/ // Letters, accents, spaces, hyphens, apostrophes
  },
  MESSAGE: {
    MIN_LENGTH: 10,
    MAX_LENGTH: 500,
    MIN_WORDS: 3
  },
  SPAM: {
    MAX_URLS: 0, // No URLs allowed
    MAX_REPEATED_CHARS: 5,
    FORBIDDEN_PATTERNS: [
      /viagra|cialis|casino|poker|lottery/gi,
      /(https?:\/\/|www\.)/gi, // URLs
      /\b\d{10,}\b/g // Long number sequences
    ]
  }
} as const;

/**
 * Error messages for validators
 */
export const VALIDATION_MESSAGES = {
  NAME: {
    required: 'El nombre es requerido',
    minlength: `El nombre debe tener al menos ${VALIDATION_RULES.NAME.MIN_LENGTH} caracteres`,
    maxlength: `El nombre no puede exceder ${VALIDATION_RULES.NAME.MAX_LENGTH} caracteres`,
    pattern: 'El nombre solo puede contener letras, espacios, guiones y apóstrofes',
    invalidCharacters: 'El nombre contiene caracteres no permitidos'
  },
  MESSAGE: {
    required: 'El mensaje es requerido',
    minlength: `El mensaje debe tener al menos ${VALIDATION_RULES.MESSAGE.MIN_LENGTH} caracteres`,
    maxlength: `El mensaje no puede exceder ${VALIDATION_RULES.MESSAGE.MAX_LENGTH} caracteres`,
    minWords: `El mensaje debe contener al menos ${VALIDATION_RULES.MESSAGE.MIN_WORDS} palabras`,
    spam: 'El mensaje contiene contenido no permitido',
    urls: 'No se permiten enlaces en los mensajes'
  }
} as const;

/**
 * Validator: Name field requirements
 */
export function nameValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string;

    if (!value) {
      return null; // Let 'required' validator handle empty values
    }

    // Check length
    if (value.length < VALIDATION_RULES.NAME.MIN_LENGTH) {
      return { minlength: { requiredLength: VALIDATION_RULES.NAME.MIN_LENGTH, actualLength: value.length } };
    }

    if (value.length > VALIDATION_RULES.NAME.MAX_LENGTH) {
      return { maxlength: { requiredLength: VALIDATION_RULES.NAME.MAX_LENGTH, actualLength: value.length } };
    }

    // Check pattern (letters, accents, spaces, basic punctuation)
    if (!VALIDATION_RULES.NAME.PATTERN.test(value)) {
      return { pattern: { requiredPattern: VALIDATION_RULES.NAME.PATTERN.source, actualValue: value } };
    }

    // Check for excessive spaces
    if (/\s{3,}/.test(value)) {
      return { invalidCharacters: { reason: 'Demasiados espacios consecutivos' } };
    }

    // Trim and check if empty
    if (value.trim().length === 0) {
      return { invalidCharacters: { reason: 'El nombre no puede estar vacío' } };
    }

    return null;
  };
}

/**
 * Validator: Message field requirements
 */
export function messageValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string;

    if (!value) {
      return null; // Let 'required' validator handle empty values
    }

    const trimmedValue = value.trim();

    // Check length
    if (trimmedValue.length < VALIDATION_RULES.MESSAGE.MIN_LENGTH) {
      return { 
        minlength: { 
          requiredLength: VALIDATION_RULES.MESSAGE.MIN_LENGTH, 
          actualLength: trimmedValue.length 
        } 
      };
    }

    if (trimmedValue.length > VALIDATION_RULES.MESSAGE.MAX_LENGTH) {
      return { 
        maxlength: { 
          requiredLength: VALIDATION_RULES.MESSAGE.MAX_LENGTH, 
          actualLength: trimmedValue.length 
        } 
      };
    }

    // Check minimum word count
    const words = trimmedValue.split(/\s+/).filter(word => word.length > 0);
    if (words.length < VALIDATION_RULES.MESSAGE.MIN_WORDS) {
      return { 
        minWords: { 
          requiredWords: VALIDATION_RULES.MESSAGE.MIN_WORDS, 
          actualWords: words.length 
        } 
      };
    }

    // Check for spam patterns
    const spamCheck = detectSpam(trimmedValue);
    if (spamCheck.isSpam) {
      return { spam: { reason: spamCheck.reason } };
    }

    return null;
  };
}

/**
 * Validator: No URLs allowed
 */
export function noUrlsValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string;

    if (!value) {
      return null;
    }

    // Check for URL patterns
    const urlPattern = /(https?:\/\/|www\.|[a-zA-Z0-9-]+\.(com|net|org|io|mx|es))/gi;
    if (urlPattern.test(value)) {
      return { urls: true };
    }

    return null;
  };
}

/**
 * Validator: Detect repeated characters (spam indicator)
 */
export function noExcessiveRepetitionValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string;

    if (!value) {
      return null;
    }

    // Check for repeated characters
    const maxRepeated = VALIDATION_RULES.SPAM.MAX_REPEATED_CHARS;
    const pattern = new RegExp(`(.)\\1{${maxRepeated},}`, 'gi');
    
    if (pattern.test(value)) {
      return { 
        excessiveRepetition: { 
          maxAllowed: maxRepeated,
          message: 'Demasiados caracteres repetidos'
        } 
      };
    }

    return null;
  };
}

/**
 * Spam detection helper function
 */
interface SpamCheckResult {
  isSpam: boolean;
  reason?: string;
}

export function detectSpam(text: string): SpamCheckResult {
  const lowerText = text.toLowerCase();

  // Check forbidden patterns
  for (const pattern of VALIDATION_RULES.SPAM.FORBIDDEN_PATTERNS) {
    if (pattern.test(text)) {
      return { 
        isSpam: true, 
        reason: 'Contiene palabras o patrones no permitidos' 
      };
    }
  }

  // Check for excessive capitalization (>70% uppercase)
  const uppercaseRatio = (text.match(/[A-Z]/g) || []).length / text.length;
  if (uppercaseRatio > 0.7 && text.length > 20) {
    return { 
      isSpam: true, 
      reason: 'Demasiadas mayúsculas (posible spam)' 
    };
  }

  // Check for excessive punctuation (>20% of text)
  const punctuationRatio = (text.match(/[!?.,;:]/g) || []).length / text.length;
  if (punctuationRatio > 0.2) {
    return { 
      isSpam: true, 
      reason: 'Demasiados signos de puntuación' 
    };
  }

  // Check for excessive emojis (>30% of text)
  const emojiPattern = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;
  const emojiCount = (text.match(emojiPattern) || []).length;
  const emojiRatio = emojiCount / Math.max(text.length / 2, 1);
  if (emojiRatio > 0.3) {
    return { 
      isSpam: true, 
      reason: 'Demasiados emojis' 
    };
  }

  return { isSpam: false };
}

/**
 * Get error message for form control
 */
export function getValidationErrorMessage(
  controlName: string,
  errors: ValidationErrors | null
): string | null {
  if (!errors) {
    return null;
  }

  const messages = controlName === 'name' ? VALIDATION_MESSAGES.NAME : VALIDATION_MESSAGES.MESSAGE;

  // Check each possible error
  if (errors['required']) {
    return messages.required;
  }

  if (errors['minlength']) {
    return messages.minlength;
  }

  if (errors['maxlength']) {
    return messages.maxlength;
  }

//   if (errors['pattern']) {
//     return messages.pattern || 'Formato inválido';
//   }

  if (errors['minWords']) {
    return (messages as any).minWords || 'Mensaje muy corto';
  }

  if (errors['spam']) {
    return (messages as any).spam || 'Contenido no permitido';
  }

  if (errors['urls']) {
    return (messages as any).urls || 'No se permiten enlaces';
  }

  if (errors['invalidCharacters']) {
    return errors['invalidCharacters'].reason || 'Caracteres inválidos';
  }

  if (errors['excessiveRepetition']) {
    return errors['excessiveRepetition'].message || 'Demasiados caracteres repetidos';
  }

  return 'Campo inválido';
}