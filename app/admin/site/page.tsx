import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { getVisualContent, getVisualEditorFields } from "@/lib/visual-content-server";
import { AdminPageHeading,AdminShell } from "@/components/admin/AdminShell";
import SiteEditor from "./SiteEditor";
export const dynamic="force-dynamic";
export default async function SitePage({searchParams}:{searchParams:Promise<{page?:string}>}){
  const {page}=await searchParams;
  const admin=await requireAdmin();
  const [values,editor]=await Promise.all([getVisualContent(),getVisualEditorFields()]);
  return <AdminShell email={admin.email} active="site"><AdminPageHeading title="Весь сайт" description="Управляйте текстами, фотографиями и фонами всех страниц. Выбирайте элементы на предпросмотре, настраивайте размеры, расположение, цвета и градиенты. Публикуйте готовую страницу."/><div className="panel-shortcuts"><Link href="/admin/pages/text">Быстро изменить текст</Link></div><SiteEditor initialPage={page&&editor.fields.some(f=>f.page===page)?page:"/"} fields={editor.fields} initialValues={{...values,...editor.recordValues}}/></AdminShell>;
}
