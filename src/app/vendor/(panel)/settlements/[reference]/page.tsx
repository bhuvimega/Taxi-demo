import VendorSettlement from "@/features/vendor/components/VendorSettlement";

// The layout shows this page only after the saved sign-in has been read in the browser, so there is
// nothing to check for an instant navigation.
export const instant = false;

export default async function Page({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <VendorSettlement reference={reference} />;
}
