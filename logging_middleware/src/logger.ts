import { getLoggerConfig } from './auth';
import type { Level, LogPayload, PackageName, Stack } from './types';

export const Log = async (
  stack: Stack,
  level: Level,
  packageName: PackageName,
  message: string,
) => {
  const { accessToken, baseUrl } = getLoggerConfig();

  if (!accessToken) {
    throw new Error('Logging token is not configured');
  }

  const payload: LogPayload = {
    stack,
    level,
    package: packageName,
    message,
  };

  const response = await fetch(`${baseUrl ?? 'http://20.207.122.201/evaluation-service'}/logs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || 'Logging request failed');
  }

  return response.json().catch(() => null);
};
