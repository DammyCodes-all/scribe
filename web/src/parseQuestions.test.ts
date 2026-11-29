import { describe, it, expect } from 'vitest';
import { parseQuestionsFromText } from './parseQuestions';

describe('parseQuestionsFromText model answers', () => {
  it('captures an inline "Model answer:" line as the model answer, not the stem', () => {
    const qs = parseQuestionsFromText(
      'Explain the role of water in the body. (4 marks)\nModel answer: Water regulates temperature and transports nutrients.'
    );
    expect(qs).toHaveLength(1);
    expect(qs[0].type).toBe('theory');
    expect(qs[0].marks).toBe(4);
    expect(qs[0].text).not.toContain('Model answer');
    expect(qs[0].modelAnswer).toContain('regulates temperature');
  });

  it('attaches a lone marking-scheme block to the previous theory question', () => {
    const qs = parseQuestionsFromText(
      'State two uses of H2O. (6 marks)\n\nMarking scheme: drinking and irrigation are accepted with explanation.'
    );
    expect(qs).toHaveLength(1);
    expect(qs[0].type).toBe('theory');
    expect(qs[0].modelAnswer).toContain('drinking and irrigation');
  });

  it('leaves a lone MCQ key ("Answer: B") alone', () => {
    const qs = parseQuestionsFromText('Q1. Something?\nA. one\nB. two\nC. three\nD. four');
    expect(qs).toHaveLength(1);
    expect(qs[0].type).toBe('mcq');
    expect(qs[0].modelAnswer).toBeUndefined();
  });

  it('does not treat a theory stem as answered when no model answer exists', () => {
    const qs = parseQuestionsFromText('Discuss photosynthesis. (10 marks)');
    expect(qs).toHaveLength(1);
    expect(qs[0].modelAnswer).toBeUndefined();
  });
});
