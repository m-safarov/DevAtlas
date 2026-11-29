import { CodeSandboxScreen } from '@/components/sandbox/code-sandbox-screen';
import { titleMetadata } from '@/lib/page-titles';

export function generateMetadata() {
  return titleMetadata('sandbox');
}

export default function SandboxPage() {
  return <CodeSandboxScreen />;
}
