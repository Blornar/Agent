import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { MessageSquare, RefreshCw, ShieldCheck } from 'lucide-react';

const steps = [
  {
    title: 'Ask the coach',
    description:
      'Describe delivery goals or Jira pain points. The assistant drafts a plan before running any MCP actions.',
    icon: MessageSquare
  },
  {
    title: 'Review proposals',
    description:
      'Agent uses Jira MCP tools to surface change proposals, complete with diffs, confidence, and safeguards.',
    icon: RefreshCw
  },
  {
    title: 'Approve with confidence',
    description:
      'Approve or edit the plan. Actions are applied with full audit trails, leaving keys on the server.',
    icon: ShieldCheck
  }
];

export function HowItWorks() {
  return (
    <Card className="shadow-soft">
      <CardHeader className="p-4 pb-0 sm:p-6 sm:pb-0">
        <CardTitle>How it works</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 p-4 pt-3 sm:p-6 sm:pt-4">
        {steps.map((step, index) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="flex flex-col gap-3 sm:flex-row sm:gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-200">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1 text-sm text-slate-300">
                <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200/80">
                  Step {index + 1}
                </p>
                <h3 className="text-base font-medium text-slate-100">{step.title}</h3>
                <p className="text-sm leading-6 text-slate-400">{step.description}</p>
              </div>
            </div>
          );
        })}
        <Separator className="opacity-50" />
        <p className="text-xs text-slate-500">
          Powered by OpenAI Responses API with Model Context Protocol integrations. Designed for accessibility and data privacy.
        </p>
      </CardContent>
    </Card>
  );
}
