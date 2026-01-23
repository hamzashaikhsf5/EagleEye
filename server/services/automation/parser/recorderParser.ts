import { BookingStep, CourseRules, CourseCapabilities } from '../engine/types';

interface RecorderStep {
  type: string;
  target?: string;
  selectors?: string[][];
  value?: string;
  assertedEvents?: any[];
  url?: string;
  timeout?: number;
  key?: string;
  button?: string;
  offsetX?: number;
  offsetY?: number;
}

interface RecorderScript {
  title?: string;
  steps: RecorderStep[];
}

const SENSITIVE_PATTERNS = [
  /password/i,
  /email.*@/i,
  /\b\d{16}\b/,
  /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/,
  /\b\d{3,4}\b.*cvv/i,
  /cvv.*\b\d{3,4}\b/i,
  /\b\d{2}\/\d{2,4}\b/,
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/
];

const SENSITIVE_FIELD_PATTERNS: Record<string, string> = {
  'email': '{{USER_EMAIL}}',
  'username': '{{USER_EMAIL}}',
  'password': '{{USER_PASSWORD}}',
  'card': '{{CARD_NUMBER}}',
  'credit': '{{CARD_NUMBER}}',
  'cc-number': '{{CARD_NUMBER}}',
  'expir': '{{CARD_EXPIRY}}',
  'exp-date': '{{CARD_EXPIRY}}',
  'cvv': '{{CARD_CVV}}',
  'cvc': '{{CARD_CVV}}',
  'security-code': '{{CARD_CVV}}',
  'cardholder': '{{CARD_NAME}}',
  'card-name': '{{CARD_NAME}}',
  'zip': '{{CARD_ZIP}}',
  'postal': '{{CARD_ZIP}}'
};

function getBestSelector(selectors: string[][] | undefined): string {
  if (!selectors || selectors.length === 0) return '';
  
  for (const selectorGroup of selectors) {
    for (const selector of selectorGroup) {
      if (selector.startsWith('[data-testid=') || 
          selector.startsWith('[data-test=') ||
          selector.startsWith('[data-cy=')) {
        return selector;
      }
    }
  }
  
  for (const selectorGroup of selectors) {
    for (const selector of selectorGroup) {
      if (selector.startsWith('#') && !selector.includes(':nth-child')) {
        return selector;
      }
    }
  }
  
  for (const selectorGroup of selectors) {
    for (const selector of selectorGroup) {
      if (selector.startsWith('[name=') || selector.startsWith('[id=')) {
        return selector;
      }
    }
  }
  
  return selectors[0]?.[0] || '';
}

function sanitizeValue(value: string, selector: string): { value: string; placeholder?: string } {
  const selectorLower = selector.toLowerCase();
  
  for (const [pattern, placeholder] of Object.entries(SENSITIVE_FIELD_PATTERNS)) {
    if (selectorLower.includes(pattern)) {
      return { value: placeholder, placeholder };
    }
  }
  
  for (const pattern of SENSITIVE_PATTERNS) {
    if (pattern.test(value)) {
      if (value.includes('@')) return { value: '{{USER_EMAIL}}', placeholder: 'USER_EMAIL' };
      if (/\d{16}|\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}/.test(value)) {
        return { value: '{{CARD_NUMBER}}', placeholder: 'CARD_NUMBER' };
      }
      if (/\d{2}\/\d{2,4}/.test(value)) {
        return { value: '{{CARD_EXPIRY}}', placeholder: 'CARD_EXPIRY' };
      }
      if (/^\d{3,4}$/.test(value)) {
        return { value: '{{CARD_CVV}}', placeholder: 'CARD_CVV' };
      }
      return { value: '{{SENSITIVE_DATA}}', placeholder: 'SENSITIVE_DATA' };
    }
  }
  
  return { value };
}

function convertRecorderStep(recorderStep: RecorderStep): BookingStep | null {
  const selector = getBestSelector(recorderStep.selectors);
  
  switch (recorderStep.type) {
    case 'navigate':
      return {
        action: 'goto',
        url: recorderStep.url,
        description: 'Navigate to page'
      };

    case 'click':
      return {
        action: 'click',
        selector,
        description: `Click ${selector}`
      };

    case 'change':
      const sanitized = sanitizeValue(recorderStep.value || '', selector);
      return {
        action: 'fill',
        selector,
        value: sanitized.value,
        description: sanitized.placeholder 
          ? `Fill ${sanitized.placeholder}` 
          : `Fill field ${selector}`
      };

    case 'keyDown':
      if (recorderStep.key === 'Enter') {
        return {
          action: 'click',
          selector: selector || 'button[type="submit"]',
          description: 'Submit form (Enter key)'
        };
      }
      return null;

    case 'scroll':
      return {
        action: 'scroll',
        selector: recorderStep.target,
        description: 'Scroll to element'
      };

    case 'hover':
      return {
        action: 'hover',
        selector,
        description: `Hover over ${selector}`
      };

    case 'waitForElement':
      return {
        action: 'waitFor',
        selector,
        timeout: recorderStep.timeout || 10000,
        description: `Wait for ${selector}`
      };

    case 'setViewport':
      return null;

    default:
      console.warn(`[Parser] Unknown step type: ${recorderStep.type}`);
      return null;
  }
}

