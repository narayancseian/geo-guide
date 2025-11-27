// App.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Send, Map as MapIcon, Navigation, Loader2, AlertTriangle, Menu, History, LocateFixed } from 'lucide-react';
import { Coordinates, Message, GroundingChunk } from './types';
import { sendMessageToGemini } from './services/geminiService';
import { ChatMessage } from './components/ChatMessage';
import { PlaceCard } from './components/PlaceCard';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hello! I'm GeoGuide. I can help you find places, restaurants, or landmarks using real-time Google Maps data. \n\nI need your location to give accurate results.",
      timestamp: new Date(),
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Location State
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);

  const [allFoundPlaces, setAllFoundPlaces] = useState<GroundingChunk[]>([]);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const requestLocation = () => {
    setIsLoadingLocation(true);
    setLocationError(null);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setLocationError(null);
          setIsLoadingLocation(false);
        },
        (error) => {
          console.error("Geolocation error:", error);
          let errorMsg = "Unable to retrieve your location.";
          if (error.code === error.PERMISSION_DENIED) {
            errorMsg = "Location permission denied. Please enable it in your browser settings.";
          } else if (error.code === error.TIMEOUT) {
            errorMsg = "Location request timed out.";
          }
          setLocationError(errorMsg);
          setIsLoadingLocation(false);
        },
        { timeout: 10000, maximumAge: 60000 }
      );
    } else {
      setLocationError("Geolocation is not supported by this browser.");
      setIsLoadingLocation(false);
    }
  };

  useEffect(() => {
    // Request location on mount
    requestLocation();
  }, []);

  const scrollToBottom = () => {
    // Small timeout to allow DOM to render new height
    setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: inputText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const { text, groundingChunks } = await sendMessageToGemini(userMsg.text, messages, location);
      
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: text,
        timestamp: new Date(),
        groundingChunks: groundingChunks
      };

      setMessages((prev) => [...prev, botMsg]);
      
      // Update global history of places (no duplicates based on title)
      if (groundingChunks && groundingChunks.length > 0) {
        const validChunks = groundingChunks.filter(c => (c.maps?.title || c.web?.title));
        
        setAllFoundPlaces(prev => {
            const existingTitles = new Set(prev.map(p => p.maps?.title || p.web?.title));
            const newUniqueChunks = validChunks.filter(c => !existingTitles.has(c.maps?.title || c.web?.title));
            return [...newUniqueChunks, ...prev];
        });
      }

    } catch (error: any) {
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: `Sorry, something went wrong: ${error.message}`,
        timestamp: new Date(),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden relative font-sans">
      
      {/* Mobile Sidebar Overlay */}
      {showMobileSidebar && (
        <div 
          className="absolute inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setShowMobileSidebar(false)}
        />
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full w-full md:mr-[320px] transition-all duration-300">
        
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 p-4 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-2 rounded-xl text-white shadow-lg shadow-blue-200">
              <MapIcon size={24} />
            </div>
            <div>
              <h1 className="font-bold text-xl text-slate-800 tracking-tight">GeoGuide</h1>
              <div className="flex items-center text-xs text-slate-500 gap-2 font-medium">
                 {location ? (
                   <span className="flex items-center text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
                     <Navigation size={10} className="mr-1" /> GPS Active
                   </span>
                 ) : (
                   <button 
                     onClick={requestLocation}
                     disabled={isLoadingLocation}
                     className="flex items-center text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-full transition-colors cursor-pointer disabled:opacity-50"
                   >
                     {isLoadingLocation ? (
                        <Loader2 size={10} className="mr-1 animate-spin" />
                     ) : (
                        <AlertTriangle size={10} className="mr-1" />
                     )}
                     {isLoadingLocation ? "Locating..." : "Enable Location"}
                   </button>
                 )}
              </div>
            </div>
          </div>
          <button 
            className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg relative"
            onClick={() => setShowMobileSidebar(!showMobileSidebar)}
          >
            <History size={24} />
            {allFoundPlaces.length > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full ring-2 ring-white"></span>
            )}
          </button>
        </header>

        {/* Messages List */}
        <div className="flex-1 overflow-y-auto scroll-smooth">
            <div className="max-w-3xl mx-auto p-4 sm:p-6 pb-20">
              {messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              
              {isLoading && (
                 <div className="flex items-start gap-3 animate-pulse">
                   <div className="w-8 h-8 bg-white border border-slate-200 rounded-full flex items-center justify-center">
                     <Loader2 size={16} className="text-blue-600 animate-spin" />
                   </div>
                   <div className="flex flex-col gap-2">
                       <span className="text-xs font-medium text-slate-400 ml-1">Thinking...</span>
                   </div>
                 </div>
              )}
              <div ref={messagesEndRef} className="h-4" />
            </div>
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-slate-200">
          <form onSubmit={handleSendMessage} className="relative flex gap-2 max-w-3xl mx-auto">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={locationError ? "Location unavailable. Ask general questions..." : "Find coffee shops, parks, or directions..."}
              className="flex-1 p-3.5 px-6 rounded-full bg-slate-100 border-2 border-transparent focus:bg-white focus:border-blue-500 focus:ring-0 transition-all outline-none text-slate-800 placeholder:text-slate-400"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !inputText.trim()}
              className="p-3.5 px-5 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-all transform active:scale-95 shadow-md shadow-blue-200"
            >
              <Send size={20} className={isLoading ? "opacity-0" : "opacity-100"} />
              {isLoading && <Loader2 size={20} className="absolute inset-0 m-auto animate-spin" />}
            </button>
          </form>
          {locationError && (
             <div className="flex flex-col items-center mt-2 gap-1 animate-fade-in">
               <p className="text-xs text-amber-600 text-center">
                 {locationError}
               </p>
               <button 
                 onClick={requestLocation}
                 disabled={isLoadingLocation}
                 className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 disabled:opacity-50"
               >
                 <LocateFixed size={12} /> 
                 {isLoadingLocation ? "Getting location..." : "Try getting location again"}
               </button>
             </div>
          )}
        </div>
      </div>

      {/* Sidebar (History of Places) */}
      <div className={`fixed inset-y-0 right-0 w-[320px] bg-white border-l border-slate-200 shadow-2xl transform transition-transform duration-300 ease-out z-50 md:z-0 flex flex-col ${
        showMobileSidebar ? 'translate-x-0' : 'translate-x-full md:translate-x-0'
      }`}>
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <h2 className="font-semibold text-slate-700 flex items-center gap-2">
            <History size={18} className="text-blue-500" />
            Session History
          </h2>
          <button 
             onClick={() => setShowMobileSidebar(false)}
             className="md:hidden p-2 -mr-2 text-slate-400 hover:text-slate-600"
          >
             <Navigation size={20} className="rotate-90" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {allFoundPlaces.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center px-6">
              <div className="bg-slate-50 p-4 rounded-full mb-4">
                <MapIcon size={32} className="text-slate-300" />
              </div>
              <p className="text-slate-500 text-sm font-medium">
                No places found yet.
              </p>
              <p className="text-slate-400 text-xs mt-1">
                Ask about nearby restaurants, museums, or shops.
              </p>
            </div>
          ) : (
            allFoundPlaces.map((chunk, idx) => (
              <PlaceCard key={`history-${idx}`} chunk={chunk} />
            ))
          )}
        </div>
        
        <div className="p-3 bg-slate-50 border-t border-slate-100 text-center text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
          Powered by Gemini & Google Maps
        </div>
      </div>

    </div>
  );
};

export default App;