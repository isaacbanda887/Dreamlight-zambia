import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, User, MessageCircle, Clock, ChevronLeft } from 'lucide-react';
import { collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../AuthContext';

interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: any;
}

interface Chat {
  id: string;
  participants: string[];
  lastMessage?: string;
  lastMessageAt: any;
  productId?: string;
  otherParticipantName?: string;
}

interface ChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialProductId?: string;
}

export default function ChatDrawer({ isOpen, onClose, initialProductId }: ChatDrawerProps) {
  const { user } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load chats
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid),
      orderBy('lastMessageAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Chat[];
      setChats(chatList);
    });

    return () => unsubscribe();
  }, [user]);

  // Load messages
  useEffect(() => {
    if (!selectedChat) return;

    const q = query(
      collection(db, `chats/${selectedChat.id}/messages`),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatMessage[];
      setMessages(msgList);
      setTimeout(scrollToBottom, 100);
    });

    return () => unsubscribe();
  }, [selectedChat]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat || !user) return;

    const messageText = newMessage.trim();
    setNewMessage('');

    try {
      const messageData = {
        senderId: user.uid,
        text: messageText,
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, `chats/${selectedChat.id}/messages`), messageData);

      await updateDoc(doc(db, 'chats', selectedChat.id), {
        lastMessage: messageText,
        lastMessageAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const startNewChat = async (productId: string, sellerId: string = 'admin-system') => {
    if (!user) return;

    // Check if chat already exists for this product and participant
    const existingChat = chats.find(c => c.productId === productId && c.participants.includes(sellerId));
    
    if (existingChat) {
      setSelectedChat(existingChat);
      return;
    }

    try {
      const chatData = {
        participants: [user.uid, sellerId],
        productId,
        lastMessage: 'Started a new inquiry',
        lastMessageAt: serverTimestamp()
      };

      const docRef = await addDoc(collection(db, 'chats'), chatData);
      setSelectedChat({ id: docRef.id, ...chatData } as Chat);
    } catch (error) {
      console.error("Error starting chat:", error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[400] flex justify-end">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-brand-ink/40 backdrop-blur-sm"
      />

      <motion.div 
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-md bg-brand-paper h-full shadow-2xl flex flex-col"
      >
        <header className="p-6 border-b border-brand-ink/5 flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            {selectedChat && (
              <button onClick={() => setSelectedChat(null)} className="p-2 -ml-2 hover:bg-brand-ink/5 rounded-full transition-colors">
                <ChevronLeft size={20} />
              </button>
            )}
            <div>
              <h3 className="font-serif text-xl">
                {selectedChat ? 'Conversation' : 'Messages'}
              </h3>
              <p className="text-[10px] uppercase tracking-widest font-bold opacity-40">
                {selectedChat ? 'Direct Inquiry' : 'Your active chats'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-brand-ink/5 rounded-full transition-colors">
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            {!selectedChat ? (
              <motion.div 
                key="chat-list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="p-4 space-y-4"
              >
                {chats.length === 0 ? (
                  <div className="text-center py-20 opacity-40 italic">
                    <MessageCircle className="mx-auto mb-4" size={40} />
                    <p>No active conversations yet.</p>
                  </div>
                ) : (
                  chats.map(chat => (
                    <button 
                      key={chat.id}
                      onClick={() => setSelectedChat(chat)}
                      className="w-full text-left p-4 rounded-2xl bg-white border border-brand-ink/5 hover:border-brand-gold/50 transition-all flex items-center gap-4 shadow-sm"
                    >
                      <div className="w-12 h-12 bg-brand-gold/10 rounded-full flex items-center justify-center text-brand-gold">
                        <User size={24} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1">
                          <p className="font-bold truncate text-sm">Product Inquiry</p>
                          <span className="text-[9px] opacity-40"><Clock size={10} className="inline mr-1" />Just now</span>
                        </div>
                        <p className="text-xs opacity-60 truncate">{chat.lastMessage}</p>
                      </div>
                    </button>
                  ))
                )}
              </motion.div>
            ) : (
              <motion.div 
                key="message-feed"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex flex-col h-full"
              >
                <div className="flex-1 p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-200px)]">
                  {messages.map((msg, i) => {
                    const isMe = msg.senderId === user?.uid;
                    return (
                      <div key={msg.id || i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] p-4 rounded-2xl text-xs leading-relaxed ${
                          isMe 
                            ? 'bg-brand-ink text-brand-paper rounded-tr-none shadow-xl' 
                            : 'bg-brand-gold/10 text-brand-ink rounded-tl-none border border-brand-gold/20'
                        }`}>
                          {msg.text}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                <form onSubmit={handleSendMessage} className="p-6 bg-white border-t border-brand-ink/5 flex gap-2">
                  <input 
                    type="text" 
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your inquiry..."
                    className="flex-1 bg-brand-ink/5 border-none rounded-xl px-4 py-3 text-xs focus:ring-1 focus:ring-brand-gold"
                  />
                  <button 
                    type="submit"
                    className="bg-brand-gold text-brand-ink p-3 rounded-xl hover:scale-105 transition-transform"
                  >
                    <Send size={18} />
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