function extractRequiredVariables(steps: BookingStep[]): string[] {
  const variables = new Set<string>();
  
  for (const step of steps) {
    if (step.value) {
      const matches = step.value.match(/\{\{(\w+)\}\}/g);
      if (matches) {
        for (const match of matches) {
          variables.add(match.replace(/[{}]/g, ''));
        }
      }
    }
  }
  
  return Array.from(variables);
}

function detectCapabilities(steps: BookingStep[], url: string): Partial<CourseCapabilities> {
  const capabilities: Partial<CourseCapabilities> = {
    supportsLogin: false,
    supportsGuestCheckout: true,
    requiresPaymentUpfront: false,
    requiresCaptcha: false,
    supportsMultiplePlayers: true,
    maxPlayers: 4,
    bookingWindowDays: 7
  };
  
  for (const step of steps) {
    const stepStr = JSON.stringify(step).toLowerCase();
    
    if (stepStr.includes('login') || stepStr.includes('signin') || stepStr.includes('sign-in')) {
      capabilities.supportsLogin = true;
    }
    
    if (stepStr.includes('card') || stepStr.includes('payment') || stepStr.includes('credit')) {
      capabilities.requiresPaymentUpfront = true;
    }
    
    if (stepStr.includes('captcha') || stepStr.includes('recaptcha')) {
      capabilities.requiresCaptcha = true;
    }
  }
  
  return capabilities;
}

function extractNotes(steps: BookingStep[], originalSteps: RecorderStep[]): string[] {
  const notes: string[] = [];
  
  const brittleSelectors = steps.filter(s => 
    s.selector && (
      s.selector.includes(':nth-child') ||
      s.selector.includes(':nth-of-type') ||
      s.selector.split('>').length > 4
    )
  );
  
  if (brittleSelectors.length > 0) {
    notes.push(`WARNING: ${brittleSelectors.length} selectors may be fragile and break if page structure changes`);
  }
  
  const hasIframes = originalSteps.some(s => 
    JSON.stringify(s).toLowerCase().includes('iframe')
  );
  if (hasIframes) {
    notes.push('Page uses iframes - may need special handling');
  }
  
  return notes;
}

export function parseRecorderScript(
  scriptContent: string,
  courseId: string,
  courseName: string,
  bookingUrl: string,
  provider: string = 'unknown'
): { rules: CourseRules; warnings: string[] } {
  const warnings: string[] = [];
  
  let script: RecorderScript;
  try {
    const jsonMatch = scriptContent.match(/export\s+const\s+\w+\s*=\s*(\{[\s\S]*\})/);
    if (jsonMatch) {
      script = eval(`(${jsonMatch[1]})`);
    } else if (scriptContent.trim().startsWith('{')) {
      script = JSON.parse(scriptContent);
    } else {
      throw new Error('Could not parse script format');
    }
  } catch (error) {
    throw new Error(`Failed to parse recorder script: ${(error as Error).message}`);
  }
  
  const steps: BookingStep[] = [];
  
  for (const recorderStep of script.steps) {
    const converted = convertRecorderStep(recorderStep);
    if (converted) {
      steps.push(converted);
    }
  }
  
  if (steps.length === 0) {
    warnings.push('No valid steps extracted from recording');
  }
  
  const requiredVariables = extractRequiredVariables(steps);
  const capabilities = detectCapabilities(steps, bookingUrl);
  const notes = extractNotes(steps, script.steps);
  
  const rules: CourseRules = {
    courseId,
    courseName,
    bookingUrl,
    provider,
    capabilities: {
      supportsLogin: capabilities.supportsLogin ?? false,
      supportsGuestCheckout: capabilities.supportsGuestCheckout ?? true,
      requiresPaymentUpfront: capabilities.requiresPaymentUpfront ?? false,
      requiresCaptcha: capabilities.requiresCaptcha ?? false,
      supportsMultiplePlayers: capabilities.supportsMultiplePlayers ?? true,
      maxPlayers: capabilities.maxPlayers ?? 4,
      bookingWindowDays: capabilities.bookingWindowDays ?? 7
    },
    steps,
    successSignals: ['confirmation', 'booked', 'success', 'thank you', 'confirmed'],
    failureSignals: ['sold out', 'not available', 'error', 'failed', 'unable'],
    requiredVariables,
    notes,
    version: '1.0.0',
    lastUpdated: new Date().toISOString()
  };
  
  return { rules, warnings };
}

export function validateNoSensitiveData(rules: CourseRules): { clean: boolean; issues: string[] } {
  const issues: string[] = [];
  
  for (const step of rules.steps) {
    if (step.value && !step.value.includes('{{')) {
      for (const pattern of SENSITIVE_PATTERNS) {
        if (pattern.test(step.value)) {
          issues.push(`Step "${step.action}" contains potentially sensitive data: ${step.value.substring(0, 20)}...`);
        }
      }
    }
    
    if (step.url && step.url.includes('token=')) {
      issues.push(`URL contains token parameter`);
    }
  }
  
  return { clean: issues.length === 0, issues };
}
