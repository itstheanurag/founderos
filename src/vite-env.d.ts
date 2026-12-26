/// <reference types="vite/client" />

interface MindcaseBadge {
  start?: () => void;
  finish?: () => void;
}

declare global {
  interface Window {
    mindcase?: MindcaseBadge;
  }
}

export {};
