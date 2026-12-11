import type { MaeApi } from '../preload/index';

declare module '*.svg' {
  const src: string;
  export default src;
}

declare global {
  interface Window {
    maeApi: MaeApi;
  }
}

export {};
