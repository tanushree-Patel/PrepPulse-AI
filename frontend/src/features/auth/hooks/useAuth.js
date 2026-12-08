import { useContext, useEffect } from "react";
import { AuthContext } from "../auth.context";
import { login, register, logout, getMe, verifyEmail, resendOtp } from '../services/auth.api'

export const useAuth = () => {
    const context = useContext(AuthContext)
    const { user, setuser, loading, setloading } = context

    const handleLogin = async ({ email, password }) => {
        setloading(true)
        try {
            const data = await login({ email, password })
            setuser(data.user)
            return data.user
        } catch (err) {
            setuser(null)
            throw err
        } finally {
            setloading(false)
        }
    }

    const handleRegister = async ({ username, email, password }) => {
        setloading(true)
        try {
            const data = await register({ username, email, password })
            setuser(data.user)
            return data.user
        } catch (err) {
            setuser(null)
            throw err
        } finally {
            setloading(false)
        }
    }

    const handleLogout = async () => {
        setloading(true)
        try {
            const data = await logout()
            setuser(null)
            return data
        } finally {
            setloading(false)
        }
    }

    const handleVerifyEmail = async ({ email, otp }) => {
        setloading(true)
        try {
            return await verifyEmail({ email, otp })
        } finally {
            setloading(false)
        }
    }

    const handleResendOtp = async ({ email }) => {
        setloading(true)
        try {
            return await resendOtp({ email })
        } finally {
            setloading(false)
        }
    }

    useEffect(() => {
        const getAndSetuser = async () => {
            try {
                const data = await getMe()
                setuser(data.user)
            } catch {
                setuser(null)
            } finally {
                setloading(false)
            }
        }
        getAndSetuser()
    }, [setloading, setuser])

    return { user, loading, handleRegister, handleLogin, handleLogout, handleVerifyEmail, handleResendOtp }
}