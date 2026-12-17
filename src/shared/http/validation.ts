import { ValidationError } from '../domain/errors';

/**
 * Validation de FORME des requêtes HTTP (types, champs obligatoires).
 * Les règles MÉTIER (stock, plafonds, email valide…) restent dans les use cases.
 */

export function asObject(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new ValidationError('Le corps de la requête doit être un objet JSON');
  }
  return body as Record<string, unknown>;
}

export function requireString(source: Record<string, unknown>, field: string): string {
  const value = source[field];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ValidationError(`Le champ "${field}" est obligatoire et doit être une chaîne`);
  }
  return value;
}

export function requirePositiveInteger(source: Record<string, unknown>, field: string): number {
  const value = source[field];
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ValidationError(`Le champ "${field}" doit être un entier supérieur ou égal à 1`);
  }
  return value;
}

export function optionalQueryString(value: unknown, field: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new ValidationError(`Le paramètre "${field}" doit apparaître une seule fois`);
  }
  return value;
}
