import React, { useState, useEffect } from 'react';
import { ArrowLeft, Bell, Moon, Shield, Lock, Send, Info, Github, Globe, User, Camera, Check, Copy, Key, ChevronRight, Image as ImageIcon } from 'lucide-react';
import { UserProfile } from '../types';
import { updateUser } from '../services/firebase';

interface ScreenProps {
  onBack: () => void;
  currentUser?: UserProfile;
  onUserUpdate?: (user: UserProfile) => void;
  onNavigate?: (screen: string) => void;
}

interface BackgroundScreenProps extends ScreenProps {
  onUpdateBackground?: (bg: string | null) => void;
}

// --- Wrapper for consistent layout ---
const ScreenWrapper: React.FC<{ title: string; onBack: () => void; children: React.ReactNode }> = ({ title, onBack, children }) => (
  <div className="absolute inset-0 bg-gray-100 dark:bg-telegram-dark-bg z-30 flex flex-col animate-[slideIn_0.2s_ease-out] transition-colors duration-200">
    <div className="bg-white dark:bg-telegram-dark-element px-4 py-3 shadow-sm border-b border-gray-200 dark:border-gray-900 flex items-center gap-4 sticky top-0 z-40 transition-colors duration-200">
      <button onClick={onBack} className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-telegram-dark-hover rounded-full text-gray-600 dark:text-gray-300">
        <ArrowLeft size={24} />
      </button>
      <h2 className="text-xl font-bold text-gray-800 dark:text-white">{title}</h2>
    </div>
    <div className="flex-1 overflow-y-auto">
      {children}
    </div>
  </div>
);

