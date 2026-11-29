import { useStore } from '../store';
import { useToast } from './Toast';

export default function ResetDemoButton() {
  const { resetDemo } = useStore();
  const { toast } = useToast();
  return (
    <button
      onClick={() => { resetDemo(); toast('Demo reset to seed data.', 'success'); }}
      className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
    >
      Reset demo
    </button>
  );
}
