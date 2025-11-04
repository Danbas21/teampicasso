/**
 * HTML Sanitizer Utility
 * 
 * Sanitizes user input to prevent XSS attacks and malicious content.
 * Removes HTML tags, scripts, and dangerous content while preserving safe text.
 */

/**
 * Sanitization configuration
 */
export const SANITIZATION_CONFIG = {
    // Characters to escape
    HTML_ESCAPE_MAP: {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#x27;',
      '/': '&#x2F;'
    } as const,
  
    // Patterns to remove
    DANGEROUS_PATTERNS: [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi, // Event handlers like onclick=
      /<embed/gi,
      /<object/gi,
      /<applet/gi
    ] as const,
  
    // Maximum length after sanitization
    MAX_SANITIZED_LENGTH: 1000
  } as const;
  
  /**
   * Sanitize HTML content for safe display
   * Removes all HTML tags and dangerous patterns
   */
  export function sanitizeHtml(input: string): string {
    if (!input) {
      return '';
    }
  
    let sanitized = input;
  
    // 1. Remove dangerous patterns (scripts, iframes, etc.)
    for (const pattern of SANITIZATION_CONFIG.DANGEROUS_PATTERNS) {
      sanitized = sanitized.replace(pattern, '');
    }
  
    // 2. Strip all HTML tags
    sanitized = stripHtmlTags(sanitized);
  
    // 3. Escape HTML entities
    sanitized = escapeHtml(sanitized);
  
    // 4. Normalize whitespace
    sanitized = normalizeWhitespace(sanitized);
  
    // 5. Trim to max length
    if (sanitized.length > SANITIZATION_CONFIG.MAX_SANITIZED_LENGTH) {
      sanitized = sanitized.substring(0, SANITIZATION_CONFIG.MAX_SANITIZED_LENGTH) + '...';
    }
  
    return sanitized.trim();
  }
  
  /**
   * Escape HTML special characters
   */
  export function escapeHtml(text: string): string {
    const map = SANITIZATION_CONFIG.HTML_ESCAPE_MAP;
    return text.replace(/[&<>"'\/]/g, char => map[char as keyof typeof map]);
  }
  
  /**
   * Strip all HTML tags from text
   */
  export function stripHtmlTags(html: string): string {
    // Create a temporary element to leverage browser's HTML parsing
    if (typeof document !== 'undefined') {
      const temp = document.createElement('div');
      temp.innerHTML = html;
      return temp.textContent || temp.innerText || '';
    }
    
    // Fallback for non-browser environments (SSR)
    return html.replace(/<[^>]*>/g, '');
  }
  
  /**
   * Normalize whitespace (collapse multiple spaces, remove excessive newlines)
   */
  export function normalizeWhitespace(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Collapse multiple spaces
      .replace(/\n{3,}/g, '\n\n') // Max 2 consecutive newlines
      .trim();
  }
  
  /**
   * Sanitize name field (more restrictive)
   * Only allows letters, spaces, hyphens, apostrophes, and accents
   */
  export function sanitizeName(name: string): string {
    if (!name) {
      return '';
    }
  
    // Remove any HTML
    let sanitized = stripHtmlTags(name);
  
    // Remove anything that's not letters, spaces, hyphens, apostrophes, or accents
    sanitized = sanitized.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]/g, '');
  
    // Normalize whitespace
    sanitized = normalizeWhitespace(sanitized);
  
    // Trim and limit length
    return sanitized.trim().substring(0, 50);
  }
  
  /**
   * Sanitize message field
   * Allows more characters but still prevents XSS
   */
  export function sanitizeMessage(message: string): string {
    if (!message) {
      return '';
    }
  
    // Use full HTML sanitization
    return sanitizeHtml(message);
  }
  
  /**
   * Remove potential SQL injection patterns (defense in depth)
   * Even though we use Firestore (NoSQL), this adds an extra layer
   */
  export function removeSqlInjectionPatterns(text: string): string {
    const sqlPatterns = [
      /('|(\\')|(--)|(%27)|(%23)|(%3D)|(%2F)|(%2A)|(\*)|(\|))/gi,
      /(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE)/gi,
      /(UNION|JOIN|WHERE|OR|AND|HAVING)/gi
    ];
  
    let cleaned = text;
    for (const pattern of sqlPatterns) {
      cleaned = cleaned.replace(pattern, '');
    }
  
    return cleaned;
  }
  
  /**
   * Comprehensive sanitization for comment submission
   * Combines all sanitization methods
   */
  export interface SanitizedComment {
    name: string;
    message: string;
    wasModified: boolean;
  }
  
  export function sanitizeCommentInput(
    name: string,
    message: string
  ): SanitizedComment {
    const originalName = name;
    const originalMessage = message;
  
    // Sanitize both fields
    const sanitizedName = sanitizeName(name);
    const sanitizedMessage = sanitizeMessage(message);
  
    // Check if content was modified
    const wasModified = 
      sanitizedName !== originalName.trim() || 
      sanitizedMessage !== originalMessage.trim();
  
    return {
      name: sanitizedName,
      message: sanitizedMessage,
      wasModified
    };
  }
  
  /**
   * Check if text contains potentially malicious content
   */
  export function containsMaliciousContent(text: string): boolean {
    const lowerText = text.toLowerCase();
  
    // Check for script tags
    if (/<script/i.test(text)) {
      return true;
    }
  
    // Check for javascript protocol
    if (/javascript:/i.test(text)) {
      return true;
    }
  
    // Check for event handlers
    if (/on\w+\s*=/i.test(text)) {
      return true;
    }
  
    // Check for iframe/embed
    if (/<(iframe|embed|object|applet)/i.test(text)) {
      return true;
    }
  
    return false;
  }
  
  /**
   * Validate sanitized output
   * Returns true if sanitization was successful and safe
   */
  export function validateSanitizedOutput(sanitized: string): boolean {
    // Should not be empty
    if (!sanitized || sanitized.trim().length === 0) {
      return false;
    }
  
    // Should not contain HTML tags
    if (/<[^>]+>/g.test(sanitized)) {
      return false;
    }
  
    // Should not contain malicious content
    if (containsMaliciousContent(sanitized)) {
      return false;
    }
  
    return true;
  }