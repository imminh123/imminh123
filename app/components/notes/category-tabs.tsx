import Link from 'next/link';
import { type NoteCategory } from 'app/interface/note';

const TABS: { label: string; value: NoteCategory | null }[] = [
  { label: 'all', value: null },
  { label: 'build', value: 'build' },
  { label: 'life', value: 'life' },
];

const cx = (...classes: (string | false)[]) => classes.filter(Boolean).join(' ');

export function CategoryTabs({ active }: { active: NoteCategory | null }) {
  return (
    <nav className="mb-6 flex gap-1 text-sm">
      {TABS.map((tab) => (
        <Link
          key={tab.label}
          href={tab.value ? `/?c=${tab.value}` : '/'}
          className={cx(
            'rounded px-2 py-1 transition-colors',
            tab.value === active
              ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100'
              : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
