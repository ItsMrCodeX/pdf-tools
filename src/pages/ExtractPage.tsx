import { ExtractTool } from '../components/ExtractTool'
import { ToolPage } from '../components/ToolPage'
import { TOOL_BY_ID } from '../lib/catalog'

export function ExtractPage() {
  const tool = TOOL_BY_ID.extract

  return (
    <ToolPage title={tool.title} description={tool.pageDescription}>
      <ExtractTool />
    </ToolPage>
  )
}
