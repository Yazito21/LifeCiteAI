import { ProjectShell } from "@/components/project-shell";

// The header and tabs live here so they stay on screen while switching tabs.
export default function ProjectLayout({ children }: { children: React.ReactNode }) {
  return <ProjectShell>{children}</ProjectShell>;
}
