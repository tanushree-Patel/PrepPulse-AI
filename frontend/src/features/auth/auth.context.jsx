import { createContext, useEffect, useRef, useState } from "react";
import { registerSessionExpiredHandler } from "../../services/api";
import { router } from "../../app.routes";


export const AuthContext=createContext()

export const AuthProvider=({children})=>{

    const [user, setuser] = useState(null)
    const [loading, setloading] = useState(true)
    const wasAuthenticatedRef = useRef(false)

    useEffect(() => {
        if (user) {
            wasAuthenticatedRef.current = true
        }
    }, [user])

    useEffect(() => {
        registerSessionExpiredHandler(() => {
            const wasAuthenticated = wasAuthenticatedRef.current
            wasAuthenticatedRef.current = false
            setuser(null)
            if (wasAuthenticated) {
                router.navigate('/login', {
                    replace: true,
                    state: { sessionExpired: 'Your session expired, please sign in again.' }
                })
            }
        })
        return () => registerSessionExpiredHandler(null)
    }, [])

    return (
        <AuthContext.Provider value={{user,setuser,loading,setloading}}>
            {children}
        </AuthContext.Provider>
    )
}