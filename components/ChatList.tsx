import React, { useEffect, useState } from 'react';
import { subscribeToGroups, logout, isMockMode } from '../services/firebase';
import { UserProfile, ChatGroup } from '../types';
import { CreateGroupModal } from './CreateGroupModal';
import { Plus, Search, Database, MessageCircle, Menu } from 'lucide-react';
import { format } from 'date-fns';
import { SideMenu } from './SideMenu';
import { SettingsScreen, HelpScreen, FeedbackScreen, ProfileScreen, ChatBackgroundScreen } from './MenuScreens';

interface Props {
  currentUser: UserProfile;
  onSelectGroup: (group: ChatGroup) => void;
  selectedGroupId?: string;
  onUserUpdate: (user: UserProfile) => void;
  onUpdateBackground: (bg: string | null) => void;
}

export const ChatList: React.FC<Props> = ({ currentUser, onSelectGroup, selectedGroupId, onUserUpdate, onUpdateBackground }) => {
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Menu States
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeScreen, setActiveScreen] = useState<string>('home');

  useEffect(() => {
    const unsubscribe = subscribeToGroups((fetchedGroups) => {
      setGroups(fetchedGroups);
    });
    return () => unsubscribe();
  }, []);

  const filteredGroups = groups.filter(g => 
    g.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getInitials = (name: string) => name.substring(0, 2).toUpperCase();

  const formatTime = (timestamp?: number) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    // If today, show HH:mm, else show date
    if (new Date().toDateString() === date.toDateString()) {
      return format(date, 'HH:mm');
    }
    return format(date, 'MMM d');
  };

  const handleNavigate = (screen: string) => {
    setActiveScreen(screen);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-telegram-dark-element relative transition-colors duration-200">
      {/* Side Menu Drawer */}
      <SideMenu 
        isOpen={isMenuOpen} 
        onClose={() => setIsMenuOpen(false)} 
        currentUser={currentUser}
        onNavigate={handleNavigate}
        onLogout={logout}
      />

      {/* Screen Overlays */}
      {activeScreen === 'profile' && (
        <ProfileScreen 
          onBack={() => setActiveScreen('home')} 
          currentUser={currentUser} 
          onUserUpdate={onUserUpdate}
        />
      )}
      {activeScreen === 'settings' && (
        <SettingsScreen 
          onBack={() => setActiveScreen('home')} 
          currentUser={currentUser} 
          onNavigate={handleNavigate}
        />
      )}
      {activeScreen === 'chat_background' && (
        <ChatBackgroundScreen 
          onBack={() => setActiveScreen('settings')} 
          onUpdateBackground={onUpdateBackground}
        />
      )}
      {activeScreen === 'help' && (
        <HelpScreen onBack={() => setActiveScreen('home')} />
      )}
      {activeScreen === 'feedback' && (
        <FeedbackScreen onBack={() => setActiveScreen('home')} />
      )}

      {/* Header */}
      <div className="px-4 py-3 bg-white dark:bg-telegram-dark-element border-b border-gray-100 dark:border-gray-800 flex items-center justify-between shrink-0 h-16 transition-colors duration-200">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsMenuOpen(true)}
            className="p-2 -ml-2 text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-telegram-dark-hover rounded-full transition-colors focus:outline-none"
            aria-label="Open menu"
          >
            <Menu size={26} />
          </button>
          
          <div className="flex items-center gap-3 pl-1">
            <div className="w-9 h-9 bg-black dark:bg-white/10 rounded-full flex items-center justify-center shrink-0 shadow-sm">
              <MessageCircle size={20} className="text-white" />
            </div>
            <div className="flex flex-col justify-center">
              <h1 className="text-xl font-bold text-gray-900 dark:text-white leading-none tracking-tight">TeleChat</h1>
              {isMockMode && (
                <span className="text-[10px] uppercase font-bold text-orange-500 flex items-center gap-1 mt-0.5">
                  <Database size={8} /> Demo Mode
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="px-4 py-2 shrink-0 bg-white dark:bg-telegram-dark-element transition-colors duration-200">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
          <input 
            type="text" 
            placeholder="Search" 
            className="w-full bg-gray-100 dark:bg-telegram-dark-input text-gray-800 dark:text-white pl-9 pr-4 py-2 rounded-full text-sm focus:bg-white dark:focus:bg-telegram-dark-input focus:ring-2 focus:ring-telegram-primary outline-none transition-all placeholder-gray-500 dark:placeholder-gray-400"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {filteredGroups.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-gray-400">
            <p className="text-sm">No groups found</p>
          </div>
        ) : (
          filteredGroups.map(group => (
            <div
              key={group.id}
              onClick={() => onSelectGroup(group)}
              className={`
                px-4 py-3 cursor-pointer flex items-center gap-3 transition-colors
                ${selectedGroupId === group.id 
                  ? 'bg-telegram-primary/10 dark:bg-telegram-primary/20' 
                  : 'hover:bg-gray-50 dark:hover:bg-telegram-dark-hover'
                }
              `}
            >
              <div className={`
                w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0
                ${selectedGroupId === group.id ? 'bg-telegram-primary' : 'bg-gradient-to-br from-blue-400 to-blue-600'}
              `}>
                {getInitials(group.name)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-0.5">
                  <h3 className="font-semibold text-gray-900 dark:text-white truncate pr-2">{group.name}</h3>
                  <span className="text-xs text-gray-400 shrink-0">{formatTime(group.lastMessageTime)}</span>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                  {group.lastMessage || <span className="italic text-gray-400">No messages yet</span>}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Floating Action Button */}
      <div className="absolute bottom-6 right-6 md:absolute md:bottom-6 md:right-6 z-20">
        <button
          onClick={() => setShowCreateModal(true)}
          className="w-14 h-14 bg-telegram-primary hover:bg-telegram-primaryDark text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
        >
          <Plus size={28} />
        </button>
      </div>

      {showCreateModal && (
        <CreateGroupModal
          currentUser={currentUser}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
};