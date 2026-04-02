import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Menu, X, Home, AlertTriangle, Search, ChevronsLeft, ChevronsRight, ListChecks } from 'lucide-react';
import { Button } from '@/components/ui/button';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Incidentes', href: '/incidentes', icon: AlertTriangle },
  { name: 'Tareas', href: '/tareas', icon: ListChecks },
  { name: 'Consultas', href: '/consultas', icon: Search },
  { name: 'Mantenedores', href: '/mantenedores', icon: Settings }
];

const NavLinks = ({ isCollapsed, setSidebarOpen }) => {
  const location = useLocation();
  const isActive = path => location.pathname === path || (path === '/tareas' && location.pathname.startsWith('/tareas'));

  return (
    <nav className={`space-y-2 ${isCollapsed ? 'flex flex-col items-center' : ''}`}>
      {navigation.map(item => (
        <Link
          key={item.name}
          to={item.href}
          title={isCollapsed ? item.name : undefined}
          onClick={() => setSidebarOpen && setSidebarOpen(false)}
          className={`flex items-center rounded-lg transition-all duration-200 ${
            isCollapsed 
              ? 'justify-center p-3' 
              : 'space-x-3 px-4 py-3'
          } ${
            isActive(item.href)
              ? 'bg-blue-100 text-blue-700 font-semibold'
              : 'hover:bg-gray-100 text-gray-600'
          }`}
        >
          <item.icon className="w-5 h-5" />
          {!isCollapsed && <span>{item.name}</span>}
        </Link>
      ))}
    </nav>
  );
};

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(true);

  const sidebarWidth = isCollapsed ? 88 : 256;

  return (
    <div className="min-h-screen bg-white text-gray-800">
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ duration: 0.3 }}
              className="fixed left-0 top-0 h-full w-64 bg-gray-50 border-r border-gray-200 p-6"
            >
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between mb-8 flex-shrink-0">
                  <h1 className="text-xl font-bold gradient-text">SGI</h1>
                  <Button
                    onClick={() => setSidebarOpen(false)}
                    variant="ghost"
                    size="icon"
                    className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-600" />
                  </Button>
                </div>
                <NavLinks isCollapsed={false} setSidebarOpen={setSidebarOpen} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <motion.div
        animate={{ width: sidebarWidth }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:block"
      >
        <div className="bg-gray-50 border-r border-gray-200 h-full p-6 relative">
          <Button
            onClick={() => setIsCollapsed(!isCollapsed)}
            variant="ghost"
            size="icon"
            className="absolute -right-4 top-8 bg-white border border-gray-200 rounded-full w-8 h-8 hover:bg-gray-100"
          >
            {isCollapsed ? <ChevronsRight className="w-4 h-4" /> : <ChevronsLeft className="w-4 h-4" />}
          </Button>
          <div className="flex flex-col h-full">
            <div className="mb-8 text-center">
              <h1 className={`font-bold gradient-text ${isCollapsed ? 'text-2xl' : 'text-2xl'}`}>
                {isCollapsed ? 'S' : 'Sistema de Gestión'}
              </h1>
              {!isCollapsed && <p className="text-sm text-gray-500 mt-1">Incidentes TI</p>}
            </div>
            <NavLinks isCollapsed={isCollapsed} />
          </div>
        </div>
      </motion.div>

      <motion.div
        animate={{ paddingLeft: sidebarWidth }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="flex flex-col min-h-screen"
      >
        <div className="lg:hidden flex items-center justify-between px-4 h-16 bg-white border-b border-gray-200 sticky top-0 z-30">
          <Button
            onClick={() => setSidebarOpen(true)}
            variant="ghost"
            size="icon"
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <Menu className="w-6 h-6 text-gray-600" />
          </Button>
          <h1 className="text-lg font-semibold gradient-text">SGI</h1>
          <div className="w-10" />
        </div>

        <main className="flex-grow p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </motion.div>
    </div>
  );
};
export default Layout;