import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { releaseBlockers, useExams } from '../examStore';
import HIcon from '../components/HIcon';
import { ArrowLeft01Icon, Delete01Icon, EyeIcon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { ExamDetailsForm, ExamPreviewContent, ExamQuestionsEditor } from '../components/ExamEditors';

export default function LecturerExamDetail() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const { exams, submissions, setActive, setReleased, deleteExam } = useExams();
  const [previewOpen, setPreviewOpen] = useState(false);
  const exam = exams.find((x) => x.id === examId);

  if (!exam) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <EmptyState art="paper" title="Exam not found">
          It may have been deleted. <Link to="/lecturer/exams" className="underline">Back to exams</Link>.
        </EmptyState>
      </div>
    );
  }

  const examSubs = submissions.filter((s) => s.examId === exam.id);
  const totalQuestions = exam.questions.length;
  const blockers = exam.released ? [] : releaseBlockers(exam, examSubs);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <div className="registry-eyebrow">Lecturer · Exam settings</div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="registry-title text-[32px]">{exam.title}</h1>
          <Button variant="outline" onClick={() => navigate('/lecturer/exams')}><span aria-hidden><HIcon icon={ArrowLeft01Icon} size={16} /></span> Back</Button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="tnum font-mono text-xs text-muted-foreground">{exam.courseCode}</span>
          <Badge variant={exam.active ? 'default' : 'secondary'}>{exam.active ? 'Active' : 'Inactive'}</Badge>
          <Badge variant={exam.released ? 'default' : 'outline'}>{exam.released ? 'Released' : 'Not released'}</Badge>
          <span className="tnum font-mono text-xs text-muted-foreground">{totalQuestions} question{totalQuestions === 1 ? '' : 's'} · {examSubs.length} submission{examSubs.length === 1 ? '' : 's'}</span>
        </div>
        <div className="registry-rule" />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Details</CardTitle></CardHeader>
        <CardContent>
          <ExamDetailsForm examId={exam.id} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base">Questions</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setPreviewOpen(true)}><span aria-hidden><HIcon icon={EyeIcon} size={16} /></span> Preview as student</Button>
        </CardHeader>
        <CardContent>
          <ExamQuestionsEditor examId={exam.id} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Status &amp; release</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setActive(exam.id, !exam.active)}>{exam.active ? 'Set inactive' : 'Set active'}</Button>
            <Button
              variant={exam.released ? 'outline' : blockers.length === 0 ? 'accent' : 'outline'}
              size="sm"
              disabled={!exam.released && blockers.length > 0}
              title={exam.released ? 'Hide results from students' : blockers[0] ?? 'Release results to students'}
              onClick={() => setReleased(exam.id, !exam.released)}
            >{exam.released ? 'Hide results' : 'Release results'}</Button>
          </div>
          {!exam.released && blockers.length > 0 && (
            <p className="tnum font-mono text-xs text-muted-foreground" role="note">{blockers[0]} Mark every theory answer to unlock release.</p>
          )}
          {exam.released && (
            <p className="text-xs text-muted-foreground">Students can now see their objective scores and marked theory answers.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Danger zone</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink2">Delete this exam and all {examSubs.length} of its submission{examSubs.length === 1 ? '' : 's'}. This cannot be undone.</p>
            <Button variant="destructive" size="sm" onClick={() => { if (confirm(`Delete exam "${exam.title}" and its submissions? This cannot be undone.`)) { deleteExam(exam.id); navigate('/lecturer/exams'); } }}>
              <span aria-hidden><HIcon icon={Delete01Icon} size={14} /></span> Delete exam
            </Button>
          </div>
        </CardContent>
      </Card>

      {previewOpen && (
        <Modal title={`Preview: ${exam.title} (${exam.courseCode})`} onClose={() => setPreviewOpen(false)}>
          <ExamPreviewContent examId={exam.id} />
        </Modal>
      )}
    </div>
  );
}
