import { createRoot } from "react-dom/client";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { setUploadAuthTokenGetter } from "@workspace/object-storage-web";
import App from "./App";
import { getSessionToken } from "./lib/session-token";
import "./index.css";

// Send the session id as a bearer token on every request so authentication
// survives Replit's cross-site preview iframe, where third-party cookies are
// blocked. In first-party/production use the cookie still takes precedence.
setAuthTokenGetter(getSessionToken);
setUploadAuthTokenGetter(getSessionToken);

createRoot(document.getElementById("root")!).render(<App />);
