import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Send, Plus, ThumbsUp, ThumbsDown, BookOpen, AlertTriangle,
  Copy, Clock, Zap, FileText, CheckCircle, MessageSquare
} from 'lucide-react'
import toast from 'react-hot-toast'
import { chatApi } from '../api'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import TimingBadge from '../components/ui/TimingBadge'
import { formatDistanceToNow } from 'date-fns'
import { useAppStore } from '../stores/appStore'

const CHAT_MODES = [
  { value: 'general', label: 'General Knowledge' },
  { value: 'customer_service', label: 'Customer Service' },
  { value: 'technical_support', label: 'Technical Support' },
  { value: 'sales_assistant', label: 'Sales Assistant' },
  { value: 'warranty_returns', label: 'Warranty & Returns' },
  { value: 'compatibility', label: 'Product Compatibility' },
  { value: 'internal', label: 'Internal Procedures' },
]

function SourcePanel({ wikiSources, docSources }: { wikiSources: any[]; docSources: any[] }) {
  if (!wikiSources?.length && !docSources?.length) return null
  return (
    <div className="mt-2 space-y-2">
      {wikiSources?.length > 0 && (
        <div>
          <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1.5">
            <BookOpen className="w-3 h-3 inline mr-1" />Wiki Sources
          </p>
          <div className="space-y-1.5">
            {wikiSources.map((s: any, i: number) => (
              <div key={i} className="bg-surface-950 rounded-lg px-3 py-2 border border-brand-500/20">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs font-medium text-brand-300">{s.title}</span>
                  <span className="text-[10px] text-slate-600">{Math.round((s.score || 0) * 100)}% match</span>
                </div>
                <p className="text-xs text-slate-400 line-clamp-2">{s.summary || s.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      {docSources?.length > 0 && (
        <div>
          <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1.5">
            <FileText className="w-3 h-3 inline mr-1" />Document Sources
          </p>
          <div className="space-y-1.5">
            {docSources.map((s: any, i: number) => (
              <div key={i} className="bg-surface-950 rounded-lg px-3 py-2 border border-slate-700/40">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs text-slate-400">{s.filename}</span>
                  <span className="text-[10px] text-slate-600">{Math.round((s.score || 0) * 100)}%</span>
                </div>
                <p className="text-xs text-slate-500 line-clamp-2">{s.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Message({ msg, onFeedback, onSaveAsWiki, sending }: any) {
  const isUser = msg.role === 'user'
  const [feedbackGiven, setFeedbackGiven] = useState<string | null>(null)
  const metrics = msg.timing_metrics || {}

  const handleFeedback = async (label: string) => {
    if (feedbackGiven) return
    try {
      await onFeedback(msg.id, { feedbackType: 'rating', label })
      setFeedbackGiven(label)
      toast.success('Feedback saved')
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  if (isUser) {
    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-lg">
          <div className="bg-brand-500/20 border border-brand-500/30 rounded-2xl rounded-tr-sm px-4 py-3">
            <p className="text-sm text-slate-100">{msg.content}</p>
          </div>
        </div>
      </div>
    )
  }

  const sources = msg.sources || []
  const wikiSources = sources.filter((s: any) => s.type === 'wiki')
  const docSources = sources.filter((s: any) => s.type === 'document')

  return (
    <div className="flex justify-start mb-4">
      <div className="max-w-2xl w-full">
        <div className="bg-surface-800 border border-slate-700/60 rounded-2xl rounded-tl-sm px-4 py-3">
          <p className="text-sm text-slate-200 whitespace-pre-wrap">{msg.content}</p>

          <SourcePanel wikiSources={wikiSources} docSources={docSources} />

          {/* Timing */}
          {metrics.total_ms && (
            <div className="flex items-center gap-3 mt-3 pt-2 border-t border-slate-700/40 flex-wrap">
              <TimingBadge label="Retrieval" ms={metrics.retrieval_ms} />
              <TimingBadge label="Generation" ms={metrics.generation_ms} />
              <TimingBadge label="Total" ms={metrics.total_ms} />
            </div>
          )}

          {/* Actions */}
          {msg.id && !sending && (
            <div className="flex items-center gap-1 mt-3 pt-2 border-t border-slate-700/40">
              <button
                onClick={() => { navigator.clipboard.writeText(msg.content); toast.success('Copied') }}
                className="btn-ghost py-1 px-2 text-xs"
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                onClick={() => handleFeedback('helpful')}
                disabled={!!feedbackGiven}
                className={`btn-ghost py-1 px-2 text-xs ${feedbackGiven === 'helpful' ? 'text-emerald-400' : ''}`}
              >
                <ThumbsUp className="w-3 h-3" />
              </button>
              <button
                onClick={() => handleFeedback('not_helpful')}
                disabled={!!feedbackGiven}
                className={`btn-ghost py-1 px-2 text-xs ${feedbackGiven === 'not_helpful' ? 'text-red-400' : ''}`}
              >
                <ThumbsDown className="w-3 h-3" />
              </button>
              <button
                onClick={() => handleFeedback('wrong_source')}
                className="btn-ghost py-1 px-2 text-xs"
                title="Wrong source"
              >
                <AlertTriangle className="w-3 h-3" />
              </button>
              <button
                onClick={() => onSaveAsWiki(msg.id)}
                className="btn-ghost py-1 px-2 text-xs"
                title="Save as wiki entry"
              >
                <BookOpen className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ChatPage() {
  const [question, setQuestion] = useState('')
  const [mode, setMode] = useState('general')
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [localMessages, setLocalMessages] = useState<any[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const qc = useQueryClient()

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  useEffect(() => { scrollToBottom() }, [localMessages])

  const { data: sessionsData } = useQuery({
    queryKey: ['chat-sessions'],
    queryFn: chatApi.listSessions,
  })

  const { data: sessionData } = useQuery({
    queryKey: ['chat-session', activeSessionId],
    queryFn: () => chatApi.getSession(activeSessionId!),
    enabled: !!activeSessionId,
  })

  useEffect(() => {
    if (sessionData?.messages) {
      setLocalMessages(sessionData.messages)
    }
  }, [sessionData])

  const createSession = async () => {
    const { session } = await chatApi.createSession(mode)
    setActiveSessionId(session.id)
    setLocalMessages([])
    qc.invalidateQueries({ queryKey: ['chat-sessions'] })
    return session.id
  }

  const handleSend = async () => {
    if (!question.trim() || sending) return

    let sessionId = activeSessionId
    if (!sessionId) {
      sessionId = await createSession()
    }

    const userMsg = { role: 'user', content: question, id: `temp-${Date.now()}` }
    setLocalMessages((prev) => [...prev, userMsg])
    setQuestion('')
    setSending(true)

    try {
      const result = await chatApi.sendMessage(sessionId!, question, mode)
      setLocalMessages((prev) => [
        ...prev.filter((m) => m.id !== userMsg.id),
        { role: 'user', content: question, id: `u-${Date.now()}` },
        {
          id: result.message.id,
          role: 'assistant',
          content: result.answer,
          sources: [...(result.wiki_sources || []), ...(result.document_sources || [])],
          timing_metrics: result.metrics,
        },
      ])
      qc.invalidateQueries({ queryKey: ['chat-sessions'] })
    } catch (err: any) {
      toast.error(err.message)
      setLocalMessages((prev) => prev.filter((m) => m.id !== userMsg.id))
    } finally {
      setSending(false)
    }
  }

  const handleFeedback = (msgId: string, data: any) => chatApi.submitFeedback(msgId, data)
  const handleSaveAsWiki = (msgId: string) => {
    chatApi.saveAsWiki(msgId)
    toast.success('Saved as training example')
  }

  const sessions = sessionsData?.sessions || []

  return (
    <div className="flex h-[calc(100vh-3.5rem-1.5rem)] gap-4">
      {/* Session sidebar */}
      <div className="w-56 flex-shrink-0 flex flex-col gap-2">
        <button
          onClick={createSession}
          className="btn-primary w-full justify-center"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>
        <div className="flex-1 overflow-y-auto space-y-1">
          {sessions.map((s: any) => (
            <button
              key={s.id}
              onClick={() => setActiveSessionId(s.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors truncate ${
                s.id === activeSessionId
                  ? 'bg-brand-500/10 text-brand-300'
                  : 'text-slate-400 hover:bg-surface-800 hover:text-slate-200'
              }`}
            >
              <div className="truncate">{s.title || 'New Chat'}</div>
              <div className="text-[10px] text-slate-600 mt-0.5">
                {formatDistanceToNow(new Date(s.updated_at), { addSuffix: true })}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col card overflow-hidden">
        {/* Mode selector */}
        <div className="px-4 py-3 border-b border-slate-700/60 flex items-center gap-3">
          <MessageSquare className="w-4 h-4 text-slate-500" />
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="input w-auto text-sm py-1"
          >
            {CHAT_MODES.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
          <span className="text-xs text-slate-500">· Hybrid Wiki + Document RAG</span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4">
          {localMessages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-12 h-12 rounded-xl bg-surface-800 flex items-center justify-center mb-3">
                <MessageSquare className="w-5 h-5 text-slate-500" />
              </div>
              <p className="text-sm text-slate-400">Ask a question about your knowledge base</p>
              <p className="text-xs text-slate-600 mt-1">Searches wiki entries first, then raw documents</p>
            </div>
          )}

          {localMessages.map((msg, i) => (
            <Message
              key={msg.id || i}
              msg={msg}
              onFeedback={handleFeedback}
              onSaveAsWiki={handleSaveAsWiki}
              sending={sending && i === localMessages.length - 1}
            />
          ))}

          {sending && (
            <div className="flex justify-start mb-4">
              <div className="bg-surface-800 border border-slate-700/60 rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex items-center gap-2">
                  <LoadingSpinner size="sm" />
                  <span className="text-xs text-slate-500">Searching knowledge base & generating...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="px-4 py-3 border-t border-slate-700/60">
          <div className="flex items-end gap-2">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
              }}
              placeholder="Ask a question... (Enter to send, Shift+Enter for new line)"
              rows={2}
              className="input resize-none flex-1"
            />
            <button
              onClick={handleSend}
              disabled={sending || !question.trim()}
              className="btn-primary px-4 py-2.5 self-end"
            >
              {sending ? <LoadingSpinner size="sm" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
