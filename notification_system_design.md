# Notification System Design

## 1. Overview

This repository is organized as a small monorepo for a notification-focused frontend submission. The frontend is built with React and TypeScript, while the reusable logging middleware is kept in a separate folder so it can be shared and maintained independently.

## 2. Technology Stack

- React
- TypeScript
- Vite
- Material UI
- Vanilla browser `fetch` for API calls

## 3. Folder Structure

- `logging_middleware/` contains the reusable logging client that posts application events to the protected log API.
- `notification_app_be/` is reserved for backend-related work or future expansion.
- `notification_app_fe/` contains the frontend application, UI components, and API integration code.
- `notification_system_design.md` documents the architecture and flows.
- `.gitignore` excludes build artifacts, local environment files, and editor files.

## 4. Frontend Architecture

The frontend is structured around a responsive shell, a credentials panel, and a notification activity area. The UI is intentionally simple to keep the submission focused on functional clarity:

- registration form for the one-time test server signup flow
- authentication form for token retrieval
- notification list and action controls for frontend behavior
- logging calls at load time, on API actions, and on state changes

React is a good fit here because the UI has multiple interactive states and benefits from component reuse. TypeScript helps keep the request payloads, response handling, and logger contracts consistent.

## 5. Logging Middleware Design

The logging middleware exposes a reusable `Log(stack, level, package, message)` function.

The implementation stores the bearer token in memory and sends each log event to the protected logging endpoint with a JSON body like:

```json
{
  "stack": "frontend",
  "level": "info",
  "package": "page",
  "message": "Application loaded successfully"
}
```

The middleware is intentionally reusable so the same pattern can support both frontend and backend code paths later.

## 6. Authentication Flow

The test server uses a one-time registration step to issue `clientID` and `clientSecret`. Those values are then used with the auth endpoint to retrieve an access token.

The frontend stores the access token locally after auth succeeds and passes it into the logging middleware so protected log calls can succeed.

## 7. API Flow

The app follows this order:

1. Register once with the evaluation service.
2. Save `clientID` and `clientSecret` immediately.
3. Authenticate to obtain a bearer token.
4. Use the token for protected logging requests.
5. Render notification state and capture logs for key user interactions.

## 7.1 Stage 1

The campus system can surface many notifications at once, so Stage 1 focuses on ranking the most important ones.

### Problem

The campus system has many notifications, and students may miss important unread notifications.

### Priority Rule

Priority is calculated using notification type and recency.

Placement notifications have the highest weight, followed by Result, then Event.

### Priority Order

Placement > Result > Event

If two notifications have the same type, the latest timestamp is given higher priority.

### Efficient Top 10 Maintenance

For the current implementation, notifications are fetched, sorted by priority, and the top 10 are selected.

For continuously incoming notifications, a min-heap of size 10 can be used. The heap keeps only the current top 10 notifications. When a new notification arrives, its priority is compared with the lowest-priority item in the heap. If the new notification is more important, the lowest item is removed and the new one is inserted. This avoids sorting the entire notification list repeatedly.

## 8. Error Handling

The frontend handles API failures by surfacing a readable message in the UI and sending an error log. Empty or missing data paths are logged as warnings so the application state is still visible during review.

## 9. Responsive Design

The UI uses a responsive two-column layout on wider screens and collapses into a single-column view on smaller screens. That keeps the registration, authentication, and notification areas usable on both desktop and mobile devices.

## 10. Screenshots

Capture and include screenshots for:

- desktop view of the frontend
- mobile view of the frontend
- registration request and response
- authentication request and response
- logging API request body and response
