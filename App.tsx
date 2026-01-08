import React, { useState, useEffect } from 'react';
import { Auth } from './components/Auth';
import { ChatList } from './components/ChatList';
import { ChatWindow } from './components/ChatWindow';
import { onAuthStateChange } from './services/firebase';
import { UserProfile, ChatGroup } from './types';
import { Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState<ChatGroup | null>(null);
  
  // Initialize background from local storage or default
  const [chatBackground, setChatBackground] = useState<string | null>(() => {
    return localStorage.getItem('chat_bg');
  });

  useEffect(() => {
    // onAuthStateChange handles its own errors or uses mock
    const unsubscribe = onAuthStateChange((currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSelectGroup = (group: ChatGroup) => {
    setSelectedGroup(group);
  };

  const handleBack = () => {
    setSelectedGroup(null);
  };
  
  const handleUserUpdate = (updatedUser: UserProfile) => {
    setUser(updatedUser);
  };

  const handleBackgroundUpdate = (bg: string | null) => {
    setChatBackground(bg);
    if (bg) {
      localStorage.setItem('chat_bg', bg);
    } else {
      localStorage.removeItem('chat_bg');
    }
  };

  // Compute background style dynamically
  const getBackgroundStyle = () => {
    // Default style
    const defaultStyle = {
       backgroundColor: '#8Eaab4',
       backgroundImage: 'url("https://web.telegram.org/img/bg_0.png")', 
       backgroundBlendMode: 'overlay',
       backgroundSize: '400px'
    };

    if (!chatBackground) return defaultStyle;

    // Check if it's an image URL (heuristic)
    if (chatBackground.startsWith('http') || chatBackground.startsWith('url') || chatBackground.startsWith('/')) {
       return {
         backgroundImage: `url(${chatBackground})`,
         backgroundSize: 'cover',
         backgroundPosition: 'center',
         backgroundRepeat: 'no-repeat'
       };
    } 

    // Assume color - apply pattern overlay
    return {
       backgroundColor: chatBackground,
       backgroundImage: 'url("https://web.telegram.org/img/bg_0.png")', 
       backgroundBlendMode: 'overlay',
       backgroundSize: '400px'
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-telegram-bg dark:bg-telegram-dark-bg">
        <Loader2 className="w-10 h-10 text-telegram-primary animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <div className="flex h-full overflow-hidden bg-telegram-bg dark:bg-telegram-dark-bg max-w-7xl mx-auto shadow-2xl relative transition-colors duration-200">
      {/* Sidebar / Mobile List View */}
      <div 
        className={`
          flex-col w-full md:w-80 lg:w-96 bg-white dark:bg-telegram-dark-element border-r border-gray-200 dark:border-gray-800 h-full z-10 transition-colors duration-200
          ${selectedGroup ? 'hidden md:flex' : 'flex'}
        `}
      >
        <ChatList 
          currentUser={user} 
          onSelectGroup={handleSelectGroup} 
          selectedGroupId={selectedGroup?.id} 
          onUserUpdate={handleUserUpdate}
          onUpdateBackground={handleBackgroundUpdate}
        />
      </div>

      {/* Main Chat Area */}
      <div 
        className={`
          flex-1 flex-col h-full relative transition-colors duration-200
          ${!selectedGroup ? 'hidden md:flex' : 'flex'}
        `}
        style={getBackgroundStyle()}
      >
        {selectedGroup ? (
          <ChatWindow 
            currentUser={user} 
            group={selectedGroup} 
            onBack={handleBack} 
          />
        ) : (
          <div className="hidden md:flex flex-col items-center justify-center h-full text-white/50 select-none">
             <div className="bg-black/20 p-4 rounded-full mb-4">
                <span className="text-4xl">👋</span>
             </div>
             <p className="text-sm font-medium bg-black/20 px-4 py-1 rounded-full">Select a chat to start messaging</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;