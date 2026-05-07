import apiClient from './client'

export const chatApi = {
  listSessions: () =>
    apiClient.get('/chat/sessions').then((r) => r.data),

  createSession: (mode?: string) =>
    apiClient.post('/chat/sessions', { mode }).then((r) => r.data),

  getSession: (id: string) =>
    apiClient.get(`/chat/sessions/${id}`).then((r) => r.data),

  sendMessage: (sessionId: string, question: string, mode?: string) =>
    apiClient.post('/chat/message', { sessionId, question, mode }).then((r) => r.data),

  submitFeedback: (messageId: string, data: Record<string, unknown>) =>
    apiClient.post(`/chat/messages/${messageId}/feedback`, data).then((r) => r.data),

  saveAsWiki: (messageId: string) =>
    apiClient.post(`/chat/messages/${messageId}/save-as-wiki`).then((r) => r.data),
}
