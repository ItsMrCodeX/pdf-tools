import { ImagesToPdfTool } from '../components/ImagesToPdfTool'
import { ToolPage } from '../components/ToolPage'
import { TOOL_BY_ID } from '../lib/catalog'

export function ImagesPage() {
  const tool = TOOL_BY_ID.images

  return (
    <ToolPage title={tool.title} description={tool.pageDescription}>
      <ImagesToPdfTool />
    </ToolPage>
  )
}
