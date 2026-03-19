import axios from "axios";
import { logout } from "./Jwt";

const axiosInstance = axios.create({
    baseURL: "http://localhost:8080/api",
    headers: {
        "Content-Type": "application/json"
    },
    withCredentials: true,
    timeout: 0
})

export const registerUser   = (data) => axiosInstance.post('/register', data);
export const loginuser      = (data) => axiosInstance.post("/login", data);
export const getuserdetails = ()     => axiosInstance.get("/home");
export const refreshtoken   = ()     => axiosInstance.post("/refresh");
export const logoutuser     = ()     => axiosInstance.post("/logout");
export const forgetpassword = (email) =>
    axiosInstance.post(`/forget-password?email=${email}`);
export const otpVerification = (email, otp) =>
    axiosInstance.post(`/verify-otp?email=${email}&otp=${otp}`);
export const passwordchange = (email, newpassword) =>
    axiosInstance.post(`/change-password?email=${email}&newpassword=${newpassword}`);
export const tablecolumns    = (tableName) =>
    axiosInstance.get(`/get-db-columns?tableName=${tableName}`);
export const getTableNames   = () => axiosInstance.get('/table-names');
export const getMappingNames = (tableName) =>
    axiosInstance.get(`/mapping/names?tableName=${tableName}`);
export const getSavedMapping = (tableName, mappingName) =>
    axiosInstance.get(`/mapping/get?tableName=${tableName}&mappingName=${mappingName}`);
export const saveMapping     = (payload) => axiosInstance.post('/mapping/save', payload);
export const getUploadStatus = (fileName) =>
    axiosInstance.get('/upload-status', { params: { fileName } });
export const uploadChunk     = (formData) =>
    axiosInstance.post('/upload-chunk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 0
    });

// ── upload history ──
export const getUploadHistory = (page = 0, size = 5) =>
    axiosInstance.get('/upload-history', { params: { page, size } });
export const downloadUploadExcel = (uploadId) =>
    axiosInstance.get('/download-upload-excel', {
        params: { uploadId }, responseType: 'blob', timeout: 0
    });
export const downloadUploadCsv = (uploadId) =>
    axiosInstance.get('/download-upload-csv', {
        params: { uploadId }, responseType: 'blob', timeout: 0
    });
export const getUploadData = (uploadId, page, size) =>
    axiosInstance.get('/view-upload-data', { params: { uploadId, page, size } });
export const getSseToken   = () => axiosInstance.get('/sse-token');
export const deleteUpload  = (uploadId) =>
    axiosInstance.delete(`/delete-upload?uploadId=${uploadId}`);

export const getMyChain = () => axiosInstance.get('/my-chain')

// ── admin — user management ──
export const adminGetUsers    = ()                    => axiosInstance.get('/admin/users');
export const adminCreateUser  = (data)                => axiosInstance.post('/admin/users', data);
export const adminDeleteUser  = (email)               => axiosInstance.delete(`/admin/users/${email}`);
export const adminSetEnabled  = (email, enabled)      => axiosInstance.put(`/admin/users/${email}/enabled?enabled=${enabled}`);
export const adminSetRole     = (email, role)         => axiosInstance.put(`/admin/users/${email}/role?role=${role}`);
export const adminGetManagers = ()                    => axiosInstance.get('/admin/managers');

// ── admin — approval chain ──
export const adminGetChain    = (userEmail)           => axiosInstance.get(`/admin/chain/${userEmail}`);
export const adminSaveChain   = (userEmail, steps)    => axiosInstance.post(`/admin/chain/${userEmail}`, steps);
export const adminDeleteChain = (userEmail)           => axiosInstance.delete(`/admin/chain/${userEmail}`);

// ── approver ──
export const getPendingApprovals = ()          => axiosInstance.get('/approver/pending');
export const approveUpload       = (uploadId)  => axiosInstance.post(`/approver/approve/${uploadId}`);
export const rejectUpload        = (uploadId)  => axiosInstance.post(`/approver/reject/${uploadId}`);

// ── cycle process ──
export const submitCycleJobs = (amcCodes) =>
    axiosInstance.post('/cycle/submit', amcCodes);
export const getCycleJobs    = (page = 0, size = 15) =>
    axiosInstance.get('/cycle/jobs', { params: { page, size } });
export const clearDoneJobs   = () =>
    axiosInstance.delete('/cycle/clear-done');

// ── helper — read XSRF-TOKEN from cookie ─────────────────────────────────────
const getXsrfToken = () =>
    document.cookie
        .split('; ')
        .find(row => row.startsWith('XSRF-TOKEN='))
        ?.split('=')[1];

// ── Request interceptor ───────────────────────────────────────────────────────
axiosInstance.interceptors.request.use((config) => {
    const methodsNeedingCsrf = ['post', 'put', 'delete', 'patch'];
    const publicRoutes = [
        "/login", "/register", "/forget-password",
        "/verify-otp", "/change-password", "/refresh",
        "/logout"
    ];
    const isPublic = publicRoutes.some(route => config.url.includes(route));

    if (!isPublic && methodsNeedingCsrf.includes(config.method?.toLowerCase())) {
        const csrfToken = getXsrfToken();
        if (csrfToken) {
            config.headers.set('X-XSRF-TOKEN', csrfToken); // ✅ .set()
        }
    }
    return config;
});

// ── Response interceptor ──────────────────────────────────────────────────────
axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
        const publicRoutes = [
            "/forget-password", "/login", "/register", "/refresh",
            "/logout", "/verify-otp", "/change-password"
        ];
        const isPublic = publicRoutes.some(route =>
            error.config.url.includes(route)
        );
        if (isPublic)            return Promise.reject(error);
        if (error.config._retry) return Promise.reject(error);

        if (error.response?.status === 401 || error.response?.status === 403) {
            try {
                error.config._retry = true;
                await refreshtoken();
                // ✅ Wait a tick so browser processes the new cookie
                await new Promise(res => setTimeout(res, 50));
                const newCsrf = getXsrfToken();
                if (newCsrf) {
                    error.config.headers.set('X-XSRF-TOKEN', newCsrf); // ✅ .set()
                }
                return axiosInstance(error.config);
            } catch (e) {
                await logout();
            }
        }
        return Promise.reject(error);
    }
);

export default axiosInstance