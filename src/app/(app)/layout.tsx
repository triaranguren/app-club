import { BottomNav } from "@/components/BottomNav";
import { getContext } from "@/lib/club";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { isBoard } = await getContext();
  return (
    <div className="min-h-dvh bg-bg">
      {children}
      <BottomNav showBoard={isBoard} />
    </div>
  );
}
