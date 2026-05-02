import { ACCESS_TOKEN } from './config';

const tokenKey = 'notification_workspace_access_token';

if (ACCESS_TOKEN && typeof window !== 'undefined') {
  window.localStorage.setItem(tokenKey, ACCESS_TOKEN);
}

export const saveAccessToken = (accessToken: string) => {
  window.localStorage.setItem(tokenKey, accessToken);
};

export const loadAccessToken = () => window.localStorage.getItem(tokenKey) ?? '';

export const clearAccessToken = () => window.localStorage.removeItem(tokenKey);
