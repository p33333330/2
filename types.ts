export type GestureType = 'Open Palm' | 'Closed Fist' | 'Pointing' | 'Unknown';

export interface HandCursor {
  x: number; // 0 to window.innerWidth
  y: number; // 0 to window.innerHeight
  isPinching: boolean;
  isPresent: boolean;
  gesture: GestureType;
}

export interface CardItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  description: string;
}

export interface GestureState {
  cursor: HandCursor;
  scrollOffset: number;
}