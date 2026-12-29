import { areas } from '../../../../lib/knowledge';
import type { SearchRow } from '../../../../lib/knowledge-labels';

export const dynamic = 'force-static';

export function GET() {
  const rows = areas.flatMap((area) => area.topics.map(
    ({ id, title, priority, level, what, why }): SearchRow => [id, title, area.id, priority, level, what, why],
  ));
  return Response.json(rows);
}
