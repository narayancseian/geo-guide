// components/PlaceCard.tsx
import React from 'react';
import { MapPin, ExternalLink, Navigation, Star } from 'lucide-react';
import { GroundingChunk } from '../types';

interface PlaceCardProps {
  chunk: GroundingChunk;
  compact?: boolean;
}

export const PlaceCard: React.FC<PlaceCardProps> = ({ chunk, compact = false }) => {
  const data = chunk.maps || chunk.web;
  
  if (!data || !data.title) return null;

  const isMap = !!chunk.maps;
  const reviewSnippet = chunk.maps?.placeAnswerSources?.reviewSnippets?.[0];

  return (
    <div className={`bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group flex flex-col h-full ${compact ? 'text-sm' : ''}`}>
      <div className="p-3 flex-1">
        <div className="flex items-start gap-3">
          <div className={`flex-shrink-0 p-2 rounded-lg ${isMap ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
            {isMap ? <MapPin size={compact ? 16 : 20} /> : <ExternalLink size={compact ? 16 : 20} />}
          </div>
          <div className="min-w-0">
            <h3 className={`font-semibold text-slate-800 leading-tight truncate pr-2 group-hover:text-blue-600 transition-colors ${compact ? 'text-sm' : 'text-base'}`}>
              {data.title}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-bold">
              {isMap ? 'Google Maps' : 'Web Source'}
            </p>
          </div>
        </div>

        {/* Review Snippets */}
        {reviewSnippet && (
            <div className={`mt-3 ${compact ? 'pt-2' : 'pt-3'} border-t border-slate-100`}>
                <div className="flex items-start gap-2">
                    <Star size={12} className="text-amber-400 mt-0.5 flex-shrink-0 fill-current" />
                    <p className={`text-slate-600 italic line-clamp-2 ${compact ? 'text-xs' : 'text-sm'}`}>
                        "{reviewSnippet.snippet}"
                    </p>
                </div>
            </div>
        )}
      </div>

      <a
        href={data.uri}
        target="_blank"
        rel="noopener noreferrer"
        className={`block w-full bg-slate-50 border-t border-slate-100 hover:bg-blue-600 hover:text-white transition-colors font-medium text-slate-600 flex items-center justify-center gap-2 ${compact ? 'py-2 text-xs' : 'py-3 text-sm'}`}
      >
        <Navigation size={compact ? 12 : 14} />
        {isMap ? 'Get Directions' : 'Visit Website'}
      </a>
    </div>
  );
};