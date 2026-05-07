import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import DashboardPage from './pages/DashboardPage'
import DocumentsPage from './pages/DocumentsPage'
import WikiPage from './pages/WikiPage'
import WikiReviewPage from './pages/WikiReviewPage'
import WikiEditorPage from './pages/WikiEditorPage'
import ChatPage from './pages/ChatPage'
import SessionsPage from './pages/SessionsPage'
import KnowledgeGraphPage from './pages/KnowledgeGraphPage'
import KnowledgePipelinePage from './pages/KnowledgePipelinePage'
import TrainingLabPage from './pages/TrainingLabPage'
import QualityMonitorPage from './pages/QualityMonitorPage'
import KnowledgeGapsPage from './pages/KnowledgeGapsPage'
import AdminPage from './pages/AdminPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="pipeline" element={<KnowledgePipelinePage />} />
          <Route path="graph" element={<KnowledgeGraphPage />} />
          <Route path="documents" element={<DocumentsPage />} />
          <Route path="wiki" element={<WikiPage />} />
          <Route path="wiki/review" element={<WikiReviewPage />} />
          <Route path="wiki/:id/edit" element={<WikiEditorPage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="sessions" element={<SessionsPage />} />
          <Route path="training" element={<TrainingLabPage />} />
          <Route path="quality" element={<QualityMonitorPage />} />
          <Route path="gaps" element={<KnowledgeGapsPage />} />
          <Route path="admin" element={<AdminPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
