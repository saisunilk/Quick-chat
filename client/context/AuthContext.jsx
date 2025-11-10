import { createContext } from "react";
import axios from 'axios'
import { useState } from "react";
import toast from "react-hot-toast";
import { useEffect } from "react";
import { io } from "socket.io-client";


const backendUrl = import.meta.env.VITE_BACKEND_URL;
axios.defaults.baseURL = backendUrl

export const AuthContext = createContext();

export const AuthProvider = ({children})=>{
    const [token, setToken] = useState(localStorage.getItem("token"));
    const [authUser, setAuthUser] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [socket, setSocket] = useState(null);

    //check if user is authenticated and if so, set the user data and connect the socket
    const checkAuth = async()=>{
        try{
           const {data} = await axios.get("/api/auth/check");
           if(data.success){
            setAuthUser(data.user)
            connectSocket(data.user)
           }
        }
        catch(error){
            console.error("Auth check error:", error);
            toast.error(error.response?.data?.message || error.message)
        }
    }

    //login function to handle user authentication and socket connection
    const login = async(state, Credentials)=>{
        try{
            const {data} = await axios.post(`/api/auth/${state}`,Credentials);
            if(data.success){
                // Set token first
                localStorage.setItem("token", data.token);
                setToken(data.token);
                axios.defaults.headers.common["token"] = data.token;
                
                // Then set user data
                const userData = data.userData || data.user;  // Handle both signup and login responses
                setAuthUser(userData);
                connectSocket(userData);
                toast.success(data.message)
            }
            else{
                toast.error(data.message)
            }
        }catch(error){
            console.error("Login/Signup error:", error);
            toast.error(error.response?.data?.message || "An error occurred during authentication")

        }
    }


    //logout function to handle user logout and socket disconnection 
    const logout = async()=>{
        localStorage.removeItem("token");
        setToken(null);
        setAuthUser(null);
        setOnlineUsers([]);
        axios.defaults.headers.common["token"] = null;
        toast.success("logout successfully");
        socket.disconnect();

    }

    //update profile function to handle user profile updates 
    const updateProfile = async(body)=>{
        try{
            const {data} = await axios.put("/api/auth/update-profile", body);
            if(data.success){
                setAuthUser(data.user);
                toast.success("Profile updated successfully")
            } else {
                toast.error(data.message || "Failed to update profile")
            }
        }
        catch(error){
            console.error("Profile update error:", error);
            toast.error(error.response?.data?.message || error.message)
        }
    }

    //connect socket function to handle socket connection and online user update
    const connectSocket = (userData)=>{
        if(!userData || socket?.connected) return;
        const newSocket=io(backendUrl,{
            query:{
                userId: userData._id,
            }
        });
        newSocket.connect();
        setSocket(newSocket);

        newSocket.on("getOnlineUsers",(userIds)=>{
            setOnlineUsers(userIds);
        })
    }

    useEffect(()=>{
        const initAuth = async () => {
            if(token && !authUser) {
                axios.defaults.headers.common["token"]=token;
                await checkAuth();
            }
        };
        initAuth();
    },[token, authUser])

    const value = {
        axios,
        authUser,
        onlineUsers,
        socket,
        login,
        logout,
        updateProfile

    }
    return(
            <AuthContext.Provider value={value}>
                {children}
            </AuthContext.Provider>
    )
}