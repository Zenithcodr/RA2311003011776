import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded';
import NorthRoundedIcon from '@mui/icons-material/NorthRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import {
  Alert,
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  FormControl,
  MenuItem,
  Pagination,
  Select,
  SelectChangeEvent,
  Stack,
  Tab,
  Tabs,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';
import { authenticateWithService, fetchNotifications, registerWithService, type NotificationApiItem } from './lib/api';
import { clearAccessToken, saveAccessToken } from './lib/session';
import { Log, hydrateLoggerAccessToken, setLoggerAccessToken, setLoggerConfig } from './lib/logger';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://20.207.122.201/evaluation-service';
const ENV_ACCESS_TOKEN = import.meta.env.VITE_ACCESS_TOKEN || '';

type NotificationTypeFilter = 'All' | 'Placement' | 'Result' | 'Event';
type ViewMode = 'all' | 'priority';

interface DisplayNotification extends NotificationApiItem {
  viewed: boolean;
  priorityScore: number;
}

const typeWeight: Record<string, number> = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

const emptyCredentials = {
  email: 'your.college.email@example.edu',
  name: 'Your Name',
  mobileNo: '9000000000',
  githubUsername: 'your-github-username',
  rollNo: 'YOUR_ROLL_NUMBER',
  accessCode: 'YOUR_ACCESS_CODE',
};

const compareNotifications = (left: DisplayNotification, right: DisplayNotification) => {
  if (left.priorityScore !== right.priorityScore) {
    return right.priorityScore - left.priorityScore;
  }

  return new Date(right.Timestamp).getTime() - new Date(left.Timestamp).getTime();
};

