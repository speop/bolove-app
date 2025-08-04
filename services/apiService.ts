import {deviceService} from "@/services/deviceService";

export const USE_SSL = true;

/*/
export const API_BASE_URL = "//192.168.0.179:5173";
/*/
export const API_BASE_URL = "//127.0.0.1:5173";
//*/

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface RequestOptions {
    token?: string; // JWT token
}


async function request<T>(
    method: HttpMethod,
    endpoint: string,
    data?: unknown,
    options?: RequestOptions
): Promise<T> {
    const hardwareId = await deviceService.getUniqueId();

    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        'x-hardware-id': hardwareId,
    };

    if (options?.token) {
        headers['Authorization'] = `Bearer ${options.token}`;
    }

    console.log(`${method} - http${USE_SSL ? "s" : ""}:${API_BASE_URL}${endpoint}`);
    const response = await fetch(`http${USE_SSL ? "s" : ""}:${API_BASE_URL}${endpoint}`, {
        method,
        headers,
        body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status} - ${errorText}`);
    }

    // If the response status is 204 (No Content) or 201 (Created), return an empty object
    if (response.status === 204 || response.status === 201) {
        return {} as T;  // Empty object if the response body is empty
    }

    // For all other successful responses, attempt to parse the body as JSON
    const text = await response.text();

    if (!text) {
        return {} as T;
    }

    return JSON.parse(text) as T;
}

export const apiService = {
    get: <T>(endpoint: string, options?: RequestOptions) =>
        request<T>('GET', endpoint, undefined, options),

    post: <T>(endpoint: string, data: unknown, options?: RequestOptions) =>
        request<T>('POST', endpoint, data, options),

    put: <T>(endpoint: string, data: unknown, options?: RequestOptions) =>
        request<T>('PUT', endpoint, data, options),

    delete: <T>(endpoint: string, options?: RequestOptions) =>
        request<T>('DELETE', endpoint, undefined, options),
};
