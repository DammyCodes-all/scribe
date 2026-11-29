import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ExamStoreProvider } from './examStore';
import { ToastProvider } from './components/Toast';
import ReviewExam from './pages/ReviewExam';
import type { ExamQuestion } from './examTypes';

const QUESTIONS: ExamQuestion[] = [
  { id: 'q-m1', type: 'mcq', text: 'MCQ?', marks: 1, options: ['A', 'B', 'C', 'D'], correctIndex: 1, section: 'A' },
  { id: 'q-t1', type: 'theory', text: 'Theory?', marks: 10, modelAnswer: 'Model.', section: 'A' },
];

function renderReview() {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/lecturer/exams/new/review', state: { questions: QUESTIONS, draft: { title: 'T', courseCode: 'CSC 201', startAt: '2026-11-29T10:00', endAt: '2026-11-29T12:00', durationMin: 30 } } }]}>
      <ExamStoreProvider>
        <ToastProvider>
          <Routes>
            <Route path="/lecturer/exams/new/review" element={<ReviewExam />} />
          </Routes>
        </ToastProvider>
      </ExamStoreProvider>
    </MemoryRouter>
  );
}

describe('ReviewExam marks stepper', () => {
  it('increases MCQ marks with +', () => {
    renderReview();
    fireEvent.click(screen.getByLabelText('Increase Q1 marks'));
    expect(screen.getByLabelText('Q1 marks')).toHaveValue(2);
  });

  it('increases theory marks with +', () => {
    renderReview();
    const input = screen.getByLabelText('Q2 marks') as HTMLInputElement;
    expect(input.value).toBe('10');
    fireEvent.click(screen.getByLabelText('Increase Q2 marks'));
    expect(screen.getByLabelText('Q2 marks')).toHaveValue(11);
  });

  it('never drops below zero', () => {
    renderReview();
    const dec = screen.getByLabelText('Decrease Q1 marks');
    fireEvent.click(dec);
    fireEvent.click(dec);
    fireEvent.click(dec);
    expect(screen.getByLabelText('Q1 marks')).toHaveValue(0);
  });
});
