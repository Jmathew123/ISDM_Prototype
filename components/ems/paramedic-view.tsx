'use client'

import { useState } from 'react'
import { useEMSCalls, type EMSCall, type CallStatus, type Outcome, type Priority } from '@/lib/ems-store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { MapPin, User, Clock, Ambulance, CheckCircle, Stethoscope, XCircle, Brain, AlertTriangle, Phone } from 'lucide-react'

function getPriorityColor(priority: Priority): string {
  switch (priority) {
    case 'critical': return 'bg-red-500'
    case 'high': return 'bg-orange-500'
    case 'medium': return 'bg-yellow-500'
    case 'low': return 'bg-green-500'
  }
}

function getStatusIcon(status: CallStatus) {
  switch (status) {
    case 'dispatched': return <Ambulance className="w-4 h-4" />
    case 'en-route': return <Ambulance className="w-4 h-4" />
    case 'on-scene': return <Stethoscope className="w-4 h-4" />
    case 'completed': return <CheckCircle className="w-4 h-4" />
    default: return <Clock className="w-4 h-4" />
  }
}

function getStatusColor(status: CallStatus): string {
  switch (status) {
    case 'dispatched': return 'text-blue-500'
    case 'en-route': return 'text-orange-500'
    case 'on-scene': return 'text-green-500'
    case 'completed': return 'text-muted-foreground'
    default: return 'text-muted-foreground'
  }
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

function DispatchedCallCard({ 
  call, 
  isSelected, 
  onSelect 
}: { 
  call: EMSCall
  isSelected: boolean
  onSelect: () => void 
}) {
  return (
    <div 
      role="button"
      tabIndex={0}
      className={`rounded-lg border bg-card text-card-foreground cursor-pointer transition-colors outline-none ${
        isSelected 
          ? 'border-foreground bg-muted/30' 
          : 'border-border hover:bg-muted/50'
      }`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect()
        }
      }}
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${getPriorityColor(call.priority)} shrink-0`} />
            <div>
              <p className="font-medium text-sm">{call.chiefComplaint}</p>
              <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                <MapPin className="w-3 h-3" />
                <span>{call.address}</span>
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className={`flex items-center gap-1 text-xs ${getStatusColor(call.status)}`}>
              {getStatusIcon(call.status)}
              <span className="capitalize">{call.status.replace('-', ' ')}</span>
            </div>
            {call.dispatchedAt && (
              <p className="text-xs text-muted-foreground mt-1">
                {formatTime(call.dispatchedAt)}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function CallDetailPanel({ 
  call, 
  onStatusUpdate, 
  onComplete 
}: { 
  call: EMSCall
  onStatusUpdate: (status: CallStatus) => void
  onComplete: (outcome: Outcome, notes: string) => void 
}) {
  const [outcome, setOutcome] = useState<Outcome>('transported')
  const [notes, setNotes] = useState('')

  const handleComplete = () => {
    onComplete(outcome, notes)
    setNotes('')
    setOutcome('transported')
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Call Details</CardTitle>
            <Badge variant="outline" className="capitalize">
              {call.status.replace('-', ' ')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <span className="text-sm text-muted-foreground">Chief Complaint</span>
            <p className="font-medium">{call.chiefComplaint}</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-sm text-muted-foreground">Priority</span>
              <div className="flex items-center gap-2 mt-1">
                <div className={`w-2 h-2 rounded-full ${getPriorityColor(call.priority)}`} />
                <span className="capitalize font-medium">{call.priority}</span>
              </div>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">AI Score</span>
              <p className="font-medium">{call.aiAnalysis.triageScore}/100</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Patient Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-sm text-muted-foreground">Age</span>
              <p className="font-medium">{call.patientAge} years</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">Gender</span>
              <p className="font-medium capitalize">{call.patientGender}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Location</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-muted-foreground mt-0.5" />
            <div>
              <p className="font-medium">{call.address}</p>
              <p className="text-sm text-muted-foreground">{call.location}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Caller</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-muted-foreground" />
            <span>{call.callerName}</span>
            <span className="text-muted-foreground">•</span>
            <span className="text-muted-foreground">{call.callerPhone}</span>
          </div>
          {call.callSource && (
            <div className="mt-2 flex items-center gap-2">
              <Phone className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Source:</span>
              <Badge variant="outline" className={`text-xs ${call.callSource === 'gp-referred' ? 'text-blue-600 border-blue-200 bg-blue-50' : 'text-green-600 border-green-200 bg-green-50'}`}>
                {call.callSource === 'gp-referred' ? 'GP Referred' : 'Self-Called'}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* AI Triage Analysis — key for paramedic prep */}
      <Card className="border-orange-200 bg-orange-50/30">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-orange-500" />
              <CardTitle className="text-base">AI Triage Summary</CardTitle>
            </div>
            <Badge variant="outline" className="text-xs">
              {call.aiAnalysis.overallConfidence}% confidence
            </Badge>
          </div>
          <CardDescription>Prepare equipment based on AI assessment</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'AMI Likelihood', value: call.aiAnalysis.amiLikelihood, high: 70, med: 40 },
              { label: 'Symptom Match', value: call.aiAnalysis.symptomMatch, high: 80, med: 60 },
              { label: 'Time Sensitivity', value: call.aiAnalysis.timeSensitivity, high: 80, med: 50 },
            ].map(({ label, value, high, med }) => {
              const color = value > high ? 'text-red-600 bg-red-50 border-red-200' : value > med ? 'text-orange-600 bg-orange-50 border-orange-200' : 'text-green-600 bg-green-50 border-green-200'
              return (
                <div key={label} className={`rounded-lg border p-2 text-center ${color}`}>
                  <p className="text-lg font-bold">{value}%</p>
                  <p className="text-xs mt-0.5">{label}</p>
                </div>
              )
            })}
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">Reported Symptoms</p>
            <div className="flex flex-wrap gap-1.5">
              {call.aiAnalysis.symptoms.map((s) => (
                <span key={s} className="px-2 py-0.5 text-xs rounded-full bg-muted border border-border">{s}</span>
              ))}
            </div>
          </div>
          <div className="flex items-start gap-2 p-3 rounded-lg bg-white border border-orange-200">
            <AlertTriangle className={`w-4 h-4 mt-0.5 shrink-0 ${call.priority === 'critical' ? 'text-red-500' : call.priority === 'high' ? 'text-orange-500' : 'text-yellow-500'}`} />
            <span className="text-sm leading-relaxed">{call.aiAnalysis.recommendation}</span>
          </div>
        </CardContent>
      </Card>

      {/* Status Update Buttons */}
      {(call.status === 'dispatched' || call.status === 'en-route') && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Update Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              {call.status === 'dispatched' && (
                <Button 
                  onClick={() => onStatusUpdate('en-route')} 
                  variant="outline"
                  className="flex-1"
                >
                  <Ambulance className="w-4 h-4 mr-2" />
                  En Route
                </Button>
              )}
              <Button 
                onClick={() => onStatusUpdate('on-scene')} 
                variant="outline"
                className="flex-1"
              >
                <Stethoscope className="w-4 h-4 mr-2" />
                On Scene
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Outcome Logger - shown when on-scene */}
      {call.status === 'on-scene' && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Log Outcome</CardTitle>
            <CardDescription>Record the call outcome to complete this call</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <Label className="text-sm font-medium">Outcome</Label>
              <RadioGroup value={outcome} onValueChange={(v) => setOutcome(v as Outcome)}>
                <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="transported" id="transported" />
                  <Label htmlFor="transported" className="flex items-center gap-2 cursor-pointer flex-1">
                    <Ambulance className="w-4 h-4 text-blue-500" />
                    <div>
                      <span className="font-medium">Transported</span>
                      <p className="text-xs text-muted-foreground">Patient transported to hospital</p>
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="treated-on-scene" id="treated-on-scene" />
                  <Label htmlFor="treated-on-scene" className="flex items-center gap-2 cursor-pointer flex-1">
                    <Stethoscope className="w-4 h-4 text-green-500" />
                    <div>
                      <span className="font-medium">Treated on Scene</span>
                      <p className="text-xs text-muted-foreground">Patient treated and released</p>
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="no-treatment" id="no-treatment" />
                  <Label htmlFor="no-treatment" className="flex items-center gap-2 cursor-pointer flex-1">
                    <XCircle className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <span className="font-medium">No Treatment</span>
                      <p className="text-xs text-muted-foreground">No treatment required or refused</p>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes" className="text-sm font-medium">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any relevant clinical notes, observations, or handoff details..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
            <Button onClick={handleComplete} className="w-full">
              <CheckCircle className="w-4 h-4 mr-2" />
              Submit Outcome
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function ParamedicView() {
  const { dispatchedCalls, updateCallStatus, completeCall } = useEMSCalls()
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null)

  const selectedCall = dispatchedCalls.find(c => c.id === selectedCallId)

  const handleStatusUpdate = (status: CallStatus) => {
    if (selectedCallId) {
      updateCallStatus(selectedCallId, status)
    }
  }

  const handleComplete = (outcome: Outcome, notes: string) => {
    if (selectedCallId) {
      completeCall(selectedCallId, outcome, notes)
      setSelectedCallId(null)
    }
  }

  return (
    <div className="h-full flex gap-6">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Dispatched Calls</h2>
          <p className="text-sm text-muted-foreground">{dispatchedCalls.length} active calls</p>
        </div>
        <ScrollArea className="flex-1 -mr-4 pr-4">
          {dispatchedCalls.length === 0 ? (
            <Card className="h-48 flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <Ambulance className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No dispatched calls</p>
                <p className="text-xs">Waiting for dispatch...</p>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              {dispatchedCalls.map(call => (
                <DispatchedCallCard
                  key={call.id}
                  call={call}
                  isSelected={selectedCallId === call.id}
                  onSelect={() => setSelectedCallId(call.id)}
                />
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      <div className="w-96 shrink-0">
        {selectedCall ? (
          <ScrollArea className="h-[calc(100vh-180px)]">
            <CallDetailPanel
              key={`${selectedCall.id}-${selectedCall.status}`}
              call={selectedCall}
              onStatusUpdate={handleStatusUpdate}
              onComplete={handleComplete}
            />
          </ScrollArea>
        ) : (
          <Card className="h-full flex items-center justify-center">
            <div className="text-center text-muted-foreground p-8">
              <Stethoscope className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>Select a call to view details</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}