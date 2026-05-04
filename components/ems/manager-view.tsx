'use client'

import { useState } from 'react'
import { useEMSStats, useAIThresholds, useEMSCalls, EMSCall } from '@/lib/ems-store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Activity, Clock, Phone, CheckCircle, Ambulance, Stethoscope, XCircle, TrendingDown, Heart, DollarSign, AlertTriangle, FileSearch, User, MapPin, Brain, ClipboardList } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

const COST_PER_DISPATCH = 450 // Average cost per ambulance dispatch
const BASELINE_NON_TRANSPORT_RATE = 0.35 // 35% baseline before AI optimization

function StatCard({ 
  title, 
  value, 
  subtitle, 
  icon: Icon 
}: { 
  title: string
  value: string | number
  subtitle?: string
  icon: React.ElementType 
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-semibold mt-1">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
          </div>
          <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
            <Icon className="w-5 h-5 text-muted-foreground" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function NonTransportRateIndicator({ rate }: { rate: number }) {
  const percentage = (rate * 100).toFixed(1)
  const status = rate < 0.15 ? 'good' : rate <= 0.20 ? 'warning' : 'critical'
  
  const statusConfig = {
    good: { 
      color: 'text-green-600', 
      bg: 'bg-green-50', 
      border: 'border-green-200',
      label: 'On Target',
      icon: CheckCircle
    },
    warning: { 
      color: 'text-amber-600', 
      bg: 'bg-amber-50', 
      border: 'border-amber-200',
      label: 'Approaching Limit',
      icon: AlertTriangle
    },
    critical: { 
      color: 'text-red-600', 
      bg: 'bg-red-50', 
      border: 'border-red-200',
      label: 'Above Target',
      icon: AlertTriangle
    }
  }
  
  const config = statusConfig[status]
  const StatusIcon = config.icon
  
  return (
    <Card className={`${config.bg} ${config.border} border-2`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Non-Transport Rate</p>
            <div className="flex items-baseline gap-2 mt-1">
              <p className={`text-4xl font-bold ${config.color}`}>{percentage}%</p>
              <Badge variant="outline" className={`${config.color} border-current`}>
                <StatusIcon className="w-3 h-3 mr-1" />
                {config.label}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Government target: {"<"}15% | Warning threshold: 15-20%
            </p>
          </div>
          <div className={`w-16 h-16 rounded-full ${config.bg} border-4 ${config.border} flex items-center justify-center`}>
            <TrendingDown className={`w-8 h-8 ${config.color}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function AMIPerformanceCard({ 
  accuracy, 
  totalCardiacCalls, 
  correctPredictions 
}: { 
  accuracy: number
  totalCardiacCalls: number
  correctPredictions: number
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-red-500" />
          <CardTitle className="text-base">AMI Detection Performance</CardTitle>
        </div>
        <CardDescription>AI accuracy for cardiac emergency calls</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          <div className="relative w-24 h-24">
            <svg className="w-24 h-24 -rotate-90">
              <circle
                cx="48"
                cy="48"
                r="40"
                stroke="hsl(var(--muted))"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="48"
                cy="48"
                r="40"
                stroke="#ef4444"
                strokeWidth="8"
                fill="none"
                strokeDasharray={`${accuracy * 2.51} 251`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xl font-bold">{accuracy}%</span>
            </div>
          </div>
          <div className="space-y-2">
            <div>
              <p className="text-sm text-muted-foreground">Total Cardiac Calls</p>
              <p className="text-lg font-semibold">{totalCardiacCalls}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Correct Predictions</p>
              <p className="text-lg font-semibold">{correctPredictions}</p>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-4">
          40% of all calls are cardiac-related. Accurate AMI detection is critical for reducing mortality.
        </p>
      </CardContent>
    </Card>
  )
}

function BudgetSavingsCard({ 
  nonTransportAvoided, 
  savings 
}: { 
  nonTransportAvoided: number
  savings: number
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-green-600" />
          <CardTitle className="text-base">Budget Savings Today</CardTitle>
        </div>
        <CardDescription>Cost savings from AI-optimized dispatch decisions</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-3xl font-bold text-green-600">${savings.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {nonTransportAvoided} unnecessary dispatches avoided
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Cost per dispatch</p>
            <p className="text-sm font-medium">${COST_PER_DISPATCH}</p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-border">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Baseline non-transport rate</span>
            <span className="font-medium">{(BASELINE_NON_TRANSPORT_RATE * 100).toFixed(0)}%</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Savings calculated vs. pre-AI baseline dispatch patterns
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

function CallReviewDialog({ call, open, onClose }: { call: EMSCall | null; open: boolean; onClose: () => void }) {
  if (!call) return null

  const completedTime = call.completedAt
    ? new Date(call.completedAt).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' })
    : 'Unknown'
  const createdTime = new Date(call.createdAt).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' })

  const priorityColors: Record<string, string> = {
    critical: 'text-red-600 bg-red-50 border-red-200',
    high: 'text-orange-600 bg-orange-50 border-orange-200',
    medium: 'text-yellow-600 bg-yellow-50 border-yellow-200',
    low: 'text-green-600 bg-green-50 border-green-200',
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5" />
            Call Report — {call.id}
          </DialogTitle>
          <DialogDescription>Non-transport incident review</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-1.5 text-muted-foreground uppercase tracking-wide">
                <User className="w-3.5 h-3.5" /> Patient Info
              </h3>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Name</span><span className="font-medium">{call.callerName}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Age</span><span className="font-medium">{call.patientAge} yrs</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Gender</span><span className="font-medium capitalize">{call.patientGender}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Phone</span><span className="font-medium">{call.callerPhone}</span></div>
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-1.5 text-muted-foreground uppercase tracking-wide">
                <MapPin className="w-3.5 h-3.5" /> Location & Timing
              </h3>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between gap-4"><span className="text-muted-foreground shrink-0">Address</span><span className="font-medium text-right">{call.address}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Received</span><span className="font-medium">{createdTime}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Closed</span><span className="font-medium">{completedTime}</span></div>
              </div>
            </div>
          </div>

          <div className="border-t pt-4 space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Chief Complaint</h3>
            <p className="text-sm font-medium">{call.chiefComplaint}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-muted-foreground">Priority:</span>
              <Badge variant="outline" className={`text-xs capitalize ${priorityColors[call.priority]}`}>{call.priority}</Badge>
              <span className="text-xs text-muted-foreground ml-2">Outcome:</span>
              <Badge variant="outline" className="text-xs capitalize">
                {call.outcome === 'treated-on-scene' ? 'Treated on Scene' : 'No Treatment Required'}
              </Badge>
            </div>
          </div>

          <div className="border-t pt-4 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-1.5 text-muted-foreground uppercase tracking-wide">
              <Brain className="w-3.5 h-3.5" /> AI Triage Analysis
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Triage Score', value: `${call.aiAnalysis.triageScore} / 100` },
                { label: 'Overall Confidence', value: `${call.aiAnalysis.overallConfidence}%` },
                { label: 'AMI Likelihood', value: `${call.aiAnalysis.amiLikelihood}%` },
                { label: 'Symptom Match', value: `${call.aiAnalysis.symptomMatch}%` },
                { label: 'Time Sensitivity', value: `${call.aiAnalysis.timeSensitivity}%` },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between text-sm bg-muted/40 rounded-md px-3 py-2">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-semibold">{value}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Reported Symptoms</p>
              <div className="flex flex-wrap gap-1.5">
                {call.aiAnalysis.symptoms.map((s) => (
                  <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                ))}
              </div>
            </div>
            <div className="bg-muted/40 rounded-md px-3 py-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">AI Recommendation</p>
              <p className="text-sm">{call.aiAnalysis.recommendation}</p>
            </div>
          </div>

          {call.notes && (
            <div className="border-t pt-4 space-y-1.5">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Paramedic Notes</h3>
              <p className="text-sm">{call.notes}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function NonTransportTable({ calls, allCalls, onReview }: {
  calls: Array<{
  id: string
  time: string
  complaint: string
  aiScore: number
  amiLikelihood: number
  outcome: 'transported' | 'treated-on-scene' | 'no-treatment'
  }>
  allCalls: EMSCall[]
  onReview: (call: EMSCall) => void
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Recent Dispatches</CardTitle>
            <CardDescription>All completed calls — review outcomes and flag false positives</CardDescription>
          </div>
          <Badge variant="outline" className="text-muted-foreground">
            {calls.length} calls
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {calls.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileSearch className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No non-transport calls to review</p>
          </div>
        ) : (
          <ScrollArea className="h-64">
            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-4 px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                <div className="col-span-2">Time</div>
                <div className="col-span-3">Chief Complaint</div>
                <div className="col-span-2">AI Score</div>
                <div className="col-span-2">Flag</div>
                <div className="col-span-2">Outcome</div>
                <div className="col-span-1">Action</div>
              </div>
              {calls.map((call) => {
                const fullCall = allCalls.find(c => c.id === call.id)
                const isFalsePositive = call.amiLikelihood > 70 && call.outcome !== 'transported'
                return (
                  <div 
                    key={call.id} 
                    className={`grid grid-cols-12 gap-4 px-3 py-3 rounded-lg border transition-colors items-center ${isFalsePositive ? 'border-amber-300 bg-amber-50/50 hover:bg-amber-50' : 'border-border hover:bg-muted/50'}`}
                  >
                    <div className="col-span-2 text-sm">{call.time}</div>
                    <div className="col-span-3 text-sm font-medium truncate">{call.complaint}</div>
                    <div className="col-span-2">
                      <Badge variant="outline" className="text-xs">
                        {call.aiScore}
                      </Badge>
                    </div>
                    <div className="col-span-2">
                      {isFalsePositive ? (
                        <Badge variant="outline" className="text-xs text-amber-600 border-amber-300 bg-amber-50 flex items-center gap-1 w-fit">
                          <AlertTriangle className="w-3 h-3" />
                          False Pos.
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                    <div className="col-span-2">
                      {call.outcome === 'transported' ? (
                        <span className="flex items-center gap-1 text-xs text-blue-600">
                          <Ambulance className="w-3 h-3" />
                          Transported
                        </span>
                      ) : call.outcome === 'treated-on-scene' ? (
                        <span className="flex items-center gap-1 text-xs text-green-600">
                          <Stethoscope className="w-3 h-3" />
                          Treated
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <XCircle className="w-3 h-3" />
                          No treatment
                        </span>
                      )}
                    </div>
                    <div className="col-span-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => fullCall && onReview(fullCall)}
                        disabled={!fullCall}
                      >
                        Review
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  )
}

const OUTCOME_COLORS = ['#3b82f6', '#22c55e', '#94a3b8']

export function ManagerView() {
  const { stats } = useEMSStats()
  const { thresholds, updateThresholds } = useAIThresholds()
  const { completedCalls } = useEMSCalls()
  const [selectedCall, setSelectedCall] = useState<EMSCall | null>(null)

  const outcomeData = [
    { name: 'Transported', value: stats.outcomes.transported, icon: Ambulance },
    { name: 'Treated on Scene', value: stats.outcomes.treatedOnScene, icon: Stethoscope },
    { name: 'No Treatment', value: stats.outcomes.noTreatment, icon: XCircle }
  ]

  const totalOutcomes = outcomeData.reduce((acc, d) => acc + d.value, 0)
  
  // Calculate non-transport rate
  const nonTransportCount = stats.outcomes.treatedOnScene + stats.outcomes.noTreatment
  const nonTransportRate = totalOutcomes > 0 ? nonTransportCount / totalOutcomes : 0
  
  // Calculate budget savings
  // Baseline would have had 35% non-transport, we compare to current rate
  const expectedNonTransportAtBaseline = Math.round(totalOutcomes * BASELINE_NON_TRANSPORT_RATE)
  const actualNonTransport = nonTransportCount
  const dispatchesAvoided = Math.max(0, expectedNonTransportAtBaseline - actualNonTransport)
  const savings = dispatchesAvoided * COST_PER_DISPATCH
  
  // Mock AMI performance (in real app, this would come from actual data)
  const totalCardiacCalls = Math.round(stats.totalCallsToday * 0.4) // 40% are cardiac
  const amiAccuracy = 94 // 94% accuracy
  const correctPredictions = Math.round(totalCardiacCalls * (amiAccuracy / 100))
  
  // Count false positives: high AMI likelihood but no transport
  const falsePositiveCount = completedCalls.filter(
    c => c.aiAnalysis.amiLikelihood > 70 && (c.outcome === 'treated-on-scene' || c.outcome === 'no-treatment')
  ).length

  // Get all completed calls for the table
  const allDispatchCalls = completedCalls
    .slice(0, 20)
    .map(c => ({
      id: c.id,
      time: c.completedAt ? new Date(c.completedAt).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }) : '--:--',
      complaint: c.chiefComplaint,
      aiScore: c.aiAnalysis.triageScore,
      amiLikelihood: c.aiAnalysis.amiLikelihood,
      outcome: c.outcome as 'transported' | 'treated-on-scene' | 'no-treatment'
    }))

  return (
    <div className="space-y-6">
      <CallReviewDialog
        call={selectedCall}
        open={!!selectedCall}
        onClose={() => setSelectedCall(null)}
      />
      <div>
        <h2 className="text-lg font-semibold">Operations Dashboard</h2>
        <p className="text-sm text-muted-foreground">Real-time performance metrics and dispatch optimization</p>
      </div>

      {/* Non-Transport Rate - Prominent at top */}
      <NonTransportRateIndicator rate={nonTransportRate} />

      {/* Stat Cards */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          title="Total Calls Today"
          value={stats.totalCallsToday}
          icon={Phone}
        />
        <StatCard
          title="Active Calls"
          value={stats.activeCalls}
          icon={Activity}
        />
        <StatCard
          title="Completed Today"
          value={stats.completedToday}
          icon={CheckCircle}
        />
        <StatCard
          title="Avg Response Time"
          value={`${stats.averageResponseTime} min`}
          icon={Clock}
        />
      </div>

      {/* False Positive Alert — shown when count > 0 */}
      {falsePositiveCount > 0 && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-sm">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span><strong>{falsePositiveCount} possible false positive{falsePositiveCount > 1 ? 's' : ''}</strong> detected — high AMI likelihood calls that were not transported. Review below.</span>
        </div>
      )}

      {/* AMI Performance and Budget Savings */}
      <div className="grid grid-cols-2 gap-6">
        <AMIPerformanceCard 
          accuracy={amiAccuracy}
          totalCardiacCalls={totalCardiacCalls}
          correctPredictions={correctPredictions}
        />
        <BudgetSavingsCard 
          nonTransportAvoided={dispatchesAvoided}
          savings={savings}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Calls by Priority (Last 7 Days)</CardTitle>
            <CardDescription>Daily breakdown of call priorities</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.callsByPriorityLast7Days}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="day" 
                    tick={{ fontSize: 12 }} 
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }} 
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="critical" stackId="a" fill="#ef4444" name="Critical" />
                  <Bar dataKey="high" stackId="a" fill="#f97316" name="High" />
                  <Bar dataKey="medium" stackId="a" fill="#eab308" name="Medium" />
                  <Bar dataKey="low" stackId="a" fill="#22c55e" name="Low" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-center gap-4 mt-4">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-red-500" />
                <span className="text-xs text-muted-foreground">Critical</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-orange-500" />
                <span className="text-xs text-muted-foreground">High</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-yellow-500" />
                <span className="text-xs text-muted-foreground">Medium</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-green-500" />
                <span className="text-xs text-muted-foreground">Low</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Today&apos;s Outcomes</CardTitle>
            <CardDescription>
              {totalOutcomes} completed calls
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={outcomeData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {outcomeData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={OUTCOME_COLORS[index]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-center gap-6 mt-2">
              {outcomeData.map((item, index) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: OUTCOME_COLORS[index] }} 
                  />
                  <div className="text-center">
                    <p className="text-lg font-semibold">{item.value}</p>
                    <p className="text-xs text-muted-foreground">{item.name}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Non-Transport Dispatches Table */}
      <NonTransportTable calls={allDispatchCalls} allCalls={completedCalls} onReview={setSelectedCall} />

      {/* AI Threshold Sliders */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4" />
            <CardTitle className="text-base">AI Priority Thresholds</CardTitle>
          </div>
          <CardDescription>
            Adjust the AI score thresholds that determine call priority levels. Changes apply instantly to the Dispatcher queue.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          {/* Two-column sliders */}
          <div className="grid grid-cols-2 gap-8">
            {/* Critical */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="font-semibold">Critical Minimum</Label>
                <span className="text-2xl font-bold text-red-500">{thresholds.criticalMin}</span>
              </div>
              <Slider
                value={[thresholds.criticalMin]}
                onValueChange={([v]) => updateThresholds({ criticalMin: v })}
                max={100}
                min={thresholds.highMin + 5}
                step={5}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{thresholds.highMin + 5}</span>
                <span>100</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Calls with AI scores ≥ {thresholds.criticalMin} are marked as <span className="font-bold text-red-500">CRITICAL</span> priority
              </p>
            </div>

            {/* High */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="font-semibold">High Priority Minimum</Label>
                <span className="text-2xl font-bold text-orange-500">{thresholds.highMin}</span>
              </div>
              <Slider
                value={[thresholds.highMin]}
                onValueChange={([v]) => updateThresholds({ highMin: v })}
                max={thresholds.criticalMin - 5}
                min={thresholds.mediumMin + 5}
                step={5}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{thresholds.mediumMin + 5}</span>
                <span>{thresholds.criticalMin - 5}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Calls with AI scores ≥ {thresholds.highMin} and &lt; {thresholds.criticalMin} are marked as <span className="font-bold text-orange-500">HIGH</span> priority
              </p>
            </div>

            {/* Medium */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="font-semibold">Medium Priority Minimum</Label>
                <span className="text-2xl font-bold text-yellow-500">{thresholds.mediumMin}</span>
              </div>
              <Slider
                value={[thresholds.mediumMin]}
                onValueChange={([v]) => updateThresholds({ mediumMin: v })}
                max={thresholds.highMin - 5}
                min={10}
                step={5}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>10</span>
                <span>{thresholds.highMin - 5}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Calls with AI scores ≥ {thresholds.mediumMin} and &lt; {thresholds.highMin} are marked as <span className="font-bold text-yellow-500">MEDIUM</span> priority
              </p>
            </div>

            {/* Low — informational only */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="font-semibold">Low Priority</Label>
                <span className="text-2xl font-bold text-green-500">0–{thresholds.mediumMin - 1}</span>
              </div>
              <div className="h-5 flex items-center">
                <div className="w-full h-2 rounded-full bg-green-200" />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>0</span>
                <span>{thresholds.mediumMin - 1}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Calls with AI scores below {thresholds.mediumMin} are marked as <span className="font-bold text-green-600">LOW</span> priority
              </p>
            </div>
          </div>

          {/* Live distribution bar */}
          <div className="space-y-2 pt-2 border-t">
            <p className="text-sm font-semibold">Priority Distribution Preview</p>
            <div className="flex rounded-lg overflow-hidden h-10 text-xs font-bold text-white">
              <div
                className="flex items-center justify-center bg-green-500 transition-all duration-300"
                style={{ width: `${thresholds.mediumMin}%` }}
              >
                {thresholds.mediumMin >= 10 && 'LOW'}
              </div>
              <div
                className="flex items-center justify-center bg-yellow-400 transition-all duration-300"
                style={{ width: `${thresholds.highMin - thresholds.mediumMin}%` }}
              >
                {thresholds.highMin - thresholds.mediumMin >= 8 && 'MEDIUM'}
              </div>
              <div
                className="flex items-center justify-center bg-orange-500 transition-all duration-300"
                style={{ width: `${thresholds.criticalMin - thresholds.highMin}%` }}
              >
                {thresholds.criticalMin - thresholds.highMin >= 8 && 'HIGH'}
              </div>
              <div
                className="flex items-center justify-center bg-red-500 transition-all duration-300"
                style={{ width: `${100 - thresholds.criticalMin}%` }}
              >
                {100 - thresholds.criticalMin >= 6 && 'CRITICAL'}
              </div>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground px-0.5">
              <span>0</span>
              <span>{thresholds.mediumMin}</span>
              <span>{thresholds.highMin}</span>
              <span>{thresholds.criticalMin}</span>
              <span>100</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}