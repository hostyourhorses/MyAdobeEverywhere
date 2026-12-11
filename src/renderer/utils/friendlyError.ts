export type ErrorKind = 'integrity' | 'zipSlip' | 'notBackup' | 'generic';

export function errorMessageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return '';
}

/** Classifica o erro tecnico do motor para escolher a mensagem amigavel. */
export function classifyError(error: unknown): ErrorKind {
  const message = errorMessageOf(error).toLowerCase();
  if (message.includes('zip slip')) return 'zipSlip';
  if (message.includes('sha-256') || message.includes('arquivo ausente')) return 'integrity';
  if (message.includes('manifest.json') || message.includes('end of central directory')) {
    return 'notBackup';
  }
  return 'generic';
}
