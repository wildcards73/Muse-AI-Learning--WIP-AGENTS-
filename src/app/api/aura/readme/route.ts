import { promises as fs } from "fs";
import path from "path";
import { WORKSPACE, ensureWorkspace } from "@/lib/workspace";
import { PROGRAM_DOCS, AGENT_DOCS } from "@/lib/program-docs";

export const dynamic = "force-dynamic";

export async function GET() {
  let readme = ""; let workspaceReadme = ""; let readmePath = path.join(process.cwd(), "README.md");
  try { readme = await fs.readFile(readmePath, "utf8"); } catch (e:any) { readme = `# README.md not found on server\n\nExpected at ${readmePath}\n${e.message}`; }
  try { await ensureWorkspace(); workspaceReadme = await fs.readFile(path.join(WORKSPACE, "README.md"), "utf8"); } catch {}
  const stat = await fs.stat(readmePath).catch(()=>null);
  return Response.json({
    ok: true,
    readmePath,
    readmeBytes: readme.length,
    readmeModified: stat ? stat.mtime.toISOString() : null,
    readme,
    workspaceReadme,
    workspacePath: WORKSPACE,
    programCount: PROGRAM_DOCS.length,
    programs: PROGRAM_DOCS.map(p=>({ id:p.id, label:p.label, group:p.group })),
    agentCount: AGENT_DOCS.length,
  });
}
