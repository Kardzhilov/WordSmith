/**
 * Lightweight logger that strips debug/info messages in production builds.
 *
 * Uses Vite's `import.meta.env.DEV` which is `true` during dev
 * and `false` after `vite build`.
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const bindConsole = (method: 'log' | 'warn' | 'error') =>
  console[method].bind(console);

interface Logger {
  debug: (...args: unknown[]) => void;
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
  setLevel: (level: LogLevel) => void;
}

const levels: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

let currentLevel: LogLevel = import.meta.env.DEV ? 'debug' : 'warn';

const shouldLog = (level: LogLevel): boolean => levels[level] >= levels[currentLevel];

const logger: Logger = {
  debug: (...args: unknown[]) => {
    if (shouldLog('debug')) bindConsole('log')('[DEBUG]', ...args);
  },
  info: (...args: unknown[]) => {
    if (shouldLog('info')) bindConsole('log')('[INFO]', ...args);
  },
  warn: (...args: unknown[]) => {
    if (shouldLog('warn')) bindConsole('warn')('[WARN]', ...args);
  },
  error: (...args: unknown[]) => {
    if (shouldLog('error')) bindConsole('error')('[ERROR]', ...args);
  },
  setLevel: (level: LogLevel) => {
    currentLevel = level;
  },
};

export default logger;
