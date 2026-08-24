import FlowWorkspace from "@/components/flow-workspace";
import { notFound } from "next/navigation";
const views = ["canvas", "drawings", "analyses", "checks", "reports"] as const;
export default async function ProjectViewPage({
  params,
}: {
  params: Promise<{ projectId: string; phaseId: string; view: string }>;
}) {
  const { projectId, phaseId, view } = await params;
  if (!views.includes(view as (typeof views)[number])) notFound();
  return (
    <FlowWorkspace
      projectId={projectId}
      phaseId={phaseId}
      view={view as (typeof views)[number]}
    />
  );
}