// --- Profile Screen ---
export const ProfileScreen: React.FC<ScreenProps> = ({ onBack, currentUser, onUserUpdate }) => {
  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  // Use shareId if available (Real Firebase), otherwise fallback to uid (Mock/Legacy)
  const displayId = currentUser?.shareId || currentUser?.uid;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !currentUser) return;
    
    setLoading(true);
    try {
      await updateUser(displayName);
      if (onUserUpdate) {
        onUserUpdate({ ...currentUser, displayName });
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyId = () => {
    if (displayId) {
      navigator.clipboard.writeText(displayId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getInitials = (name: string) => name.substring(0, 2).toUpperCase();

  return (
    <ScreenWrapper title="Edit Profile" onBack={onBack}>
      <div className="p-4">
        <div className="bg-white dark:bg-telegram-dark-element rounded-xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden transition-colors duration-200">
          {/* Header / Cover */}
          <div className="h-24 bg-gradient-to-r from-telegram-primary to-blue-400"></div>
          
          <div className="px-6 pb-6 relative">
            {/* Avatar */}
            <div className="relative -mt-12 mb-4 inline-block">
               <div className="w-24 h-24 bg-white dark:bg-telegram-dark-element rounded-full p-1 shadow-lg transition-colors">
                 <div className="w-full h-full bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center text-3xl font-bold text-gray-500 dark:text-gray-300 overflow-hidden">
                   {currentUser?.displayName ? getInitials(currentUser.displayName) : <User size={40} />}
                 </div>
               </div>
               <button className="absolute bottom-1 right-1 bg-telegram-primary text-white p-2 rounded-full shadow-md hover:bg-telegram-primaryDark transition-colors">
                 <Camera size={16} />
               </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Display Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-telegram-primary focus:border-transparent outline-none transition-all bg-white dark:bg-telegram-dark-input dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Email (Read Only)</label>
                 <div className="w-full px-4 py-3 bg-gray-50 dark:bg-telegram-dark-hover border border-gray-200 dark:border-gray-700 rounded-xl text-gray-500 dark:text-gray-400 flex items-center gap-3">
                   <span className="text-gray-400">@</span>
                   {currentUser?.email}
                 </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">User ID (Share this to chat)</label>
                <div 
                  onClick={handleCopyId}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-telegram-dark-hover border border-gray-200 dark:border-gray-700 rounded-xl text-gray-500 dark:text-gray-400 flex items-center justify-between cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors group"
                >
                   <div className="flex items-center gap-3 overflow-hidden">
                     <Key size={18} className="text-gray-400 shrink-0" />
                     <span className="truncate text-lg font-mono tracking-wider font-semibold">{displayId}</span>
                   </div>
                   <div className="text-telegram-primary flex items-center gap-1 text-xs font-bold">
                      {copied ? <Check size={16} /> : <Copy size={16} className="opacity-0 group-hover:opacity-100 transition-opacity" />}
                      {copied ? 'COPIED' : ''}
                   </div>
                 </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading || displayName === currentUser?.displayName}
                  className={`
                    w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2
                    ${success 
                      ? 'bg-green-500 text-white' 
                      : 'bg-telegram-primary hover:bg-telegram-primaryDark text-white'
                    }
                    ${(loading || displayName === currentUser?.displayName) && !success ? 'opacity-50 cursor-not-allowed' : ''}
                  `}
                >
                  {loading ? (
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : success ? (
                    <>
                      <Check size={20} />
                      Saved!
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </ScreenWrapper>
  );
};

// --- Settings Screen ---
export const SettingsScreen: React.FC<ScreenProps> = ({ onBack, currentUser, onNavigate }) => {
  const [notifications, setNotifications] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    // Initialize state from storage/DOM
    const isDark = document.documentElement.classList.contains('dark') || localStorage.getItem('theme') === 'dark';
    setDarkMode(isDark);
    if (isDark) document.documentElement.classList.add('dark');

    const notifs = localStorage.getItem('notifications') === 'true';
    setNotifications(notifs);
  }, []);

  const handleNotificationToggle = () => {
    const newValue = !notifications;
    setNotifications(newValue);
    localStorage.setItem('notifications', String(newValue));
    
    if (newValue) {
      if (!("Notification" in window)) {
        alert("This browser does not support desktop notifications");
      } else if (Notification.permission !== "granted") {
        Notification.requestPermission();
      }
    }
  };

  const handleDarkModeToggle = () => {
    const newValue = !darkMode;
    setDarkMode(newValue);
    if (newValue) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    <ScreenWrapper title="Settings" onBack={onBack}>
      <div className="p-4 space-y-6">
        {/* Account Section */}
        <div className="bg-white dark:bg-telegram-dark-element rounded-xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 transition-colors">
          <h3 className="text-sm font-bold text-telegram-primary uppercase tracking-wider mb-3">Account</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-1">
              <span className="text-gray-900 dark:text-white font-medium">{currentUser?.displayName || 'User'}</span>
              <span className="text-sm text-telegram-primary cursor-pointer hover:underline">Edit</span>
            </div>
            <div className="flex items-center justify-between py-1 border-t border-gray-50 dark:border-gray-700 pt-3">
               <span className="text-gray-500 dark:text-gray-400">{currentUser?.email}</span>
            </div>
          </div>
        </div>

        {/* Preferences */}
        <div className="bg-white dark:bg-telegram-dark-element rounded-xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden transition-colors">
          <h3 className="text-sm font-bold text-telegram-primary uppercase tracking-wider p-4 pb-2">Preferences</h3>
          <div className="divide-y divide-gray-50 dark:divide-gray-800">
             <SettingsItem 
              icon={<ImageIcon size={20} />} 
              label="Chat Background" 
              value="Default"
              onClick={() => onNavigate && onNavigate('chat_background')}
            />
            <SettingsItem 
              icon={<Bell size={20} />} 
              label="Notifications" 
              isToggle 
              isChecked={notifications}
              onToggle={handleNotificationToggle}
            />
            <SettingsItem icon={<Lock size={20} />} label="Privacy & Security" />
            <SettingsItem 
              icon={<Moon size={20} />} 
              label="Dark Mode" 
              isToggle 
              isChecked={darkMode}
              onToggle={handleDarkModeToggle}
            />
            <SettingsItem icon={<Globe size={20} />} label="Language" value="English" />
          </div>
        </div>
      </div>
    </ScreenWrapper>
  );
};

// --- Chat Background Screen ---
export const ChatBackgroundScreen: React.FC<BackgroundScreenProps> = ({ onBack, onUpdateBackground }) => {
  const colors = [
    '#8Eaab4', // Default Blue Grey
    '#95bfa7', // Sage Green
    '#d6a67f', // Warm Beige
    '#ce96a7', // Dusty Pink
    '#6c8ebf', // Blue
    '#8b7fa8', // Purple
    '#a87f7f', // Reddish
    '#7f9ea8', // Teal
  ];

  const images = [
    'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80', // Night Sky
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80', // Landscape
    'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80', // Abstract
    'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80'  // Gradient
  ];

  const handleSelect = (bg: string | null) => {
    if (onUpdateBackground) onUpdateBackground(bg);
  };

  return (
    <ScreenWrapper title="Chat Background" onBack={onBack}>
      <div className="p-4 space-y-6">
        
        {/* Reset Option */}
        <button 
          onClick={() => handleSelect(null)}
          className="w-full py-3 bg-white dark:bg-telegram-dark-element border border-gray-200 dark:border-gray-700 rounded-xl text-gray-700 dark:text-gray-200 font-semibold shadow-sm hover:bg-gray-50 dark:hover:bg-telegram-dark-hover transition-colors"
        >
          Reset to Default
        </button>

        {/* Colors Section */}
        <div>
          <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 px-1">Colors (with Pattern)</h3>
          <div className="grid grid-cols-4 gap-4">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => handleSelect(color)}
                className="aspect-square rounded-full shadow-sm hover:scale-105 transition-transform border-2 border-white dark:border-gray-700"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        {/* Images Section */}
        <div>
          <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 px-1">Wallpapers</h3>
          <div className="grid grid-cols-2 gap-4">
            {images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => handleSelect(img)}
                className="aspect-video rounded-xl shadow-sm hover:opacity-90 transition-opacity overflow-hidden border border-gray-200 dark:border-gray-700 relative group"
              >
                <img src={img} alt="Background" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
              </button>
            ))}
          </div>
        </div>

      </div>
    </ScreenWrapper>
  );
};

