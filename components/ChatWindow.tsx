import React, { useEffect, useState, useRef } from 'react';
import { subscribeToMessages, sendMessage, updateMessageStatus } from '../services/firebase';
import { UserProfile, ChatGroup, Message } from '../types';
import { ArrowLeft, Send, MoreVertical, Smile, Check, CheckCheck } from 'lucide-react';
import { format } from 'date-fns';

interface Props {
  currentUser: UserProfile;
  group: ChatGroup;
  onBack: () => void;
}

export const ChatWindow: React.FC<Props> = ({ currentUser, group, onBack }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [pendingMessages, setPendingMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Subscribe to messages from Firebase
    const unsubscribe = subscribeToMessages(group.id, (msgs) => {
      setMessages(msgs);
      
      // LOGIC: Update incoming messages from 'sent' to 'delivered' or 'seen'
      msgs.forEach(msg => {
        // If message is from someone else and status isn't seen yet
        if (msg.senderId !== currentUser.uid) {
           if (msg.status === 'sent') {
             // Mark as delivered immediately (simulation of reaching device)
             updateMessageStatus(group.id, msg.id, 'delivered');
             // And since we are viewing it, mark as seen
             updateMessageStatus(group.id, msg.id, 'seen');
           } else if (msg.status === 'delivered') {
             // If already delivered, just mark seen
             updateMessageStatus(group.id, msg.id, 'seen');
           }
        }
      });
    });
    return () => unsubscribe();
  }, [group.id, currentUser.uid]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pendingMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const text = inputText.trim();
    setInputText('');

    // create optimistic message
    const tempId = 'temp_' + Date.now();
    const optimisticMsg: Message = {
      id: tempId,
      text,
      senderId: currentUser.uid,
      senderName: currentUser.displayName || 'Me',
      timestamp: Date.now(),
      status: 'sending'
    };
    
    setPendingMessages(prev => [...prev, optimisticMsg]);

    try {
      await sendMessage(group.id, text, currentUser);
      // Remove from pending once sent (real one comes via subscription)
      setPendingMessages(prev => prev.filter(m => m.id !== tempId));
    } catch (error) {
      console.error("Failed to send", error);
      // Could allow retry here
    }
  };

  const formatMessageTime = (timestamp: number) => {
    return format(new Date(timestamp), 'HH:mm');
  };

  // Helper to render Status Icon
  const StatusIcon = ({ status, senderName }: { status?: string, senderName: string }) => {
    if (status === 'sending') {
      return <div className="w-3 h-3 border-2 border-telegram-primaryDark/50 rounded-full" title="Sending..." />;
    }
    if (status === 'sent') {
      return <Check size={14} className="text-telegram-primaryDark" title="Sent" />;
    }
    if (status === 'delivered') {
      return <CheckCheck size={14} className="text-telegram-primaryDark" title="Delivered" />;
    }
    if (status === 'seen') {
      // Small Avatar for "Seen" (Messenger style)
      // We generate initials from senderName (or could use photoURL if available in future)
      // Note: In Messenger, this is the RECIPIENT's face. 
      // Since we don't have the other user's profile easily here, we'll use a generic "Seen" avatar or initials of the other person if we knew them.
      // For this minimal app, we use a generic small user circle or initials of the recipient.
      // But we only have 'senderName'. 
      // Compromise: Show a small filled circle with a check, or just the user's avatar who saw it.
      // Since we can't easily get the other user's photo here without extra fetch, 
      // let's use a small filled circle with the recipient's initial if we could guess it, or just a generic "read" face.
      
      // Actually, standard UI for "read" in this context without specific user photo:
      // Just show the recipient's avatar. Since we don't know exactly WHO read it in a group (without complex logic),
      // we will simulate the "Other Person" saw it.
      return (
         <div className="w-3.5 h-3.5 bg-gray-400 rounded-full overflow-hidden border border-white" title="Seen">
           {/* Placeholder for recipient avatar */}
           <div className="w-full h-full bg-gray-300 flex items-center justify-center text-[8px] text-white font-bold">
             ✓
           </div>
         </div>
      );
    }
    return null;
  };

  // Merge real and pending messages for display
  const allMessages = [...messages, ...pendingMessages];

  return (
    <div className="flex flex-col h-full w-full">
      {/* Header */}
      <div className="bg-white dark:bg-telegram-dark-element px-4 py-2 border-b border-gray-200 dark:border-gray-900 flex items-center justify-between shrink-0 shadow-sm z-10 transition-colors duration-200">
        <div className="flex items-center gap-2">
          <button 
            onClick={onBack}
            className="md:hidden p-2 -ml-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-telegram-dark-hover rounded-full transition-colors"
          >
            <ArrowLeft size={24} />
          </button>
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-200 font-bold text-sm">
                {group.name.substring(0, 2).toUpperCase()}
             </div>
             <div>
               <h2 className="font-bold text-gray-900 dark:text-white leading-tight">{group.name}</h2>
               <p className="text-xs text-gray-500 dark:text-gray-400">{messages.length} messages</p>
             </div>
          </div>
        </div>
        <button className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-telegram-dark-hover rounded-full transition-colors">
          <MoreVertical size={20} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2 no-scrollbar">
        {allMessages.map((msg, index) => {
          const isMe = msg.senderId === currentUser.uid;
          const isSequence = index > 0 && allMessages[index - 1].senderId === msg.senderId;

          return (
            <div 
              key={msg.id} 
              className={`flex w-full ${isMe ? 'justify-end' : 'justify-start'} ${isSequence ? 'mt-1' : 'mt-3'}`}
            >
              <div 
                className={`
                  max-w-[85%] md:max-w-[65%] px-3 py-1.5 rounded-lg shadow-sm relative text-[15px] group
                  ${isMe 
                    ? 'bg-telegram-messageSelf dark:bg-telegram-dark-messageSelf text-black dark:text-white rounded-tr-none' 
                    : 'bg-telegram-messageOther dark:bg-telegram-dark-messageOther text-black dark:text-white rounded-tl-none'
                  }
                `}
              >
                {!isMe && !isSequence && (
                  <p className="text-xs font-semibold text-telegram-primaryDark dark:text-telegram-primary mb-0.5">
                    {msg.senderName}
                  </p>
                )}
                <div className="flex flex-wrap items-end gap-x-2">
                  <span className="leading-snug break-words">{msg.text}</span>
                  <div className="flex items-center gap-1 ml-auto h-4">
                     <span className={`text-[11px] min-w-[30px] text-right ${isMe ? 'text-[#5eb56c] dark:text-[#7cb387]' : 'text-gray-400 dark:text-gray-500'}`}>
                       {formatMessageTime(msg.timestamp)}
                     </span>
                     {isMe && (
                       <span className="flex items-center justify-center w-4">
                         <StatusIcon status={msg.status} senderName={msg.senderName} />
                       </span>
                     )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white dark:bg-telegram-dark-element px-2 py-2 md:px-4 md:py-3 shrink-0 transition-colors duration-200">
        <form onSubmit={handleSend} className="flex items-end gap-2 max-w-4xl mx-auto">
           <button type="button" className="p-3 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors hidden md:block">
              <Smile size={24} />
           </button>
           <div className="flex-1 bg-gray-100 dark:bg-telegram-dark-input rounded-2xl flex items-center px-4 py-1 transition-colors duration-200">
             <input
               type="text"
               value={inputText}
               onChange={(e) => setInputText(e.target.value)}
               placeholder="Message"
               className="w-full bg-transparent border-none focus:ring-0 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-500 py-2.5 max-h-32"
               style={{ resize: 'none' }}
             />
           </div>
           <button 
             type="submit" 
             disabled={!inputText.trim()}
             className={`
               p-3 rounded-full flex items-center justify-center transition-all duration-200
               ${inputText.trim() 
                 ? 'bg-telegram-primary text-white rotate-0 scale-100' 
                 : 'bg-transparent text-telegram-primary rotate-45 scale-90 opacity-0 md:opacity-100'
               }
             `}
           >
             <Send size={24} className={inputText.trim() ? 'ml-1' : ''} />
           </button>
        </form>
      </div>
    </div>
  );
};