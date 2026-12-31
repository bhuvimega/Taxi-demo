import Logo from "@/components/common/Logo";

/** The app bar: the logo and the page's title. */
export default function DriverHeader({ title }: { title: string }) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-3 border-b bg-card px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))]">
      <Logo className="h-11" />
      <span className="min-w-0 truncate font-semibold">{title}</span>
    </header>
  );
}
