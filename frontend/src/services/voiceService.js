import { request } from './api';

export const voiceService = {
  processCommand: (transcript, language = 'en') => request('/voice/command', {
    method: 'POST',
    body: JSON.stringify({ transcript, language })
  }),
  confirmAction: (draftId, description = '') => request('/voice/confirm', {
    method: 'POST',
    body: JSON.stringify({ draftId, description })
  }),
  cancelAction: (draftId) => request(`/voice/cancel?draftId=${encodeURIComponent(draftId)}`, {
    method: 'POST'
  })
};
