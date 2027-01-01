"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ResourcePage } from "@/features/admin/components/ResourcePage";
import { categoryFields, categoryEditFields } from "@/features/admin/utils/support";
import { GOCABXI_API } from "@/shared/endpoints";

export default function Page() {
  return (
    <ResourcePage
      title="Support categories"
      path={GOCABXI_API.admin.supportCategories}
      spec={categoryFields}
      editSpec={categoryEditFields}
      preferred={["key", "name", "sortOrder"]}
      idField="key"
      listKey="categories"
      emptyText="No categories yet."
      note="What a support ticket can be about. A key cannot be changed after it is created."
      unsureMessage="The category may have been created. Refresh the list and check for it before creating another."
      back={
        <Link href="/admin/support" className="link-muted inline-flex min-h-11 items-center gap-1 text-sm">
          <ArrowLeft className="size-4" aria-hidden="true" /> All tickets
        </Link>
      }
    />
  );
}
