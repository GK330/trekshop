import type { ErrorRequestHandler } from 'express';
import { AppError, type ErrorKind } from '../domain/errors';

const STATUS_BY_KIND: Record<ErrorKind, number> = {
  validation: 400,
  not_found: 404,
  business_rule: 422,
  payment_refused: 402,
};

/**
 * Traduit les erreurs levées par les use cases en réponses HTTP.
 * Format unique : { "error": { "code": "...", "message": "..." } }
 */
export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(STATUS_BY_KIND[err.kind]).json({ error: { code: err.code, message: err.message } });
    return;
  }
  if (isJsonSyntaxError(err)) {
    res
      .status(400)
      .json({ error: { code: 'VALIDATION_ERROR', message: 'Corps de requête JSON invalide' } });
    return;
  }
  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Erreur interne' } });
};

function isJsonSyntaxError(err: unknown): boolean {
  return err instanceof SyntaxError && 'status' in err && err.status === 400;
}
