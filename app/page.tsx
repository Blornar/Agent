/**
 * README snippet
 * 1. Install deps: npm install tailwindcss postcss autoprefixer lucide-react
 * 2. Copy tailwind.config.ts & postcss.config.cjs, add Tailwind directives in globals.css, wrap app with Providers.
 * 3. Place components in /components and render <AgentWorkspace /> inside your Next.js App Router page.
 */

import { AgentWorkspace } from '@/components/AgentWorkspace';

export default function HomePage() {
  return <AgentWorkspace />;
}
