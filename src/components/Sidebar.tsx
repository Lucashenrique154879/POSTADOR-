import React from 'react';
import { 
  LayoutDashboard, 
  Calendar, 
  PlusCircle, 
  Layers, 
  Share2, 
  Settings, 
  Sparkles, 
  User, 
  LogOut,
  ChevronRight,
  Zap,
  Menu,
  X
} from 'lucide-react';
import { ActiveTab, UserProfile } from '../types';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  user: UserProfile;
  onOpenUpgrade: () => void;
  onOpenAuth: () => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  user,
  onOpenUpgrade,
  onOpenAuth,
  mobileOpen,
  setMobileOpen,
}) => {
  const navItems = [
    { id: 'dashboard' as ActiveTab, label: 'Visão Geral', icon: LayoutDashboard },
    { id: 'calendar' as ActiveTab, label: 'Calendário', icon: Calendar },
    { id: 'create' as ActiveTab, label: 'Criar Publicação', icon: PlusCircle },
    { id: 'posts' as ActiveTab, label: 'Publicações', icon: Layers },
    { id: 'accounts' as ActiveTab, label: 'Contas Conectadas', icon: Share2 },
    { id: 'settings' as ActiveTab, label: 'Configurações', icon: Settings },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 z-40 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`
        fixed top-0 bottom-0 left-0 z-50 w-64 bg-white border-r border-slate-200/80 flex flex-col justify-between
        transition-transform duration-300 ease-in-out lg:translate-x-0
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Brand Header */}
        <div>
          <div className="p-5 flex items-center justify-between border-b border-slate-100">
            <div 
              className="flex items-center gap-3 cursor-pointer select-none"
              onClick={() => {
                setActiveTab('dashboard');
                setMobileOpen(false);
              }}
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-md shadow-indigo-600/20">
                L
              </div>
              <div>
                <h1 className="font-bold text-lg text-slate-900 tracking-tight flex items-center gap-1.5">
                  Lumina
                  {user.isPro && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-indigo-50 text-indigo-600 rounded">
                      PRO
                    </span>
                  )}
                </h1>
                <p className="text-xs text-slate-500 font-medium">Agendador de Posts</p>
              </div>
            </div>

            {/* Mobile close button */}
            <button 
              id="sidebar-close-btn"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 mt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id || (activeTab === 'bulk' && item.id === 'posts') || (activeTab === 'edit' && item.id === 'posts');
              
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileOpen(false);
                  }}
                  className={`
                    w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all relative
                    ${isActive 
                      ? 'bg-indigo-50/80 text-indigo-700 font-semibold' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 transition-colors ${isActive ? 'text-indigo-600' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </div>

                  {/* Active Indicator Strip on right edge */}
                  {isActive && (
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-indigo-600 rounded-l" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Area */}
        <div className="p-4 border-t border-slate-100 space-y-3">
          {/* Upgrade Banner */}
          {!user.isPro ? (
            <button
              id="upgrade-pro-btn"
              onClick={onOpenUpgrade}
              className="w-full py-2.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100/90 text-indigo-700 text-xs font-semibold flex items-center justify-center gap-2 border border-indigo-100 transition-all shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Upgrade para Pro</span>
            </button>
          ) : (
            <div className="w-full py-2 px-3 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center justify-center gap-1.5 border border-emerald-100">
              <Zap className="w-3.5 h-3.5 text-emerald-600" />
              <span>Plano Pro Ativo</span>
            </div>
          )}

          {/* User Profile / Quick Account */}
          <div className="flex items-center justify-between pt-1">
            <div 
              onClick={() => setActiveTab('settings')}
              className="flex items-center gap-2.5 cursor-pointer group flex-1 min-w-0"
            >
              {user.avatarUrl ? (
                <img 
                  src={user.avatarUrl} 
                  alt={user.name} 
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-slate-100"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-indigo-100 ring-2 ring-slate-100 flex items-center justify-center text-indigo-600">
                  <User className="w-4 h-4" />
                </div>
              )}
              <div className="truncate">
                <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                  {user.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">Perfil</p>
              </div>
            </div>

            <button
              id="auth-switch-btn"
              onClick={onOpenAuth}
              title="Alternar Conta / Login"
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