const buildDisplayNotification = (item: NotificationApiItem, viewed = false): DisplayNotification => ({
  ...item,
  viewed,
  priorityScore: typeWeight[item.Type] ?? 0,
});

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [registration, setRegistration] = useState(emptyCredentials);
  const [authentication, setAuthentication] = useState({
    email: 'your.college.email@example.edu',
    name: 'Your Name',
    rollNo: 'YOUR_ROLL_NUMBER',
    accessCode: 'YOUR_ACCESS_CODE',
    clientID: '',
    clientSecret: '',
  });
  const [clientID, setClientID] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [accessToken, setAccessToken] = useState<string>(() => {
    return window.localStorage.getItem('access_token') || ENV_ACCESS_TOKEN;
  });
  const showAuthPanel = !accessToken;
  const [message, setMessage] = useState('Register once, authenticate, then load notifications.');
  const [loadingAction, setLoadingAction] = useState<'register' | 'auth' | 'notifications' | 'priority' | null>(null);
  const [notificationFilter, setNotificationFilter] = useState<NotificationTypeFilter>('All');
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);
  const [priorityTopN, setPriorityTopN] = useState(10);
  const [notifications, setNotifications] = useState<DisplayNotification[]>([]);

  useEffect(() => {
    hydrateLoggerAccessToken();
  }, []);

  useEffect(() => {
    setLoggerConfig({ accessToken: accessToken || undefined, baseUrl: API_BASE_URL });

    if (accessToken) {
      setLoggerAccessToken(accessToken);
      void Log('frontend', 'info', 'page', 'Notification dashboard loaded').catch(() => undefined);
    }
  }, [accessToken]);

  const sortedNotifications = useMemo(() => [...notifications].sort(compareNotifications), [notifications]);

  const filteredNotifications = useMemo(() => {
    return notificationFilter === 'All' ? notifications : notifications.filter((item) => item.Type === notificationFilter);
  }, [notificationFilter, notifications]);

  const currentPageNotifications = useMemo(() => {
    const startIndex = (page - 1) * limit;
    return filteredNotifications.slice(startIndex, startIndex + limit);
  }, [filteredNotifications, limit, page]);

  const totalFilteredPages = useMemo(() => Math.max(1, Math.ceil(filteredNotifications.length / limit)), [filteredNotifications.length, limit]);
  const topNotifications = useMemo(() => sortedNotifications.slice(0, priorityTopN), [priorityTopN, sortedNotifications]);
  const stage1Output = useMemo(() => sortedNotifications.slice(0, 10), [sortedNotifications]);

  const loadProtectedNotifications = async (mode: ViewMode = viewMode, tokenOverride?: string) => {
    const token = tokenOverride || accessToken;

    if (!token) {
      setMessage('Authenticate first so the protected notifications endpoint can be called.');
      return;
    }

    setLoadingAction(mode === 'priority' ? 'priority' : 'notifications');

    try {
      const response = await fetchNotifications(token, {
        limit: mode === 'priority' ? Math.max(priorityTopN, 10) : limit,
        page,
        notification_type: notificationFilter,
      });

      const mappedNotifications = response.notifications.map((item) => buildDisplayNotification(item));
      setNotifications(mappedNotifications);
      setMessage('Notifications loaded successfully.');
      void Log('frontend', 'debug', 'api', `Loaded ${mappedNotifications.length} notifications from the protected API`).catch(() => undefined);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Notification fetch failed';
      setMessage(errorMessage);
      void Log('frontend', 'error', 'api', `Failed to fetch notifications: ${errorMessage}`).catch(() => undefined);
    } finally {
      setLoadingAction(null);
    }
  };

  useEffect(() => {
    if (!accessToken) {
      setMessage('Authenticate first so the protected notifications endpoint can be called.');
      return;
    }

    void loadProtectedNotifications(viewMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, notificationFilter, limit, page, priorityTopN, viewMode]);

  const registerHandler = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoadingAction('register');

    try {
      const response = await registerWithService(registration);
      setClientID(response.clientID);
      setClientSecret(response.clientSecret);
      setAuthentication((currentValue) => ({
        ...currentValue,
        clientID: response.clientID,
        clientSecret: response.clientSecret,
      }));
      setMessage('Registration completed. Save the returned client credentials privately.');
      void Log('frontend', 'info', 'api', 'Registration completed successfully').catch(() => undefined);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Registration failed';
      setMessage(errorMessage);
      void Log('frontend', 'error', 'api', `Registration failed: ${errorMessage}`).catch(() => undefined);
    } finally {
      setLoadingAction(null);
    }
  };

  const authHandler = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoadingAction('auth');

    try {
      const response = await authenticateWithService(authentication);
      setAccessToken(response.access_token);
      saveAccessToken(response.access_token);
      window.localStorage.setItem('access_token', response.access_token);
      setLoggerAccessToken(response.access_token);
      setMessage('Access token retrieved successfully.');
      void loadProtectedNotifications(viewMode, response.access_token);
      void Log('frontend', 'info', 'auth', 'Authentication succeeded').catch(() => undefined);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
      setMessage(errorMessage);
      void Log('frontend', 'error', 'auth', `Authentication failed: ${errorMessage}`).catch(() => undefined);
    } finally {
      setLoadingAction(null);
    }
  };

  const markViewed = async (id: string) => {
    setNotifications((currentValue) => currentValue.map((item) => (item.ID === id ? { ...item, viewed: true } : item)));

    try {
      await Log('frontend', 'info', 'state', `Notification ${id} marked as viewed`);
    } catch {
      setMessage('Logging requires a valid bearer token.');
    }
  };

  const clearSession = () => {
    clearAccessToken();
    window.localStorage.removeItem('access_token');
    setAccessToken('');
    setClientID('');
    setClientSecret('');
    setAuthentication((currentValue) => ({
      ...currentValue,
      clientID: '',
      clientSecret: '',
    }));
    setMessage('Local session cleared.');
  };

  const selectView = (nextView: ViewMode) => {
    setViewMode(nextView);
    setPage(1);
    void loadProtectedNotifications(nextView);
  };

  const limitOptions = [10, 15, 20];
  const notificationTypes: NotificationTypeFilter[] = ['All', 'Placement', 'Result', 'Event'];

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f4f1ea' }}>
      <AppBar position="sticky" elevation={0} color="transparent" sx={{ borderBottom: '1px solid rgba(19, 34, 56, 0.08)', backdropFilter: 'blur(14px)' }}>
        <Toolbar sx={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Typography variant="h6">Notification Workspace</Typography>
          <Tabs value={viewMode} onChange={(_, value) => selectView(value)} textColor="primary" indicatorColor="primary">
            <Tab value="all" label="All Notifications" />
            <Tab value="priority" label="Priority Inbox" />
          </Tabs>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Alert severity="info">{message}</Alert>

          <Box
            sx={{
              display: 'grid',
              gap: 3,
              gridTemplateColumns: {
                xs: '1fr',
                lg: showAuthPanel ? 'minmax(0, 0.42fr) minmax(0, 0.58fr)' : '1fr',
              },
            }}
          >
            {showAuthPanel ? (
              <Box>
                <Stack spacing={3}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Registration</Typography>
                      <Box component="form" onSubmit={registerHandler} sx={{ display: 'grid', gap: 2 }}>
                        <TextField label="Email" value={registration.email} onChange={(event) => setRegistration({ ...registration, email: event.target.value })} fullWidth />
                        <TextField label="Name" value={registration.name} onChange={(event) => setRegistration({ ...registration, name: event.target.value })} fullWidth />
                        <TextField label="Mobile number" value={registration.mobileNo} onChange={(event) => setRegistration({ ...registration, mobileNo: event.target.value })} fullWidth />
                        <TextField label="GitHub username" value={registration.githubUsername} onChange={(event) => setRegistration({ ...registration, githubUsername: event.target.value })} fullWidth />
                        <TextField label="Roll number" value={registration.rollNo} onChange={(event) => setRegistration({ ...registration, rollNo: event.target.value })} fullWidth />
                        <TextField label="Access code" value={registration.accessCode} onChange={(event) => setRegistration({ ...registration, accessCode: event.target.value })} fullWidth />
                        <Button type="submit" variant="contained" disabled={loadingAction === 'register'}>
                          {loadingAction === 'register' ? 'Registering...' : 'Register'}
                        </Button>
                      </Box>
                      <Stack spacing={1.5} sx={{ mt: 2 }}>
                        <Typography variant="body2" color="text.secondary">clientID</Typography>
                        <Typography sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>{clientID || 'Save it after registration'}</Typography>
                        <Typography variant="body2" color="text.secondary">clientSecret</Typography>
                        <Typography sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>{clientSecret || 'Save it after registration'}</Typography>
                      </Stack>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Authentication</Typography>
                      <Box component="form" onSubmit={authHandler} sx={{ display: 'grid', gap: 2 }}>
                        <TextField label="Email" value={authentication.email} onChange={(event) => setAuthentication({ ...authentication, email: event.target.value })} fullWidth />
                        <TextField label="Name" value={authentication.name} onChange={(event) => setAuthentication({ ...authentication, name: event.target.value })} fullWidth />
                        <TextField label="Roll number" value={authentication.rollNo} onChange={(event) => setAuthentication({ ...authentication, rollNo: event.target.value })} fullWidth />
                        <TextField label="Access code" value={authentication.accessCode} onChange={(event) => setAuthentication({ ...authentication, accessCode: event.target.value })} fullWidth />
                        <TextField label="Client ID" value={authentication.clientID} onChange={(event) => setAuthentication({ ...authentication, clientID: event.target.value })} fullWidth />
                        <TextField label="Client Secret" value={authentication.clientSecret} onChange={(event) => setAuthentication({ ...authentication, clientSecret: event.target.value })} fullWidth />
                        <Button type="submit" variant="contained" disabled={loadingAction === 'auth'}>
                          {loadingAction === 'auth' ? 'Authenticating...' : 'Get token'}
                        </Button>
                      </Box>
                      <Stack spacing={1.5} sx={{ mt: 2 }}>
                        <Typography variant="body2" color="text.secondary">access_token</Typography>
                        <Typography sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>{accessToken || 'Set VITE_ACCESS_TOKEN or authenticate first'}</Typography>
                        <Button variant="outlined" onClick={clearSession}>Clear session</Button>
                      </Stack>
                    </CardContent>
                  </Card>
                </Stack>
              </Box>
            ) : null}

            <Box>
              <Stack spacing={3}>
                {viewMode === 'all' ? (
                  <Stack spacing={3}>
                    <Card>
                      <CardContent>
                        <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center" justifyContent="space-between">
                          <Typography variant="h6">All Notifications</Typography>
                          <Stack direction="row" spacing={2} flexWrap="wrap">
                            <FormControl size="small" sx={{ minWidth: 140 }}>
                              <Select value={notificationFilter} onChange={(event: SelectChangeEvent) => setNotificationFilter(event.target.value as NotificationTypeFilter)}>
                                {notificationTypes.map((type) => (
                                  <MenuItem key={type} value={type}>{type}</MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                            <FormControl size="small" sx={{ minWidth: 120 }}>
                              <Select value={String(limit)} onChange={(event: SelectChangeEvent) => setLimit(Number(event.target.value))}>
                                {limitOptions.map((option) => (
                                  <MenuItem key={option} value={option}>{option}</MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                          </Stack>
                        </Stack>
                      </CardContent>
                    </Card>

                    <Stack spacing={2}>
                      {currentPageNotifications.map((item) => (
                        <Card key={item.ID} sx={{ borderLeft: item.Type === 'Placement' ? '4px solid #1f5f8b' : item.Type === 'Result' ? '4px solid #d97b2d' : '4px solid #94a3b8' }}>
                          <CardContent>
                            <Stack spacing={1.5}>
                              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                                <Chip size="small" label={item.Type} />
                                <Chip size="small" color={item.viewed ? 'default' : 'secondary'} label={item.viewed ? 'Viewed' : 'New'} />
                              </Stack>
                              <Typography variant="subtitle1" fontWeight={700}>{item.Message}</Typography>
                              <Typography variant="body2" color="text.secondary">{item.Timestamp}</Typography>
                              <Stack direction="row" justifyContent="space-between" alignItems="center">
                                <Typography variant="caption" color="text.secondary">Priority score: {item.priorityScore}</Typography>
                                <Button startIcon={<VisibilityRoundedIcon />} variant="outlined" onClick={() => void markViewed(item.ID)}>
                                  Mark as viewed
                                </Button>
                              </Stack>
                            </Stack>
                          </CardContent>
                        </Card>
                      ))}
                    </Stack>

                    <Stack alignItems="center">
                      <Pagination count={totalFilteredPages} page={page} onChange={(_, nextPage) => setPage(nextPage)} color="primary" />
                    </Stack>
                  </Stack>
                ) : (
                  <Stack spacing={3}>
                    <Card>
                      <CardContent>
                        <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center" justifyContent="space-between">
                          <Typography variant="h6">Priority Inbox</Typography>
                          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
                            <NorthRoundedIcon color="primary" />
                            <FormControl size="small" sx={{ minWidth: 120 }}>
                              <Select value={String(priorityTopN)} onChange={(event: SelectChangeEvent) => setPriorityTopN(Number(event.target.value))}>
                                {[5, 10, 15, 20].map((option) => (
                                  <MenuItem key={option} value={option}>{option}</MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                          </Stack>
                        </Stack>
                      </CardContent>
                    </Card>

                    <Stack spacing={2}>
                      {topNotifications.map((item, index) => (
                        <Card key={item.ID}>
                          <CardContent>
                            <Stack spacing={1.5}>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Chip color="primary" size="small" label={`#${index + 1}`} />
                                <Chip size="small" label={item.Type} />
                                {!item.viewed ? <Chip color="secondary" size="small" label="Unread" /> : null}
                              </Stack>
                              <Typography variant="subtitle1" fontWeight={700}>{item.Message}</Typography>
                              <Typography variant="body2" color="text.secondary">{item.Timestamp}</Typography>
                              <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                                <Typography variant="caption" color="text.secondary">Top N priority maintenance keeps only the most important items visible.</Typography>
                                <Button startIcon={<VisibilityRoundedIcon />} variant="outlined" onClick={() => void markViewed(item.ID)}>
                                  Mark as viewed
                                </Button>
                              </Stack>
                            </Stack>
                          </CardContent>
                        </Card>
                      ))}
                    </Stack>
                  </Stack>
                )}

                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Stage 1 output</Typography>
                    <Typography variant="body2" color="text.secondary" paragraph>
                      Top 10 priority notifications sorted by Placement &gt; Result &gt; Event, then newer timestamps first.
                    </Typography>
                    <Stack spacing={1}>
                      {stage1Output.map((item, index) => (
                        <Chip
                          key={item.ID}
                          color="primary"
                          variant="outlined"
                          label={`${index + 1}. ${item.Type} - ${item.Message} (${item.Timestamp})`}
                        />
                      ))}
                    </Stack>
                  </CardContent>
                </Card>
              </Stack>
            </Box>
          </Box>

          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>API and logging notes</Typography>
              <Stack spacing={1}>
                <Typography variant="body2">Base URL: {API_BASE_URL}</Typography>
                <Typography variant="body2">Protected requests: GET /notifications and POST /logs</Typography>
                <Typography variant="body2">Logging middleware is called on load, API success, API failure, and view changes.</Typography>
                <Typography variant="body2">Browser console logging is not used.</Typography>
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </Box>
  );
}