import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { CreatePostView } from './components/CreatePostView';
import { BulkScheduleView } from './components/BulkScheduleView';
import { PostsListView } from './components/PostsListView';
import { PostEditorView } from './components/PostEditorView';
import { CalendarView } from './components/CalendarView';
import { ConnectedAccountsView } from './components/ConnectedAccountsView';
import { SettingsView } from './components/SettingsView';
import { AuthView } from './components/AuthView';
import { DirectImageModal } from './components/DirectImageModal';
import { AiSuggestionsModal } from './components/AiSuggestionsModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { UpgradeProModal } from './components/UpgradeProModal';
import { HelpSupportModal } from './components/HelpSupportModal';

import { 
  Post, 
  ConnectedAccount, 
  UserProfile, 
  NotificationItem, 
  ActiveTab, 
  MediaItem 
} from './types';
import { isSupabaseConfigured } from './services/supabaseClient';
import { authService } from './services/authService';
import { profileService } from './services/profileService';
import { socialAccountsService } from './services/socialAccountsService';
import { postsService } from './services/postsService';
import { settingsService } from './services/settingsService';

// Perfil vazio até o usuário autenticar (sem dados fictícios)
const EMPTY_PROFILE: UserProfile = {
  name: '',
  email: '',
  avatarUrl: '',
  timezone: '(GMT-03:00) Horário de Brasília',
  dateFormat: 'DD/MM/AAAA',
  notifyStatus: true,
  weeklySummary: true,
  isPro: false,
};