const SettingsItem: React.FC<{ 
  icon: React.ReactNode, 
  label: string, 
  value?: string, 
  isToggle?: boolean,
  isChecked?: boolean,
  onToggle?: () => void,
  onClick?: () => void
}> = ({ icon, label, value, isToggle, isChecked, onToggle, onClick }) => (
  <div 
    className="flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-telegram-dark-hover cursor-pointer transition-colors"
    onClick={isToggle ? onToggle : onClick}
  >
    <div className="flex items-center gap-3 text-gray-700 dark:text-gray-200">
      {icon}
      <span>{label}</span>
    </div>
    {isToggle ? (
      <div className={`w-10 h-6 rounded-full relative transition-colors duration-200 ease-in-out ${isChecked ? 'bg-telegram-primary' : 'bg-gray-200 dark:bg-gray-600'}`}>
        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ease-in-out ${isChecked ? 'translate-x-5' : 'translate-x-1'}`} />
      </div>
    ) : (
      <div className="flex items-center gap-2">
         {value && <span className="text-sm text-gray-400 font-medium">{value}</span>}
         {!isToggle && onClick && <ChevronRight size={16} className="text-gray-400" />}
      </div>
    )}
  </div>
);

// --- Help / About Screen ---
export const HelpScreen: React.FC<ScreenProps> = ({ onBack }) => (
  <ScreenWrapper title="Help & About" onBack={onBack}>
    <div className="flex flex-col items-center pt-10 pb-6 px-6 text-center">
       <div className="w-20 h-20 bg-telegram-primary rounded-2xl flex items-center justify-center mb-6 shadow-lg rotate-3">
          <Info size={40} className="text-white" />
       </div>
       <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">TeleChat</h3>
       <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-xs">
         Version 1.0.0<br/>
         A minimal, secure, and fast messaging application built with React and Firebase.
       </p>

       <div className="w-full max-w-sm bg-white dark:bg-telegram-dark-element rounded-xl shadow-sm border border-gray-100 dark:border-gray-800 divide-y divide-gray-50 dark:divide-gray-800 overflow-hidden text-left transition-colors">
          <button className="w-full px-4 py-4 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-telegram-dark-hover transition-colors">
            <Info size={20} className="text-blue-500" />
            <span className="font-medium dark:text-gray-200">TeleChat FAQ</span>
          </button>
          <button className="w-full px-4 py-4 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-telegram-dark-hover transition-colors">
            <Shield size={20} className="text-green-500" />
            <span className="font-medium dark:text-gray-200">Privacy Policy</span>
          </button>
          <button className="w-full px-4 py-4 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-telegram-dark-hover transition-colors">
            <Github size={20} className="text-gray-800 dark:text-white" />
            <span className="font-medium dark:text-gray-200">Source Code</span>
          </button>
       </div>
    </div>
  </ScreenWrapper>
);

// --- Feedback Screen ---
export const FeedbackScreen: React.FC<ScreenProps> = ({ onBack }) => {
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    setTimeout(() => {
      setSent(false);
      setText('');
      onBack();
    }, 2000);
  };

  return (
    <ScreenWrapper title="Feedback" onBack={onBack}>
       <div className="p-4">
         {sent ? (
           <div className="flex flex-col items-center justify-center py-20 animate-[fadeIn_0.5s]">
             <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
               <Send size={32} />
             </div>
             <h3 className="text-xl font-bold text-gray-800 dark:text-white">Thank You!</h3>
             <p className="text-gray-500 dark:text-gray-400 text-center mt-2">Your feedback helps us improve TeleChat.</p>
           </div>
         ) : (
           <form onSubmit={handleSubmit} className="space-y-4">
             <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl text-blue-800 dark:text-blue-200 text-sm border border-blue-100 dark:border-blue-900">
               We would love to hear your thoughts, suggestions, or bug reports.
             </div>
             <div>
               <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Your Message</label>
               <textarea
                 required
                 className="w-full h-40 p-4 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-telegram-primary focus:border-transparent outline-none transition-all resize-none bg-white dark:bg-telegram-dark-input dark:text-white"
                 placeholder="Tell us what you think..."
                 value={text}
                 onChange={(e) => setText(e.target.value)}
               />
             </div>
             <button
               type="submit"
               disabled={!text.trim()}
               className="w-full py-3 bg-telegram-primary hover:bg-telegram-primaryDark text-white font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
             >
               <Send size={20} />
               Send Feedback
             </button>
           </form>
         )}
       </div>
    </ScreenWrapper>
  );
};