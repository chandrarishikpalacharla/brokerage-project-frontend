import axios from "axios";
import { logout } from "./Jwt";

const axiosInstance = axios.create({
    baseURL: "http://localhost:8080/api",
    headers: {
        "Content-Type": "application/json"
    },
    withCredentials: true,
    timeout: 50000
})

export const registerUser   = (data) => axiosInstance.post('/register', data);
export const loginuser      = (data) => axiosInstance.post("/login", data);
export const getuserdetails = ()     => axiosInstance.get("/home");
export const refreshtoken   = ()     => axiosInstance.post("/refresh");
export const logoutuser     = ()     => axiosInstance.post("/logout");
export const forgetpassword = (email) => 
    axiosInstance.post(`/forget-password?email=${email}`);

export const otpVerification = (email,otp)=>
    axiosInstance.post(`/verify-otp?email=${email}&otp=${otp}`);

export const passwordchange = (email,newpassword)=>
    axiosInstance.post(`/change-password?email=${email}&newpassword=${newpassword}`);

export const generatefile = (count)=>
    axiosInstance.get(`/generate-csv?count=${count}`, {
    responseType: 'blob'
});



axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {

        const publicRoutes = [
            "/forget-password",
            "/login",
            "/register",
            "/refresh",
            "/logout",
            "/verify-otp",
            "/change-password"
        ];

        const isPublic = publicRoutes.some(route =>
            error.config.url.includes(route)
        );

        if (isPublic) {
            return Promise.reject(error);
        }
        if (error.config._retry) return Promise.reject(error);

        if (error.response?.status === 401 || error.response?.status === 403) {
            try {
                error.config._retry = true;  
                await refreshtoken();
                return axiosInstance(error.config);
            } catch (e) {
                await logout();
                // ← removed window.location.href = "/"
            }
        }

        return Promise.reject(error);
    }
);

//for cookies not required
// axiosInstance.interceptors.request.use((config)=>{
//     const token=localStorage.getItem("token");
//     if(token){
//         config.headers.Authorization=`Bearer ${token}`;
//     }  
//     return config
// })


export default axiosInstance