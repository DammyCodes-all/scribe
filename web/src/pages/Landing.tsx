import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Simple home — max 2 sections, explaining the product. Login is a separate page (/login).
export default function Landing() {
  return (
    <div className="mx-auto max-w-2xl space-y-8 py-8">
      {/* Section 1 — hero / what it is */}
      <section className="text-center">
        <h1 className="text-4xl font-bold text-navy">Scribe</h1>
        <p className="mt-3 text-lg text-gray-600">
          CBT-TQS prototype — mixed objective + theory exams with pre-scored theory answers and
          lecturer review. The system only <strong>suggests</strong> marks; the lecturer always has
          the final say.
        </p>
        <div className="mt-5">
          <Button asChild>
            <Link to="/login">Log in</Link>
          </Button>
        </div>
      </section>

      {/* Section 2 — the product in one line each */}
      <Card>
        <CardHeader>
          <CardTitle>What it does</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-gray-700">
            <li><strong>Candidates</strong> sit a Section A (objective) + Section B (theory) exam with autosave, recovery and a timer.</li>
            <li><strong>Assisted scoring</strong> suggests marks (keyword + Sentence-BERT, advisory only) with a scoring pipeline you can inspect.</li>
            <li><strong>Lecturers</strong> review, approve or override with a comment, and release results. Blind marking; append-only audit log.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
