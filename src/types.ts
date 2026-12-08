export type ActiveTab =
  | 'workbench'
  | 'chat'
  | 'sound'
  | 'video'
  | 'media'
  | 'apps'
  | 'models'
  | 'design';

export interface ModelInfo {
  id: string;
  name: string;
  category: string;
  description: string;
  contextWindow: string;
  speed: string;
  cost: string;
  badge?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface GeneratedAsset {
  id: string;
  type: 'image' | 'video';
  url: string;
  prompt: string;
  createdAt: string;
}

export interface GeneratedSound {
  id: string;
  mode: 'sfx' | 'voice';
  title: string;
  description: string;
  audioUrl: string;
  durationLabel: string;
  createdAt: string;
}

export interface GeneratedVideo {
  id: string;
  interactionId?: string;
  url: string;
  prompt: string;
  aspectRatio: string;
  duration: string;
  resolution: string;
  createdAt: string;
}

export interface GeneratedApp {
  id: string;
  title: string;
  description: string;
  html: string;
  createdAt: string;
}
