import { ButtonLink } from "@/components/common/Button";
import { siteConfig } from "@/config/site";

export default function Invoice({ reference }: { reference: string }) {
  return (
    <section className="panel max-w-2xl p-6 text-sm">
      <h1 className="text-xl font-extrabold">Invoice not available yet</h1>
      <p className="mt-2 break-all text-muted-foreground">Booking <span className="font-mono">{reference}</span></p>
      <ButtonLink href={siteConfig.routes.myTrips} className="mt-4 h-11">Back to My Trips</ButtonLink>
    </section>
  );
}
