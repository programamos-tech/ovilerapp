'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useAuth } from '@/contexts/auth-context'
import { UserCircle, ChevronDown, Briefcase } from 'lucide-react'

export function UserNavbar() {
  const router = useRouter()
  const { user } = useAuth()
  const [businessName, setBusinessName] = useState('Oviler')
  const [businessLogo, setBusinessLogo] = useState<string | null>(null)
  const [loadingBusiness, setLoadingBusiness] = useState(false)

  const handleProfileClick = () => {
    router.push('/profile')
  }

  useEffect(() => {
    const fetchBusiness = async () => {
      if (!user?.business_id) {
        setBusinessName('Oviler')
        setBusinessLogo(null)
        return
      }

      try {
        setLoadingBusiness(true)
        const response = await fetch(`/api/businesses/${user.business_id}`)
        if (!response.ok) {
          throw new Error('No se pudo obtener el negocio')
        }
        const data = await response.json()
        setBusinessName(data?.name || 'Mi Negocio')
        setBusinessLogo(data?.logo_url || null)
      } catch (error) {
        console.error('Error fetching business info:', error)
        setBusinessName('Mi Negocio')
        setBusinessLogo(null)
      } finally {
        setLoadingBusiness(false)
      }
    }

    fetchBusiness()
  }, [user?.business_id])

  if (!user) return null

  return (
    <div className="fixed top-0 right-0 left-0 xl:left-64 z-30 h-20 bg-white/80 backdrop-blur-xl dark:bg-[var(--swatch--gray-950)] border-b border-transparent flex items-center justify-between px-6 md:px-10" style={{ fontFamily: 'var(--font-inter)' }}>
      <div className="flex items-center gap-3">
        <div className="relative w-12 h-12 rounded-full overflow-hidden bg-white border border-gray-200 flex items-center justify-center">
          {businessLogo ? (
            <Image
              src={businessLogo}
              alt={businessName}
              width={48}
              height={48}
              className="object-cover w-full h-full"
            />
          ) : (
            <span className="text-xl font-bold text-gray-500">
              {(businessName?.[0] || 'O').toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex flex-col">
          <span className="text-xl font-semibold text-gray-900">
            {loadingBusiness ? 'Cargando...' : businessName}
          </span>
          <p className="text-[12px] text-gray-500">
            Detalle del negocio
          </p>
        </div>
      </div>

      <div className="flex items-center ml-auto gap-3">
        <button
          onClick={handleProfileClick}
          className="flex items-center gap-2 px-2 md:px-3 py-1.5 rounded-lg transition-all duration-200 hover:bg-gray-50 cursor-pointer group"
        >
          <div className="flex items-center gap-2">
            <UserCircle className="h-8 w-8 flex-shrink-0 text-gray-700" />
            <div className="hidden md:flex flex-col items-start">
              <span className="text-sm font-medium text-gray-700">
                Hola, {user.name || 'Usuario'}!
              </span>
            </div>
            <ChevronDown className="h-4 w-4 text-gray-400 flex-shrink-0" />
          </div>
        </button>
      </div>
    </div>
  )
}

