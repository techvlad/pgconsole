// Visual EXPLAIN plan, adapted from pev's PlanView (https://github.com/AlexTatiyants/pev, MIT, see LICENSE).
import { useMemo, useState } from 'react'
import { FlameView } from './components/plan/FlameView'
import { InsightsButton, InsightsPanel } from './components/plan/Findings'
import { Inspector } from './components/plan/Inspector'
import { OutlineView } from './components/plan/OutlineView'
import { StatsStrip } from './components/plan/StatsStrip'
import { TreeView } from './components/plan/TreeView'
import { ViewControls } from './components/plan/ViewControls'
import { analyzePlan } from './lib/analyze'
import { findInsights } from './lib/insights'
import { availableMetrics } from './lib/metrics'
import { parsePlan } from './lib/parse'
import type { Metric, PlanViewMode } from './lib/types'
import './plan-viewer.css'

// Returns the analyzed plan if `value` is EXPLAIN (FORMAT JSON) output, otherwise null.
export function parseJsonPlan(value: unknown) {
  if (typeof value !== 'string' || !value.trimStart().startsWith('[')) return null
  try {
    return analyzePlan(parsePlan(value))
  } catch {
    return null
  }
}

type AnalyzedPlan = NonNullable<ReturnType<typeof parseJsonPlan>>

export function PlanViewer({ plan, query }: { plan: AnalyzedPlan; query: string }) {
  const [view, setView] = useState<PlanViewMode>('tree')
  const [requestedMetric, setMetric] = useState<Metric>('time')
  const [selectedId, setSelectedId] = useState<number>()
  const [focus, setFocus] = useState<{ id: number; seq: number }>()
  const [insightsOpen, setInsightsOpen] = useState(false)

  const findings = useMemo(() => findInsights(plan), [plan])
  const metrics = availableMetrics(plan)
  const metric = metrics.includes(requestedMetric) ? requestedMetric : metrics[0]

  const select = (nodeId: number) => setSelectedId((current) => (current === nodeId ? undefined : nodeId))

  const show = (nodeIds: number[]) => {
    if (!nodeIds.length) {
      setSelectedId(undefined)
      return
    }
    setSelectedId(nodeIds[0])
    setFocus((prev) => ({ id: nodeIds[0], seq: (prev?.seq ?? 0) + 1 }))
  }

  const viewProps = { plan, metric, selectedId, onSelect: select }
  const selected = selectedId !== undefined ? plan.nodes[selectedId] : undefined

  return (
    <div className="pev" onKeyDown={(e) => e.key === 'Escape' && setSelectedId(undefined)}>
      <div className="plan-page">
        <div className="plan-summary">
          <StatsStrip plan={plan} />
          <InsightsButton findings={findings} open={insightsOpen} onToggle={() => setInsightsOpen(!insightsOpen)} />
          <ViewControls view={view} metric={metric} metrics={metrics} onView={setView} onMetric={setMetric} />
        </div>
        {insightsOpen && <InsightsPanel findings={findings} onShow={show} onClose={() => setInsightsOpen(false)} />}

        <div className={`workspace${selected ? ' has-selection' : ''}`}>
          <div className="view-area">
            {view === 'tree' && <TreeView {...viewProps} focus={focus} />}
            {view === 'flame' && <FlameView {...viewProps} />}
            {view === 'outline' && <OutlineView {...viewProps} />}
          </div>
          <Inspector
            plan={plan}
            node={selected}
            query={query}
            findings={findings}
            onSaveQuery={() => {}}
            onSelect={(nodeId) => show([nodeId])}
            onClose={() => setSelectedId(undefined)}
          />
        </div>
      </div>
    </div>
  )
}
