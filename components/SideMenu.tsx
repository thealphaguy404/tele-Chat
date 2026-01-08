import React from 'react';
import { UserProfile } from '../types';
import { Home, Settings, HelpCircle, MessageSquare, LogOut, User, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onNavigate: (screen: string) => void;
  onLogout: () => void;
}

export const SideMenu: React.FC<Props> = ({ isOpen, onClose, currentUser, onNavigate, onLogout }) => {
  const getInitials = (name: string) => name.substring(0, 2).toUpperCase();

  const handleNav = (screen: string) => {
    onNavigate(screen);
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/50 z-40 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div 
        className={`
          fixed top-0 left-0 bottom-0 w-[280px] bg-white dark:bg-telegram-dark-element z-50 shadow-2xl transform transition-transform duration-300 ease-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Header - User Info */}
        <div className="bg-telegram-primary dark:bg-telegram-dark-element dark:border-b dark:border-gray-800 p-6 text-white cursor-pointer" onClick={() => handleNav('profile')}>
          <div className="flex justify-between items-start mb-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-xl font-bold border-2 border-white/30">
              {currentUser.displayName ? getInitials(currentUser.displayName) : <User />}
            </div>
            <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="p-1 hover:bg-white/20 rounded-full transition-colors">
              <X size={20} />
            </button>
          </div>
          <div>
            <h3 className="font-bold text-lg truncate">{currentUser.displayName || 'User'}</h3>
            <p className="text-blue-100 text-sm truncate">{currentUser.email}</p>
          </div>
        </div>

        {/* Menu Items */}
        <div className="py-2 bg-white dark:bg-telegram-dark-element h-full">
          <MenuItem 
            icon={<Home size={22} />} 
            label="Home" 
            onClick={() => handleNav('home')} 
          />
          <MenuItem 
            icon={<User size={22} />} 
            label="My Profile" 
            onClick={() => handleNav('profile')} 
          />
          <MenuItem 
            icon={<Settings size={22} />} 
            label="Settings" 
            onClick={() => handleNav('settings')} 
          />
          <MenuItem 
            icon={<HelpCircle size={22} />} 
            label="Help / About" 
            onClick={() => handleNav('help')} 
          />
          <MenuItem 
            icon={<MessageSquare size={22} />} 
            label="Feedback" 
            onClick={() => handleNav('feedback')} 
          />
          <div className="my-2 border-t border-gray-100 dark:border-gray-800" />
          <MenuItem 
            icon={<LogOut size={22} />} 
            label="Logout" 
            onClick={() => { onClose(); onLogout(); }} 
            danger
          />
        </div>

        {/* Footer */}
        <div className="absolute bottom-6 left-0 right-0 text-center text-xs text-gray-400">
          TeleChat v1.0.0
        </div>
      </div>
    </>
  );
};

interface MenuItemProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

const MenuItem: React.FC<MenuItemProps> = ({ icon, label, onClick, danger }) => (
  <button 
    onClick={onClick}
    className={`
      w-full px-6 py-4 flex items-center gap-4 transition-colors
      ${danger 
        ? 'text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10' 
        : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-telegram-dark-hover'
      }
    `}
  >
    <span className="opacity-70">{icon}</span>
    <span className="font-medium text-[15px]">{label}</span>
  </button>
);