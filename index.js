import { registerRootComponent } from "expo";

import App from "./App";
import { API_BASE_URL } from "./services/api/config";
import { defineBusTripTask } from "./services/busTrip/tracker";
import { registerBackgroundHandler } from "./services/notifications";
import { logStartupDiagnostics } from "./utils/diagnostics";

// Printed before anything else so a misconfigured build is obvious in the logs.
logStartupDiagnostics(API_BASE_URL);

// Firebase requires the background/quit-state message handler to be registered
// at module scope, before React mounts — not inside a component.
registerBackgroundHandler();

// The bus phone's background location task, same rule: module scope, before
// React mounts, so a background relaunch finds it.
defineBusTripTask();

registerRootComponent(App);
