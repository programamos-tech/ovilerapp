'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { User } from '@/types'
import { AuthService } from '@/lib/auth-service'

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<boolean>
  logout: () => void
  isLoading: boolean
  createUser: (userData: any) => Promise<boolean>
  getAllUsers: () => Promise<User[]>
  updateUser: (id: string, updates: Partial<User>) => Promise<boolean>
  deleteUser: (id: string) => Promise<boolean>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Verificar sesión al cargar
  useEffect(() => {
    const checkAuth = async () => {
      if (typeof window !== 'undefined') {
        const savedUser = localStorage.getItem('zonat_user')
        if (savedUser) {
          const userData = JSON.parse(savedUser)
          // Obtener el usuario actualizado (que incluye sincronización de permisos del rol)
          const currentUser = await AuthService.getCurrentUser()
          if (currentUser) {
            setUser(currentUser)
            // Actualizar localStorage con el usuario actualizado (incluye permisos sincronizados)
            localStorage.setItem('zonat_user', JSON.stringify(currentUser))
          } else {
            localStorage.removeItem('zonat_user')
          }
        }
      }
      setIsLoading(false)
    }

    checkAuth()
  }, [])

  const login = async (email: string, password: string): Promise<boolean> => {
    console.log('🔐 AuthContext.login iniciado:', { email });
    setIsLoading(true)
    
    try {
      const userData = await AuthService.login(email, password)
      console.log('📦 Usuario recibido de AuthService:', { hasUser: !!userData });

      if (userData) {
        console.log('✅ Usuario válido, estableciendo sesión');
        setUser(userData)
        if (typeof window !== 'undefined') {
          localStorage.setItem('zonat_user', JSON.stringify(userData))
          document.cookie = `zonat_user=${JSON.stringify(userData)}; path=/; max-age=86400`
        }
        setIsLoading(false)
        return true
      }

      console.error('❌ No se recibió usuario de AuthService');
      setIsLoading(false)
      return false
    } catch (error: any) {
      console.error('❌ Error en AuthContext.login:', error);
      // El error ya tiene el mensaje del servidor gracias al throw en AuthService
      setIsLoading(false)
      // Re-lanzar el error para que el componente de login lo capture y muestre
      throw error;
    }
  }

  const createUser = async (userData: any): Promise<boolean> => {
    try {
      const newUser = await AuthService.createUser(userData, user?.id)
      return newUser !== null
    } catch (error) {
      // Error silencioso en producción
      return false
    }
  }

  const getAllUsers = async (): Promise<User[]> => {
    try {
      return await AuthService.getAllUsers()
    } catch (error) {
      // Error silencioso en producción
      return []
    }
  }

  const updateUser = async (id: string, updates: Partial<User>): Promise<boolean> => {
    try {

      const success = await AuthService.updateUser(id, updates, user?.id)

      if (success && user?.id === id) {
        // Actualizar usuario actual si es el mismo
        const updatedUser = await AuthService.getUserById(id)
        if (updatedUser) {
          setUser(updatedUser)
          if (typeof window !== 'undefined') {
            localStorage.setItem('zonat_user', JSON.stringify(updatedUser))
          }
        }
      }
      return success
    } catch (error) {
      // Error silencioso en producción
      return false
    }
  }

  const deleteUser = async (id: string): Promise<boolean> => {
    try {
      return await AuthService.deleteUser(id, user?.id)
    } catch (error) {
      // Error silencioso en producción
      return false
    }
  }

  const logout = () => {
    setUser(null)
    if (typeof window !== 'undefined') {
      localStorage.removeItem('zonat_user')
      document.cookie = 'zonat_user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
    }
  }

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      logout, 
      isLoading, 
      createUser, 
      getAllUsers, 
      updateUser, 
      deleteUser 
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
