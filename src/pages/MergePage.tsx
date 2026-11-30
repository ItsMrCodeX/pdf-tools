import { MergeTool } from '../components/MergeTool'
import { ToolPage } from '../components/ToolPage'
import { TOOL_BY_ID } from '../lib/catalog'

export function MergePage() {
  const tool = TOOL_BY_ID.merge

  return (
    <ToolPage title={tool.title} description={tool.pageDescription}>
      <MergeTool />
    </ToolPage>
  )
}
