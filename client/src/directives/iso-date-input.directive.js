import { formatIsoDate } from '../data/seed-data.js';

export function parseIsoToLocalDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day);
}

/**
 * Bridges AngularJS <input type="date"> Date model expectations with
 * YYYY-MM-DD string values used across the restaurant state store.
 */
export function isoDateInputDirective() {
  return {
    restrict: 'A',
    require: 'ngModel',
    link(scope, element, attrs, ngModel) {
      ngModel.$formatters.push((modelValue) => parseIsoToLocalDate(modelValue));
      ngModel.$parsers.push((viewValue) => {
        if (!viewValue) return '';
        return viewValue instanceof Date ? formatIsoDate(viewValue) : String(viewValue);
      });
    }
  };
}
