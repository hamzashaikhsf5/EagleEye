export { bookTeeTime, courseRegistry } from './engine/bookingEngine';
export { parseRecorderScript, validateNoSensitiveData } from './parser/recorderParser';
export * from './engine/types';

import { courseRegistry } from './engine/bookingEngine';
import { lakeparkRules } from './adapters/lakepark.rules';

export function initializeAdapters(): void {
  console.log('[Automation] Initializing course adapters...');
  
  courseRegistry.register(lakeparkRules);
  
  // Register aliases for the same adapter (allows multiple IDs to match)
  const lakeparkAliases = ['lakepark-gc', 'lakepark-golf-course', 'lake-park-golf-course-gc'];
  for (const alias of lakeparkAliases) {
    courseRegistry.register({ ...lakeparkRules, courseId: alias });
  }
  
  console.log(`[Automation] Registered ${courseRegistry.count()} course adapters`);
  console.log('[Automation] Available courses:', courseRegistry.list());
}

export function getRegisteredCourses() {
  return courseRegistry.listWithDetails();
}
