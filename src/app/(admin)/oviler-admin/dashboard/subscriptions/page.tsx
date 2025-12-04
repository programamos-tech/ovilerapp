'use client';

export default function SubscriptionsPage() {
  return (
    <div 
      className="min-h-screen"
      style={{
        backgroundImage: 'linear-gradient(135deg, #FFFFFF 0%, #F4F8FF 50%, #E1EEFF 100%)',
        fontFamily: 'var(--font-inter)'
      }}
    >
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Suscripciones</h1>
          <p className="text-sm text-gray-500 mt-0.5">Gestiona planes y pagos de mantenimiento</p>
        </div>
      </div>
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <p className="text-gray-500">Esta sección estará disponible próximamente</p>
        </div>
      </div>
    </div>
  );
}


