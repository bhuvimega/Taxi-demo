import { Clock3, ShieldCheck, Wallet } from "lucide-react";

export const footerGroups = [
  {
    title: "Popular Routes",
    links: [
      { label: "Bangalore to Chennai Cabs", href: "/routes/bangalore-to-chennai" },
      { label: "Mumbai to Pune Cabs", href: "/routes/mumbai-to-pune" },
      { label: "Bengaluru to Mysuru Cabs", href: "/routes/bengaluru-to-mysuru" },
      { label: "Delhi to Agra Cabs", href: "/routes/delhi-to-agra" },
      { label: "Chennai to Puducherry Cabs", href: "/routes/chennai-to-puducherry" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Contact", href: "/contact" },
      { label: "Sitemap", href: "/sitemap" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Cancellation Policy", href: "/cancellation-policy" },
    ],
  },
] as const;

export const footerTrustItems = [
  { label: "Verified drivers", Icon: ShieldCheck },
  { label: "Zero hidden charges", Icon: Wallet },
  { label: "24×7 support", Icon: Clock3 },
] as const;