export function App() {
  // Application State
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [currentUserSession, setCurrentUserSession] = useState<{ id: string; email: string } | null>(null);
  const [supabaseLoading, setSupabaseLoading] = useState<boolean>(true);

  const [posts, setPosts] = useState<Post[]>([]);

  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);

  const [user, setUser] = useState<UserProfile>(EMPTY_PROFILE);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [scheduleSettings, setScheduleSettings] = useState<{ mode: string; slots: string[] }>({
    mode: '1_per_day',
    slots: ['09:00'],
  });

  // Active editing post
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  
  // Modals and drawers
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Direct Image Modal state
  const [directImageModalOpen, setDirectImageModalOpen] = useState(false);
  const [directImageCallback, setDirectImageCallback] = useState<((media: MediaItem) => void) | null>(null);

  // AI Suggestions Modal state
  const [aiSuggestionsOpen, setAiSuggestionsOpen] = useState(false);
  const [aiCaptionState, setAiCaptionState] = useState<{
    caption: string;
    onApply: (caption: string) => void;
  }>({ caption: '', onApply: () => {} });

  // Delete Confirm Modal state
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => {},
  });

  // Supabase Data Loader
  const loadSupabaseData = useCallback(async (userId: string) => {
    setSupabaseLoading(true);
    try {
      // 1. Load profile
      const { profile: prof } = await profileService.getProfile(userId);
      if (prof) {
        setUser(prev => ({
          ...prev,
          name: prof.name,
          email: prof.email,
          company: prof.company || prev.company,
          avatarUrl: prof.avatarUrl || prev.avatarUrl,
          timezone: prof.timezone || prev.timezone,
          dateFormat: prof.dateFormat || prev.dateFormat,
          notifyStatus: prof.notifyStatus ?? prev.notifyStatus,
          weeklySummary: prof.weeklySummary ?? prev.weeklySummary,
        }));
      }

      // 2. Load accounts
      const { accounts: accs } = await socialAccountsService.getSocialAccounts(userId);
      setAccounts(accs);

      // 3. Load user settings
      const { settings } = await settingsService.getSettings(userId);
      if (settings) {
        const mode = settings.post_schedule_mode || '1_per_day';
        const slots = Array.isArray(settings.post_schedule) && settings.post_schedule.length > 0
          ? settings.post_schedule
          : ['09:00'];
        setScheduleSettings({ mode, slots });
      }

      // 4. Load posts
      const { posts: dbPosts } = await postsService.getPosts(userId);
      setPosts(dbPosts);
    } catch (err) {
      console.error('Erro ao carregar dados do Supabase:', err);
    } finally {
      setSupabaseLoading(false);
    }
  }, []);

  // Supabase Auth & Session Initialization
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setSupabaseLoading(false);
      return;
    }

    const initAuth = async () => {
      const sessionUser = await authService.getCurrentUser();
      if (sessionUser) {
        setCurrentUserSession({ id: sessionUser.id, email: sessionUser.email || '' });
        await loadSupabaseData(sessionUser.id);
      } else {
        setSupabaseLoading(false);
      }
    };

    initAuth();

    const subscription = authService.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setCurrentUserSession({ id: session.user.id, email: session.user.email || '' });
        await loadSupabaseData(session.user.id);
      } else {
        setCurrentUserSession(null);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, [loadSupabaseData]);

  // Handlers
  const handleSelectPostForEdit = (post: Post) => {
    setEditingPost(post);
    setActiveTab('edit');
  };

  const handleSavePost = async (updated: Post) => {
    setPosts(prev => prev.map(p => p.id === updated.id ? updated : p));
    
    // Save to Supabase if connected
    if (isSupabaseConfigured() && currentUserSession) {
      await postsService.updatePost(updated.id, updated);
    }
  };

  const handleSaveNewPost = async (newPost: Post) => {
    setPosts(prev => [newPost, ...prev]);

    // Save to Supabase if connected
    if (isSupabaseConfigured() && currentUserSession) {
      await postsService.createPost(currentUserSession.id, newPost);
    }

    // Add notification
    const notif: NotificationItem = {
      id: 'notif-' + Date.now(),
      title: 'Nova Publicação Agendada',
      message: `"${newPost.title}" foi programada para ${newPost.scheduledDate}.`,
      time: 'Agora mesmo',
      type: 'success',
      read: false,
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const handleSaveMultiplePosts = async (newPosts: Post[]) => {
    setPosts(prev => [...newPosts, ...prev]);

    // Save to Supabase if connected
    if (isSupabaseConfigured() && currentUserSession) {
      await postsService.createBulkPosts(currentUserSession.id, newPosts);
    }

    const notif: NotificationItem = {
      id: 'notif-' + Date.now(),
      title: `${newPosts.length} Publicações Agendadas em Lote`,
      message: `${newPosts.length} conteúdos foram programados com sucesso no banco de dados.`,
      time: 'Agora mesmo',
      type: 'success',
      read: false,
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const handleDeletePost = (post: Post) => {
    setDeleteModal({
      isOpen: true,
      title: 'Excluir publicação?',
      description: 'Esta ação não pode ser desfeita. Tem certeza que deseja excluir esta publicação permanentemente do banco?',
      onConfirm: async () => {
        setPosts(prev => prev.filter(p => p.id !== post.id));
        if (isSupabaseConfigured() && currentUserSession) {
          await postsService.deletePost(post.id);
        }
      },
    });
  };

  const handleRetryPost = async (post: Post) => {
    const updatedPost: Post = {
      ...post,
      status: 'agendado',
      errorMessage: undefined,
    };

    setPosts(prev => prev.map(p => p.id === post.id ? updatedPost : p));

    if (isSupabaseConfigured() && currentUserSession) {
      await postsService.updatePost(post.id, updatedPost);
    }
  };

  const handleOpenDirectImage = (callback: (media: MediaItem) => void) => {
    setDirectImageCallback(() => callback);
    setDirectImageModalOpen(true);
  };

  const handleOpenAiSuggestions = (currentCaption: string, onApply: (newCaption: string) => void) => {
    setAiCaptionState({ caption: currentCaption, onApply });
    setAiSuggestionsOpen(true);
  };

  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleRefreshData = () => {
    if (currentUserSession) {
      loadSupabaseData(currentUserSession.id);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FD] flex">
      {/* Fixed Left Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onOpenUpgrade={() => setShowUpgradeModal(true)}
        onOpenAuth={() => {
          setAuthMode('login');
          setShowAuthModal(true);
        }}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Sticky Header */}
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          user={user}
          notifications={notifications}
          onMarkAllRead={handleMarkAllRead}
          onOpenNewPost={() => setActiveTab('create')}
          onOpenHelp={() => setShowHelpModal(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        {/* Dynamic Screen View */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              posts={posts}
              setActiveTab={setActiveTab}
              onSelectPost={handleSelectPostForEdit}
              onOpenNewPost={() => setActiveTab('create')}
            />
          )}

          {activeTab === 'posts' && (
            <PostsListView
              posts={posts}
              setActiveTab={setActiveTab}
              onEditPost={handleSelectPostForEdit}
              onDeleteRequest={handleDeletePost}
              onRetryPost={handleRetryPost}
            />
          )}

          {activeTab === 'create' && (
            <CreatePostView
              userId={currentUserSession?.id}
              initialSchedule={scheduleSettings}
              onScheduleSettingsChange={setScheduleSettings}
              onSaveNewPost={handleSaveNewPost}
              onSaveMultiplePosts={handleSaveMultiplePosts}
              setActiveTab={setActiveTab}
              onOpenDirectImageModal={handleOpenDirectImage}
              onOpenAiSuggestions={handleOpenAiSuggestions}
            />
          )}

          {activeTab === 'bulk' && (
            <BulkScheduleView
              posts={posts}
              setPosts={setPosts}
              setActiveTab={setActiveTab}
              onEditPost={handleSelectPostForEdit}
            />
          )}

          {activeTab === 'edit' && (
            <PostEditorView
              post={editingPost || posts[0] || null}
              onSavePost={handleSavePost}
              setActiveTab={setActiveTab}
              onOpenDirectImageModal={handleOpenDirectImage}
              onOpenAiSuggestions={handleOpenAiSuggestions}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              posts={posts}
              setActiveTab={setActiveTab}
              onSelectPost={handleSelectPostForEdit}
              onNewPostWithDate={(dateStr) => {
                setActiveTab('create');
              }}
            />
          )}

          {activeTab === 'accounts' && (
            <ConnectedAccountsView
              accounts={accounts}
              setAccounts={setAccounts}
              userId={currentUserSession?.id}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              user={user}
              setUser={setUser}
              userId={currentUserSession?.id}
              scheduleSettings={scheduleSettings}
              onScheduleSettingsChange={setScheduleSettings}
              onRefreshData={handleRefreshData}
              onOpenDeleteModal={(title, desc, onConfirm) => {
                setDeleteModal({
                  isOpen: true,
                  title,
                  description: desc,
                  onConfirm,
                });
              }}
            />
          )}
        </main>
      </div>

      {/* Global Modals */}
      {/* 1. Direct Image URL Importer Modal */}
      <DirectImageModal
        isOpen={directImageModalOpen}
        onClose={() => setDirectImageModalOpen(false)}
        onAddMedia={(media) => {
          if (directImageCallback) directImageCallback(media);
        }}
      />

      {/* 2. AI Suggestions Modal */}
      <AiSuggestionsModal
        isOpen={aiSuggestionsOpen}
        onClose={() => setAiSuggestionsOpen(false)}
        currentCaption={aiCaptionState.caption}
        onApplyCaption={aiCaptionState.onApply}
      />

      {/* 3. Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        title={deleteModal.title}
        description={deleteModal.description}
        onClose={() => setDeleteModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={deleteModal.onConfirm}
      />

      {/* 4. Upgrade Pro Modal */}
      <UpgradeProModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        isPro={user.isPro}
        onUpgradeSuccess={() => {
          setUser(prev => ({ ...prev, isPro: true }));
        }}
      />

      {/* 5. Help & Support Modal */}
      <HelpSupportModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
      />

      {/* 6. Auth Modal */}
      {showAuthModal && (
        <AuthView
          initialMode={authMode}
          onLoginSuccess={(userData) => {
            if (userData) {
              setUser(prev => ({ ...prev, name: userData.name, email: userData.email }));
              if (userData.id) {
                setCurrentUserSession({ id: userData.id, email: userData.email });
                loadSupabaseData(userData.id);
              }
            }
            setShowAuthModal(false);
          }}
          onClose={() => setShowAuthModal(false)}
        />
      )}
    </div>
  );
}

export default App;
