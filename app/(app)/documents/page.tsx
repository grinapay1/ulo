import { ComingSoon } from "@/components/coming-soon";
import { getI18n } from "@/lib/i18n/server";

export default async function DocumentsPage() {
  const { t } = await getI18n();
  return (
    <ComingSoon title={t.misc.documents.title} description={t.misc.documents.description} />
  );
}
