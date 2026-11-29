import { useStore } from '../store';
import { useToast } from './Toast';
import { Button } from './ui/button';

export default function ResetDemoButton() {
  const { resetDemo } = useStore();
  const { toast } = useToast();
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => { resetDemo(); toast('Demo reset to seed data.', 'success'); }}
      title="Reset demo to seed data"
    >
      Reset demo
    </Button>
  );
}
