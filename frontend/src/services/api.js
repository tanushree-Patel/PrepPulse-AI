import axios from 'axios'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
    withCredentials: true
})

let refreshPromise = null
let sessionExpiredHandler = null

export const registerSessionExpiredHandler = (handler) => {
    sessionExpiredHandler = handler
}

const SKIP_REFRESH_PATHS = [
    '/api/auth/refresh-token',
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/verify-email',
    '/api/auth/resend-otp',
    '/api/auth/logout'
]

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config
        const url = originalRequest?.url || ''

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            SKIP_REFRESH_PATHS.some((path) => url.includes(path))
        ) {
            return Promise.reject(error)
        }

        originalRequest._retry = true

        try {
            if (!refreshPromise) {
                refreshPromise = api.get('/api/auth/refresh-token').finally(() => {
                    refreshPromise = null
                })
            }
            await refreshPromise
            return api(originalRequest)
        } catch (refreshError) {
            if (sessionExpiredHandler) {
                sessionExpiredHandler()
            }
            return Promise.reject(refreshError)
        }
    }
)

export default api
