//import { jwtDecode } from "jwt-decode";
import { logoutuser } from "./Api";

//jwt code
// export const getToken=()=> localStorage.getItem("token");

// export const getTokenPayLoad=()=>{
//     const token = getToken();
//     if(!token){
//         return null;
//     }
//     try{
//         return jwtDecode(token);
//     }
//     catch(e){
//         return null
//     }
// }

// export const getTokenExpiry=()=>{
//     const payload = getTokenPayLoad();
//     if(!payload) return true;
//      const now=Date.now()/1000;
//      return payload.exp<now;
// }

// export const logout=()=>{
//     localStorage.removeItem("token");    
//     localStorage.removeItem("user")
    
// }

// export const refreshtokenexpiry=async()=>{
//     const payload=getTokenPayLoad();
//     if(!payload) return true;
//     const now=Date.now()/1000;
//     const timeleft = payload.exp-now;

//     if(timeleft<5){
//         try{
//          const response = await refreshtoken();
//          localStorage.setItem("token",response.data);
//         }
//         catch(error){
//             logout();
//         }
//     }
// }

export const logout = async () => {
    try {
        await logoutuser();
    } catch (e) {
        // ignore error
    }
    // ← removed window.location.href = "/"
}