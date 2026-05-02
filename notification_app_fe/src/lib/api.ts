import { API_BASE_URL } from './config';

export const EVALUATION_SERVICE_BASE_URL = API_BASE_URL;

export interface RegistrationPayload {
  email: string;
  name: string;
  mobileNo: string;
  githubUsername: string;
  rollNo: string;
  accessCode: string;
}

export interface AuthPayload {
  email: string;
  name: string;
  rollNo: string;
  accessCode: string;
  clientID: string;
  clientSecret: string;
}

export interface RegistrationResponse {
  email: string;
  name: string;
  rollNo: string;
  accessCode: string;
  clientID: string;
  clientSecret: string;
}

export interface AuthResponse {
  token_type: 'Bearer';
  access_token: string;
  expires_in: number;
}

export interface NotificationApiItem {
  ID: string;
  Type: string;
  Message: string;
  Timestamp: string;
}

export interface NotificationQuery {
  limit?: number;
  page?: number;
  notification_type?: string;
}

export interface NotificationResponse {
  notifications: NotificationApiItem[];
}

const requestJson = async <T>(path: string, body: unknown): Promise<T> => {
  const response = await fetch(`${EVALUATION_SERVICE_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(responseText || 'Request failed');
  }

  return JSON.parse(responseText) as T;
};

export const registerWithService = (payload: RegistrationPayload) => requestJson<RegistrationResponse>('/register', payload);

export const authenticateWithService = (payload: AuthPayload) => requestJson<AuthResponse>('/auth', payload);

export const fetchNotifications = async (accessToken: string, query: NotificationQuery = {}) => {
  const searchParams = new URLSearchParams();

  if (query.limit) {
    searchParams.set('limit', String(query.limit));
  }

  if (query.page) {
    searchParams.set('page', String(query.page));
  }

  if (query.notification_type && query.notification_type !== 'All') {
    searchParams.set('notification_type', query.notification_type);
  }

  const response = await fetch(`${EVALUATION_SERVICE_BASE_URL}/notifications${searchParams.toString() ? `?${searchParams.toString()}` : ''}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(responseText || 'Notification request failed');
  }

  return JSON.parse(responseText) as NotificationResponse;
};
