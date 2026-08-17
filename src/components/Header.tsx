import React, { useState, useRef, useEffect } from 'react';
import { 
  Bell, 
  HelpCircle, 
  Plus, 
  Menu, 
  Search, 
  CheckCheck, 
  AlertTriangle,
  Info,
  CheckCircle2,
  ExternalLink,
  ChevronDown
} from 'lucide-react';
import { ActiveTab, NotificationItem, UserProfile } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  user: UserProfile;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onOpenNewPost: () => void;
  onOpenHelp: () => void;
  onOpenMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  user,
  notifications,
  onMarkAllRead,
  onOpenNewPost,
  onOpenHelp,
  onOpenMobileMenu,
}) => {
  const [showNotifs, setShowNotifs] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifs(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getTabTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'Visão Geral';
      case 'calendar':
        return 'Calendário Editorial';
      case 'create':
        return 'Nova Publicação';
      case 'bulk':
        return 'Programação em Massa';
      case 'edit':
        return 'Editar Publicação';
      case 'posts':
        return 'Publicações';
      case 'accounts':
        return 'Contas Conectadas';
      case 'settings':
        return 'Configurações da Conta';
      default:
        return 'Lumina';
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between">
      {/* Left Title / Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          id="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            {getTabTitle()}
          </h2>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 font-medium mt-0.5">
            <span>Workspace</span>
            <span>/</span>
            <span className="text-indigo-600 font-semibold">{user.company || 'Lumina'}</span>
            <span>/</span>
            <span className="capitalize">{activeTab}</span>
          </div>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Support Link */}
        <button
          id="help-btn"
          onClick={onOpenHelp}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/50 rounded-lg transition-colors"
        >
          <HelpCircle className="w-4 h-4 text-slate-400" />
          <span>Suporte & Dicas</span>
        </button>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            id="notif-btn"
            onClick={() => setShowNotifs(!showNotifs)}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg relative transition-colors"
            title="Notificações"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white animate-pulse" />
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 p-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-slate-900">Notificações</h4>
                  {unreadCount > 0 && (
                    <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">
                      {unreadCount} novas
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={onMarkAllRead}
                    className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Ler todas
                  </button>
                )}
              </div>

              <div className="mt-3 space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">Nenhuma notificação</p>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id}
                      className={`p-2.5 rounded-xl border text-xs transition-colors flex gap-2.5 ${
                        notif.read ? 'bg-white border-slate-100 text-slate-600' : 'bg-indigo-50/50 border-indigo-100/70 text-slate-900'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {notif.type === 'error' && <AlertTriangle className="w-4 h-4 text-rose-500" />}
                        {notif.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                        {notif.type === 'info' && <Info className="w-4 h-4 text-indigo-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-800">{notif.title}</p>
                        <p className="text-slate-500 mt-0.5 leading-relaxed">{notif.message}</p>
                        <span className="text-[10px] text-slate-400 mt-1 block font-medium">{notif.time}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Primary CTA Button: + Nova Publicação */}
        <button
          id="header-create-post-btn"
          onClick={onOpenNewPost}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm shadow-indigo-600/25 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden xs:inline">Nova Publicação</span>
        </button>
      </div>
    </header>
  );
};
