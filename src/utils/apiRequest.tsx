import _isEmpty from 'lodash/isEmpty';
import { resolveDevelopmentAuthApiUrl } from './apiUrl';

import { toasts } from '../ui-component';
import { getValueFromLocalStorage, setValueInLocalStorage } from './common';

const baseUrl = process.env.REACT_APP_BASE_API_URL || '';
// docs/fiza-modern-marketplace-pwa-integration-v1.md: explicitly opt-in on local CRA dev server.
const resolveRequestUrl = (endpoint: string) =>
  resolveDevelopmentAuthApiUrl(
    baseUrl,
    endpoint,
    process.env.NODE_ENV === 'development' &&
      process.env.REACT_APP_FIZA_LOCAL_API_PROXY_ENABLED === 'true'
  );

const getAuthToken = () =>
  getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token') || '';

const getRefreshToken = () => getValueFromLocalStorage('refreshToken') || '';

const saveAuthTokens = (auth_token: string, refresh_token?: string) => {
  if (auth_token) {
    setValueInLocalStorage('userToken', auth_token);
    setValueInLocalStorage('token', auth_token);
  }

  if (refresh_token) {
    setValueInLocalStorage('refreshToken', refresh_token);
  }

  window.localStorage.setItem('isAuthenticated', 'true');
};

const clearAuthAndRedirect = () => {
  window.localStorage.removeItem('isAuthenticated');
  window.localStorage.removeItem('userToken');
  window.localStorage.removeItem('token');
  window.localStorage.removeItem('refreshToken');

  toasts('error', 'Session expired. Please login again.', 'auth-expired');
  window.location.href = '/';
};
const makeApiRequest = async (url: string, config: any, retry = true): Promise<any> => {
  try {
    const token = getAuthToken();
    const boutique_id = getValueFromLocalStorage('boutique_id');

    // docs/fiza-studio-search-open-ux-qa-v1.md: suppress routine public lookup
    // notifications without changing 401/session-expired handling.
    const { silent = false, ...requestConfig } = config || {};
    // Build headers
    const updatedConfig: any = {
      ...requestConfig,
      headers: {
        ...(config?.headers || {}),
      },
    };

    // 🔹 x-boutique-id (don't use _isEmpty for numbers)
    if (boutique_id !== null && boutique_id !== undefined && boutique_id !== '') {
      updatedConfig.headers['x-boutique-id'] = String(boutique_id);
      // optional: also keep PascalCase if some services use that
      // updatedConfig.headers['X-Boutique-ID'] = String(boutique_id);
    }

    // 🔹 Authorization header
    if (!_isEmpty(token)) {
      updatedConfig.headers.Authorization = `Bearer ${token}`;
    }

    // Support both relative and absolute URLs
    const fullUrl = resolveRequestUrl(url);

    const response = await fetch(fullUrl, updatedConfig);
    const { status, statusText } = response;
    const contentType = response.headers.get('Content-Type') || '';

    // 🔁 Handle auth failures (401/403) with refresh_token
    const isAuthEndpoint =
      url.includes('api/v1/auth/user/refresh_token') ||
      url.includes('api/v1/auth/user/generate_otp') ||
      url.includes('api/v1/auth/user/verify_otp') ||
      url === 'auth/user/login';

    if ((status === 401 || status === 403) && retry && !isAuthEndpoint) {
      const refreshToken = getRefreshToken();

      if (!_isEmpty(refreshToken)) {
        try {
          const refreshResponse = await fetch(resolveRequestUrl('api/v1/auth/user/refresh_token'), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refresh_token: refreshToken }),
          });

          if (refreshResponse.ok) {
            const refreshData = await refreshResponse.json();

            if (refreshData?.auth_token) {
              // Save new tokens
              saveAuthTokens(refreshData.auth_token, refreshData.refresh_token);

              // Retry original request ONCE with new token
              return makeApiRequest(url, config, false);
            }
          }

          // If refresh failed:
          clearAuthAndRedirect();

          return {
            data: null,
            rawHex: null,
            rawBuffer: null,
            isRawHex: false,
            status: false,
            message: 'Session expired',
          };
        } catch {
          clearAuthAndRedirect();

          return {
            data: null,
            rawHex: null,
            rawBuffer: null,
            isRawHex: false,
            status: false,
            message: 'Session expired',
          };
        }
      } else {
        clearAuthAndRedirect();

        return {
          data: null,
          rawHex: null,
          rawBuffer: null,
          isRawHex: false,
          status: false,
          message: 'Session expired',
        };
      }
    }

    // ===== Normal response handling =====
    let data: any = null;
    let rawHex: string | null = null;
    let rawBuffer: ArrayBuffer | null = null;

    if (contentType.includes('application/json')) {
      data = await response.json();
    } else {
      // For ESC/POS (thermal printer) or other binary responses
      rawBuffer = await response.arrayBuffer();
      const byteArray = new Uint8Array(rawBuffer);
      rawHex = Array.from(byteArray)
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
    }

    // Status Handling
    if (status >= 200 && status < 300) {
      if (data?.message && !silent) {
        toasts('success', data.message, 'success');
      }
    } else if (status >= 400 && !silent) {
      toasts('error', data?.message || statusText, 'api-error');
    }

    return {
      data: data || null,
      rawHex: rawHex || null,
      rawBuffer: rawBuffer || null,
      isRawHex: !!rawHex,
      status: status >= 200 && status < 300,
      message: data?.message || '',
    };
  } catch (error: any) {
    if (error instanceof Error) {
      if (!config?.silent) {
        toasts('error', error.message, 'api-error');
      }
    }

    return {
      data: null,
      rawHex: null,
      rawBuffer: null,
      isRawHex: false,
      status: false,
      message: error?.message || 'Unexpected error',
    };
  }
};

const getRequest = (
  url: string,
  headers: Record<string, any> = {},
  options: { silent?: boolean } = {}
) => {
  const config = {
    method: 'GET',
    headers,
    silent: options.silent === true,
  };

  return makeApiRequest(url, config);
};

const postRequest = (
  url: string,
  params: any = {},
  isFormData = false,
  headers: Record<string, any> = {},
  options: { silent?: boolean; signal?: AbortSignal } = {}
) => {
  const config = {
    method: 'POST',
    silent: options.silent === true,
    signal: options.signal,
    headers: isFormData
      ? {
          ...headers,
          // 'Content-Type': 'multipart/form-data', // browser sets this for FormData
        }
      : {
          ...headers,
          'Content-Type': 'application/json',
        },
    body: isFormData ? params : JSON.stringify(params),
  };

  return makeApiRequest(url, config);
};

const putRequest = (
  url: string,
  params: Record<string, any> = {},
  isFormData = false,
  headers: Record<string, any> = {}
) => {
  const config = {
    method: 'PUT',
    headers: isFormData
      ? {
          ...headers,
          // 'Content-Type': 'multipart/form-data',
        }
      : {
          ...headers,
          'Content-Type': 'application/json',
        },
    body: isFormData ? params : JSON.stringify(params),
  };

  return makeApiRequest(url, config);
};

const patchRequest = (
  url: string,
  params: Record<string, any> = {},
  headers: Record<string, any> = {}
) => {
  const config = {
    method: 'PATCH',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  };

  return makeApiRequest(url, config);
};

const deleteRequest = (
  url: string,
  params: Record<string, any> = {},
  headers: Record<string, any> = {}
) => {
  const config = {
    method: 'DELETE',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  };

  return makeApiRequest(url, config);
};

export const api = {
  getRequest,
  postRequest,
  putRequest,
  patchRequest,
  deleteRequest,
};
