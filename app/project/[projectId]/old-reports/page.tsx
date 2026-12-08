import { redirect } from "next/navigation";

// Technical Audit reports are now created and listed on the Reports page.
export default async function OldReportsRedirect({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  redirect(`/project/${projectId}/reports?type=technical_audit`);
}
