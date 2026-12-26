interface SteganAppState {
  getOriginal: () => { data: Uint8ClampedArray; width: number; height: number } | null;
  getStego: () => { data: Uint8ClampedArray; width: number; height: number } | null;
  getSize: () => { w: number; h: number };
}

interface Window {
  STEGAN: any;
  STEGAN_APP: SteganAppState;
}
