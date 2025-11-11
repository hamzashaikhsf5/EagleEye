import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'HH:MM:ss',
      ignore: 'pid,hostname',
      singleLine: false,
    },
  },
});

export const smsLogger = logger.child({ module: 'sms' });
export const bookingLogger = logger.child({ module: 'booking' });
export const dbLogger = logger.child({ module: 'database' });
