/**
 * Lightweight logger that respects environment.
 * In production, only warnings and errors are emitted.
 * In development, all levels are emitted.
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

function getMinLevel(): LogLevel {
  if (typeof window !== 'undefined') {
    // Client-side: use NODE_ENV injected at build time
    return process.env.NODE_ENV === 'production' ? 'warn' : 'debug';
  }
  // Server-side
  return process.env.NODE_ENV === 'production' ? 'warn' : 'debug';
}

function shouldLog(level: LogLevel): boolean {
  return LEVEL_PRIORITY[level] >= LEVEL_PRIORITY[getMinLevel()];
}

function formatPrefix(level: LogLevel, context?: string): string {
  const tag = context ? `[${context}]` : '';
  return `[${level.toUpperCase()}]${tag}`;
}

export const logger = {
  debug(message: string, context?: string, ...args: unknown[]) {
    if (shouldLog('debug')) {
      console.log(formatPrefix('debug', context), message, ...args);
    }
  },

  info(message: string, context?: string, ...args: unknown[]) {
    if (shouldLog('info')) {
      console.log(formatPrefix('info', context), message, ...args);
    }
  },

  warn(message: string, context?: string, ...args: unknown[]) {
    if (shouldLog('warn')) {
      console.warn(formatPrefix('warn', context), message, ...args);
    }
  },

  error(message: string, context?: string, ...args: unknown[]) {
    if (shouldLog('error')) {
      console.error(formatPrefix('error', context), message, ...args);
    }
  },
};
