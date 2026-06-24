const STORAGE_KEY = "geo_session_token";

// The app runs inside Replit's cross-site preview iframe, where browsers block
// the third-party session cookie — so the cookie never comes back and every
// authenticated request 401s. As a fallback the server returns the session id
// on login/verify, we persist it here, and send it as an `Authorization:
// Bearer` header on every API and upload request.
export function getSessionToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setSessionToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(STORAGE_KEY, token);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private mode — fall back to cookie auth */
  }
}
