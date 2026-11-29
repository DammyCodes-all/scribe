export default function WordCounter({ count }: { count: number }) {
  return <span className="text-xs text-gray-500">{count} word{count === 1 ? '' : 's'}</span>;
}
