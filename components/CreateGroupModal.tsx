import React, { useState } from 'react';
import { createGroup, findUserByUid } from '../services/firebase';
import { UserProfile } from '../types';
import { X, Users, Search, UserPlus } from 'lucide-react';

interface Props {
  currentUser: UserProfile;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateGroupModal: React.FC<Props> = ({ currentUser, onClose, onSuccess }) => {
  const [activeTab, setActiveTab] = useState<'group' | 'user'>('group');
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    setError('');
    setLoading(true);

    try {
      if (activeTab === 'group') {
        // Create new group
        await createGroup(inputValue, currentUser);
        onSuccess();
      } else {
        // Find user by ID and create a "direct" chat
        const targetUser = await findUserByUid(inputValue.trim());
        
        if (targetUser) {
          // Check if trying to chat with self
          if (targetUser.uid === currentUser.uid) {
             setError("You cannot chat with yourself here.");
          } else {
             // Create a group named "Me & Them"
             const groupName = `${currentUser.displayName} & ${targetUser.displayName}`;
             await createGroup(groupName, currentUser);
             onSuccess();
          }
        } else {
          setError("User ID not found. Check the ID and try again.");
        }
      }
    } catch (error) {
      console.error("Operation failed", error);
      setError("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-telegram-dark-element w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-[fadeIn_0.2s_ease-out] transition-colors duration-200">
        <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">New Chat</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-telegram-dark-hover transition-colors">
            <X size={20} />
          </button>
        </div>
        
        {/* Tabs */}
        <div className="flex p-2 gap-2 bg-gray-50 dark:bg-black/20">
          <button 
            type="button"
            onClick={() => { setActiveTab('group'); setInputValue(''); setError(''); }}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2 ${
              activeTab === 'group' 
                ? 'bg-white dark:bg-telegram-dark-input text-telegram-primary shadow-sm' 
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/5'
            }`}
          >
            <Users size={16} /> New Group
          </button>
          <button 
            type="button"
            onClick={() => { setActiveTab('user'); setInputValue(''); setError(''); }}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2 ${
              activeTab === 'user' 
                ? 'bg-white dark:bg-telegram-dark-input text-telegram-primary shadow-sm' 
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/5'
            }`}
          >
            <Search size={16} /> Find User
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-telegram-primary/10 dark:bg-telegram-primary/20 rounded-full flex items-center justify-center">
              {activeTab === 'group' ? (
                 <Users className="w-8 h-8 text-telegram-primary" />
              ) : (
                 <UserPlus className="w-8 h-8 text-telegram-primary" />
              )}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {activeTab === 'group' ? 'Group Name' : 'User ID'}
            </label>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-telegram-primary focus:border-transparent outline-none transition-all bg-white dark:bg-telegram-dark-input dark:text-white"
              placeholder={activeTab === 'group' ? "e.g., Weekend Plans" : "Paste User ID here..."}
              autoFocus
            />
            {error && (
              <p className="text-red-500 text-xs mt-2 pl-1">{error}</p>
            )}
            {activeTab === 'user' && !error && (
              <p className="text-gray-400 text-xs mt-2 pl-1">
                Enter the User ID found in their profile settings.
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-telegram-dark-hover rounded-lg transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!inputValue.trim() || loading}
              className="flex-1 px-4 py-2 bg-telegram-primary hover:bg-telegram-primaryDark text-white rounded-lg transition-colors font-medium disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? (
                 <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                 activeTab === 'group' ? 'Create Group' : 'Start Chat'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};