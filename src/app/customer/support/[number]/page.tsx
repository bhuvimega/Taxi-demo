import TicketDetail from "@/features/support/components/TicketDetail";

type Props = { params: Promise<{ number: string }> };

export default async function Page({ params }: Props) {
  const { number } = await params;
  return <TicketDetail number={decodeURIComponent(number)} />;
}
