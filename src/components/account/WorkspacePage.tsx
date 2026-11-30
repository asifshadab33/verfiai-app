import { Link, useRouter } from '@tanstack/react-router';
import { BookOpen, CreditCard, FileText, LayoutDashboard, MessageSquare, Wrench, Rss } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentPage } from '@/components/verifai/ContentPage';
export function WorkspaceNav() {
  const links = [
    { to: '/dashboard', label: 'Account', Icon: LayoutDashboard },
    { to: '/dashboard/facts', label: 'My facts', Icon: BookOpen },
    { to: '/dashboard/tools', label: 'My tools', Icon: Wrench },
    { to: '/dashboard/posts', label: 'My posts', Icon: MessageSquare },
    { to: '/community', label: 'Community feed', Icon: Rss },
    { to: '/reports', label: 'My reports', Icon: FileText },
    { to: '/account/usage', label: 'Credits and usage', Icon: CreditCard },
  ] as const;
  return (
    <aside className="mb-8 border-b border-border pb-5 lg:mb-0 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
      <nav aria-label="Account sidebar" className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
        {links.map(({ to, label, Icon }) => (
          <Button asChild variant="ghost" key={to} className="justify-start border border-border lg:w-full lg:border-transparent">
            <Link to={to} activeProps={{ className: 'bg-secondary text-foreground font-semibold' }} activeOptions={{ exact: true }}>
              <Icon className="size-4 shrink-0" />
              {label}
            </Link>
          </Button>
        ))}
      </nav>
    </aside>
  );
}
export function WorkspacePage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <ContentPage title={title} intro={intro}>
      <div className="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <WorkspaceNav />
        <div className="min-w-0">{children}</div>
      </div>
    </ContentPage>
  );
}
export function WorkspaceError() {
  const router = useRouter();
  return <WorkspacePage title="Workspace unavailable" intro=""><p role="alert">We couldn’t load this page. Your saved items haven’t changed.</p><Button className="mt-4" onClick={() => void router.invalidate()}>Try again</Button></WorkspacePage>;
}
export function WorkspaceMissing() { return <WorkspacePage title="Not found" intro="This item is no longer available." ><Button asChild><Link to="/community">Back to feed</Link></Button></WorkspacePage>; }
export function SourceLink({ url }: { url: string }) { return url ? <a href={url} target="_blank" rel="noopener noreferrer ugc nofollow" className="break-all text-sm text-brand underline">View source ↗</a> : null; }
export function ItemDate({ date }: { date: string }) { return <time dateTime={date}>{new Date(date).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })}</time>; }
