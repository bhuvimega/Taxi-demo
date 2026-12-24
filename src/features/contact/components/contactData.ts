import { Clock3, MapPin, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";

export const contactItems = [
  {
    title: "Call us",
    value: siteConfig.phone.label,
    href: siteConfig.phone.href,
    icon: Phone,
  },
  {
    title: "Support hours",
    value: "24×7, all days",
    icon: Clock3,
  },
  {
    title: "Coverage",
    value: "18+ Indian cities",
    icon: MapPin,
  },
] as const;