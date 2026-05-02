import type { LoggerConfig } from './types';

const storageKey = 'notification_workspace_logger_token';

let currentConfig: LoggerConfig = {
  baseUrl: 'http://20.207.122.201/evaluation-service',
};

export const setLoggerConfig = (config: LoggerConfig) => {
  currentConfig = {
    ...currentConfig,
    ...config,
  };
};

export const getLoggerConfig = () => currentConfig;

export const setLoggerAccessToken = (accessToken: string) => {
  currentConfig = {
    ...currentConfig,
    accessToken,
  };

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(storageKey, accessToken);
  }
};

export const hydrateLoggerAccessToken = () => {
  if (typeof window === 'undefined') {
    return;
  }

  const persistedToken = window.localStorage.getItem(storageKey);

  if (persistedToken) {
    currentConfig = {
      ...currentConfig,
      accessToken: persistedToken,
    };
  }
};

export const clearLoggerAccessToken = () => {
  currentConfig = {
    ...currentConfig,
    accessToken: undefined,
  };

  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(storageKey);
  }
};
