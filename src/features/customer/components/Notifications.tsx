import { BellRing } from "lucide-react";
import { ButtonLink } from "@/components/common/Button";
import { Icon } from "@/components/icons";
import { siteConfig } from "@/config/site";

/** No notifications API yet, so there is nothing to list. */
export default function Notifications() {
  return (
    <div className="panel p-8 text-center text-sm text-muted-foreground">
      <Icon icon={BellRing} size="2xl" className="mx-auto mb-2 text-subtle" />
      <p>No alerts yet</p>
      <ButtonLink href={siteConfig.routes.myTrips} className="mt-4 h-11">My Trips</ButtonLink>
    </div>
  );
}
