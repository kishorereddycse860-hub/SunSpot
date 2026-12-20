import init, { isAuthorized } from '@cedar-policy/cedar-wasm/web';

// AWS Cedar engine state

let cedarReady = false;

let loadingPromise: Promise<void> | null = null;

// Initialize Cedar WebAssembly

export function initializeCedar(): Promise<void> {
  if (cedarReady) {
    return Promise.resolve();
  }

  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = (async () => {
    try {
      await init({
        module_or_path: import.meta.env.BASE_URL + 'cedar_wasm_bg.wasm',
      });

      cedarReady = true;

      console.log('AWS Cedar initialized successfully');
    } catch (error) {
      cedarReady = false;

      loadingPromise = null;

      console.error('AWS Cedar initialization failed', error);

      throw error;
    }
  })();

  return loadingPromise;
}

// Navigation request information

export interface NavigationRequest {
  mode: 'demo' | 'gps';

  gpsAccuracy: number;

  pedestrianAccess: boolean;

  currentTime: boolean;

  gpsEnabled: boolean;
}

// Cedar authorization response

export interface CedarDecision {
  allowed: boolean;

  message: string;

  engine: string;
}

// AWS Cedar navigation policies

const navigationPolicies = `
permit(
  principal,
  action == Action::"navigate",
  resource
)
when {
  context.mode == "demo"
};

permit(
  principal,
  action == Action::"navigate",
  resource
)
when {
  context.mode == "gps" &&
  context.gpsEnabled &&
  context.accuracyValid &&
  context.gpsAccuracy <= 25 &&
  context.pedestrianAccess &&
  context.currentTime
};
`;

// Check navigation permission

export function checkNavigationPermission(
  request: NavigationRequest
): CedarDecision {
  if (!cedarReady) {
    return {
      allowed: false,

      message: 'Cedar is initializing.',

      engine: 'AWS Cedar',
    };
  }

  try {
    const accuracyValid =
      Number.isFinite(request.gpsAccuracy) && request.gpsAccuracy >= 0;

    const result = isAuthorized({
      principal: {
        type: 'User',

        id: 'sunspot-user',
      },

      action: {
        type: 'Action',

        id: 'navigate',
      },

      resource: {
        type: 'SunlightSpot',

        id: 'selected-location',
      },

      context: {
        mode: request.mode,

        gpsAccuracy: accuracyValid ? Math.ceil(request.gpsAccuracy) : 99999,

        accuracyValid,

        pedestrianAccess: request.pedestrianAccess,

        currentTime: request.currentTime,

        gpsEnabled: request.gpsEnabled,
      },

      policies: {
        staticPolicies: navigationPolicies,
      },

      entities: [],
    });

    console.log('AWS Cedar authorization result:', result);

    if (result.type !== 'success') {
      return {
        allowed: false,

        message: 'Policy evaluation failed.',

        engine: 'AWS Cedar',
      };
    }

    const allowed = result.response.decision === 'allow';

    if (allowed) {
      return {
        allowed: true,

        message:
          request.mode === 'demo'
            ? 'Demo navigation authorized.'
            : 'GPS navigation authorized.',

        engine: 'AWS Cedar',
      };
    }

    let message = 'Navigation permission denied.';

    if (!request.gpsEnabled) {
      message = 'Enable Live GPS first.';
    } else if (!accuracyValid || request.gpsAccuracy > 25) {
      message = 'GPS accuracy is insufficient.';
    } else if (!request.pedestrianAccess) {
      message = 'Pedestrian access is unverified.';
    } else if (!request.currentTime) {
      message = 'Select the current time first.';
    }

    return {
      allowed: false,

      message,

      engine: 'AWS Cedar',
    };
  } catch (error) {
    console.error('Cedar policy evaluation error:', error);

    return {
      allowed: false,

      message: 'Unable to evaluate navigation permissions.',

      engine: 'AWS Cedar',
    };
  }
}

// Check Cedar engine availability

export function isCedarReady(): boolean {
  return cedarReady;
}
