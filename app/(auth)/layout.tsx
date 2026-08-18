export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0b2545] via-[#13315c] to-[#1668dc] p-4">
      <div className="w-full max-w-5xl">{children}</div>
    </div>
  );
}
