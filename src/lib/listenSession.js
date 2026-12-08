// The Bible reader remounts on every chapter change (pages are keyed by path), so the audio
// player's open/playing state lives here, outside React, to carry on into the next chapter.
export const listenSession = { open: false, source: null, resumeUntil: 0 };
