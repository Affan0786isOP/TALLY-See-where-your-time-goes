import { useFictionalAuthority } from './unified-profile-authority';

declare global {
  interface Window { qaUnifiedAuthority: ReturnType<typeof useFictionalAuthority> }
}

window.qaUnifiedAuthority = useFictionalAuthority(window.indexedDB);
