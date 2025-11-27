// components/ChatMessage.tsx
import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, User, AlertCircle, Map } from 'lucide-react';
import { Message } from '../types';
import { PlaceCard } from './PlaceCard';

interface ChatMessageProps {
  message: Message;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === 'user';
  const isError = message.isError;
  const hasChunks = message.groundingChunks && message.groundingChunks.length > 0;

  // Filter valid chunks that have titles
  const validChunks = message.groundingChunks?.filter(c => c.maps?.title || c.web?.title) || [];

  return (
    <div className={`flex w-full mb-8 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[90%] md:max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'} gap-3`}>
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-1 shadow-sm ${
          isUser ? 'bg-indigo-600 text-white' : isError ? 'bg-red-100 text-red-600' : 'bg-white border border-slate-200 text-blue-600'
        }`}>
          {isUser ? <User size={16} /> : isError ? <AlertCircle size={16} /> : <Bot size={16} />}
        </div>

        {/* Message Content Container */}
        <div className="flex flex-col w-full min-w-0">
            {/* Text Bubble */}
            <div className={`rounded-2xl p-4 shadow-sm ${
              isUser 
                ? 'bg-indigo-600 text-white rounded-tr-none' 
                : isError
                    ? 'bg-red-50 border border-red-100 text-red-800 rounded-tl-none'
                    : 'bg-white border border-slate-200 text-slate-700 rounded-tl-none'
            }`}>
              <div className={`prose prose-sm max-w-none ${isUser ? 'prose-invert' : 'prose-slate'}`}>
                <ReactMarkdown>{message.text}</ReactMarkdown>
              </div>
            </div>

            {/* Inline Places Grid */}
            {!isUser && !isError && validChunks.length > 0 && (
                <div className="mt-3 animate-fade-in">
                    <div className="flex items-center gap-2 mb-2 px-1">
                        <Map size={14} className="text-blue-500" />
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            Suggested Locations
                        </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {validChunks.map((chunk, idx) => (
                            <PlaceCard key={`${message.id}-chunk-${idx}`} chunk={chunk} compact={true} />
                        ))}
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};