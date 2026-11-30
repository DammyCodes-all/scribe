import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider } from './store';
import { ExamStoreProvider } from './examStore';
import LecturerExams from './pages/LecturerExams';
import LecturerExamDetail from './pages/LecturerExamDetail';
import Student from './pages/Student';
import CreateExam from './pages/CreateExam';
import ReviewExam from './pages/ReviewExam';
import { ToastProvider } from './components/Toast';
import AppShell from './components/AppShell';
import Landing from './pages/Landing';
import RoleSelect from './pages/RoleSelect';
import CandidateExam from './pages/CandidateExam';
import CandidateSubmitted from './pages/CandidateSubmitted';
import Pipeline from './pages/Pipeline';
import LecturerDashboard from './pages/LecturerDashboard';
import LecturerReview from './pages/LecturerReview';
import LecturerResults from './pages/LecturerResults';
import AdminQuestions from './pages/AdminQuestions';
import AdminAudit from './pages/AdminAudit';
import AdminStatus from './pages/AdminStatus';
import Architecture from './pages/Architecture';
import Evaluation from './pages/Evaluation';
import Styleguide from './pages/Styleguide';

export default function App() {
  return (
    <StoreProvider>
      <ExamStoreProvider>
        <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<RoleSelect />} />
              <Route path="/demo" element={<Navigate to="/login" replace />} />
              <Route path="/candidate" element={<Student />} />
              <Route path="/candidate/exam" element={<CandidateExam />} />
              <Route path="/candidate/submitted" element={<CandidateSubmitted />} />
              <Route path="/pipeline" element={<Pipeline />} />
              <Route path="/lecturer" element={<LecturerDashboard />} />
              <Route path="/lecturer/exams" element={<LecturerExams />} />
              <Route path="/lecturer/exams/:examId" element={<LecturerExamDetail />} />
              <Route path="/lecturer/exams/new" element={<CreateExam />} />
              <Route path="/lecturer/exams/new/review" element={<ReviewExam />} />
              <Route path="/student" element={<Student />} />
              <Route path="/lecturer/review/:scriptId" element={<LecturerReview />} />
              <Route path="/lecturer/results" element={<LecturerResults />} />
              <Route path="/admin" element={<Navigate to="/admin/questions" replace />} />
              <Route path="/admin/questions" element={<AdminQuestions />} />
              <Route path="/admin/audit" element={<AdminAudit />} />
              <Route path="/admin/status" element={<AdminStatus />} />
              <Route path="/architecture" element={<Architecture />} />
              <Route path="/evaluation" element={<Evaluation />} />
              <Route path="/styleguide" element={<Styleguide />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
        </ToastProvider>
      </ExamStoreProvider>
    </StoreProvider>
  );
}
