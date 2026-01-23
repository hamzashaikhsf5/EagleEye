import { CourseRules } from './types';

class CourseAdapterRegistry {
  private adapters: Map<string, CourseRules> = new Map();

  register(rules: CourseRules): void {
    if (this.adapters.has(rules.courseId)) {
      console.log(`[Registry] Updating adapter for course: ${rules.courseId}`);
    } else {
      console.log(`[Registry] Registering new adapter for course: ${rules.courseId}`);
    }
    this.adapters.set(rules.courseId, rules);
  }

  get(courseId: string): CourseRules | undefined {
    return this.adapters.get(courseId);
  }

  has(courseId: string): boolean {
    return this.adapters.has(courseId);
  }

  list(): string[] {
    return Array.from(this.adapters.keys());
  }

  listWithDetails(): Array<{ courseId: string; courseName: string; provider: string; version: string }> {
    return Array.from(this.adapters.values()).map(rules => ({
      courseId: rules.courseId,
      courseName: rules.courseName,
      provider: rules.provider,
      version: rules.version
    }));
  }

  getByProvider(provider: string): CourseRules[] {
    return Array.from(this.adapters.values()).filter(rules => rules.provider === provider);
  }

  unregister(courseId: string): boolean {
    return this.adapters.delete(courseId);
  }

  clear(): void {
    this.adapters.clear();
  }

  count(): number {
    return this.adapters.size;
  }

  validate(rules: CourseRules): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!rules.courseId) errors.push('Missing courseId');
    if (!rules.courseName) errors.push('Missing courseName');
    if (!rules.bookingUrl) errors.push('Missing bookingUrl');
    if (!rules.steps || rules.steps.length === 0) errors.push('No steps defined');
    if (!rules.successSignals || rules.successSignals.length === 0) {
      errors.push('No success signals defined');
    }

    for (const step of rules.steps || []) {
      if (!step.action) {
        errors.push(`Step missing action type`);
      }
      if (['click', 'fill', 'waitFor', 'select'].includes(step.action) && !step.selector) {
        errors.push(`Step "${step.action}" missing selector`);
      }
      if (step.action === 'goto' && !step.url) {
        errors.push(`Step "goto" missing url`);
      }
      if (step.action === 'fill' && !step.value) {
        errors.push(`Step "fill" missing value`);
      }
    }

    return { valid: errors.length === 0, errors };
  }
}

export const courseRegistry = new CourseAdapterRegistry();
