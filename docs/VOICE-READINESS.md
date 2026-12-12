# Voice workspace readiness

Browser speech recognition may send microphone audio to browser vendor services. Speech synthesis may use local or remote voices. Uploaded audio is sent to Groq after consent. Browser cancellation does not guarantee provider processing or retention stops. No offline recognition guarantee.

## Staging checks
- Tamil and English recognition, denied permissions, unsupported browsers, two-minute session limit.
- Tamil voice availability, pause/resume/stop, microphone interruption and automatic playback only after generation.
- Switch chat/account during upload and recognition; verify no stale transcript appears.
- Test cancellation, malformed audio, 4 MB limit, quota, provider errors and missing GROQ_API_KEYS.
- Verify keyboard navigation, screen reader labels, mobile layout and Tamil transcription accuracy.

Outstanding: English synthesis selection, comprehensive accessibility testing, provider-side cancellation, speaker labels, timestamps and hands-free conversation. CI is not a substitute for microphone or provider integration testing.
