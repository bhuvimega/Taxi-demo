import { Phone } from "lucide-react";
import { buttonClass } from "@/components/common/Button";
import { Icon } from "@/components/icons";
import { siteConfig } from "@/config/site";

/** Stands in for the contact form while it cannot be used (the API asks for a security check). */
export default function MessagesUnavailable() {
  return (
    <section className="panel p-6 text-center sm:p-8">
      <p className="text-sm text-muted-foreground">Online messages are not available yet. Please call us.</p>
      <a href={siteConfig.phone.href} className={buttonClass({ className: "mt-6 h-11" })}>
        <Icon icon={Phone} />
        Call us
      </a>
    </section>
  );
}
