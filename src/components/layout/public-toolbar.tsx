import { Brand } from './brand';
import { ThemeToggle } from './theme-toggle';

export function PublicToolbar() {
  return (
    <header className="public-tools">
      <Brand variant="public" />
      <ThemeToggle />
    </header>
  );
}
