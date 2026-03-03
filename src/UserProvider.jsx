import React from 'react'
import { createContext,useState,useEffect } from 'react'
import { getuserdetails } from './Api';



export const UserContext = createContext();


const UserProvider = ({ children }) => {
    // const [user, setUser] = useState(() => {
    //     const savedUser = localStorage.getItem("user");
    //     return savedUser ? JSON.parse(savedUser) : null;
    // });
    const [user, setUser] = useState(null); 
    const [loading, setLoading] = useState(true);

    // ← move fetchUser outside useEffect
    const fetchUser = async () => {
        // if (!getToken()) {
        //     setLoading(false);
        //     return;
        // }
        try {
            const res = await getuserdetails();
            setUser(res.data);
            //localStorage.setItem("user", JSON.stringify(res.data));
        } catch (error) {
            setUser(null);
            //ocalStorage.removeItem("user");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUser();
    }, []);

    return (
        <UserContext.Provider value={{ user, loading, fetchUser }}>  {/* ← add fetchUser here */}
            {children}
        </UserContext.Provider>
    )
}

export default UserProvider