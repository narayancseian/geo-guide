// types.ts

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface PlaceSource {
  uri?: string;
  title?: string;
}

export interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
  maps?: {
    uri?: string;
    title?: string;
    placeId?: string;
    placeAnswerSources?: {
        reviewSnippets?: {
            snippet?: string;
            author?: string;
        }[]
    }
  };
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  groundingChunks?: GroundingChunk[];
  isError?: boolean;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  location: Coordinates | null;
  locationError: string | null;
}
