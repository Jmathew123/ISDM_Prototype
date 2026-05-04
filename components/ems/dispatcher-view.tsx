'use client'

import { useState, useEffect } from 'react'
import { useEMSCalls, type EMSCall, type Priority, type AIAnalysis } from '@/lib/ems-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Phone, MapPin, Clock, AlertTriangle, Brain, User, ChevronRight, Plus } from 'lucide-react'

function formatElapsedTime(timestamp: number): string {
  const elapsed = Math.floor((Date.now() - timestamp) / 1000)
  const minutes = Math.floor(elapsed / 60)
  const seconds = elapsed % 60
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
}

function getPriorityColor(priority: Priority): string {
  switch (priority) {
    case 'critical': return 'bg-red-500'
    case 'high': return 'bg-orange-500'
    case 'medium': return 'bg-yellow-500'
    case 'low': return 'bg-green-500'
  }
}

function getPriorityBadgeVariant(priority: Priority): 'destructive' | 'default' | 'secondary' | 'outline' {
  switch (priority) {
    case 'critical': return 'destructive'
    case 'high': return 'default'
    case 'medium': return 'secondary'
    case 'low': return 'outline'
  }
}

function ConfidenceBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted-foreground w-28 shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full ${color} transition-all duration-300`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-sm font-medium w-10 text-right">{value}%</span>
    </div>
  )
}

function CallRow({ call, isSelected, onSelect }: { call: EMSCall; isSelected: boolean; onSelect: () => void }) {
  const [elapsed, setElapsed] = useState(formatElapsedTime(call.createdAt))
  const [elapsedSeconds, setElapsedSeconds] = useState(Math.floor((Date.now() - call.createdAt) / 1000))

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(formatElapsedTime(call.createdAt))
      setElapsedSeconds(Math.floor((Date.now() - call.createdAt) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [call.createdAt])

  const isStale = elapsedSeconds > 300
  const isUrgentStale = elapsedSeconds > 600

  return (
    <div
      onClick={onSelect}
      className={`p-4 border-b border-border cursor-pointer transition-colors hover:bg-muted/50 ${
        isSelected ? 'bg-muted' : ''
      } ${isUrgentStale ? 'bg-red-50/50' : ''}`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className={`w-2 h-2 rounded-full ${getPriorityColor(call.priority)} shrink-0`} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant={getPriorityBadgeVariant(call.priority)} className="text-xs uppercase">
                {call.priority}
              </Badge>
              <span className="text-sm text-muted-foreground truncate">{call.chiefComplaint}</span>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {call.location}
              </span>
              <span className="flex items-center gap-1">
                <Brain className="w-3 h-3" />
                AI: {call.aiAnalysis.triageScore}
              </span>
              {call.callSource && (
                <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs border ${
                  call.callSource === 'gp-referred'
                    ? 'text-blue-600 border-blue-200 bg-blue-50'
                    : 'text-green-600 border-green-200 bg-green-50'
                }`}>
                  {call.callSource === 'gp-referred' ? 'GP Referred' : 'Self-Called'}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <div className={`flex items-center gap-1 text-sm font-mono ${isUrgentStale ? 'text-red-600 font-bold' : isStale ? 'text-orange-500' : ''}`}>
              {isStale ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3 text-muted-foreground" />}
              {elapsed}
            </div>
            <div className="text-xs text-muted-foreground capitalize">{call.status}</div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </div>
      </div>
      {isUrgentStale && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600 font-medium">
          <AlertTriangle className="w-3 h-3" />
          Waiting over 10 minutes — requires immediate attention
        </div>
      )}
    </div>
  )
}

function PatientDetailsPanel({ call, onDispatch }: { call: EMSCall; onDispatch: () => void }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Patient Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">Age</span>
              <p className="font-medium">{call.patientAge} years</p>
            </div>
            <div>
              <span className="text-muted-foreground">Gender</span>
              <p className="font-medium capitalize">{call.patientGender}</p>
            </div>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">Chief Complaint</span>
            <p className="font-medium text-sm">{call.chiefComplaint}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Location</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-muted-foreground mt-0.5" />
            <div>
              <p className="font-medium">{call.address}</p>
              <p className="text-muted-foreground">{call.location}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Caller Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-muted-foreground" />
            <span>{call.callerName}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-muted-foreground" />
            <span>{call.callerPhone}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">AI Triage Analysis</CardTitle>
            <Badge variant="outline" className="text-xs">
              {call.aiAnalysis.overallConfidence}% confidence
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Reported Symptoms */}
          <div>
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Reported Symptoms</span>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {call.aiAnalysis.symptoms.map((symptom, index) => (
                <span
                  key={index}
                  className="px-2 py-1 text-xs rounded-full bg-muted text-foreground border border-border"
                >
                  {symptom}
                </span>
              ))}
            </div>
          </div>

          {/* Confidence Bars */}
          <div className="space-y-3">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">AI Confidence Metrics</span>
            
            <ConfidenceBar 
              label="AMI Likelihood" 
              value={call.aiAnalysis.amiLikelihood} 
              color={call.aiAnalysis.amiLikelihood > 70 ? 'bg-red-500' : call.aiAnalysis.amiLikelihood > 40 ? 'bg-orange-500' : 'bg-green-500'}
            />
            <ConfidenceBar 
              label="Symptom Match" 
              value={call.aiAnalysis.symptomMatch} 
              color={call.aiAnalysis.symptomMatch > 80 ? 'bg-red-500' : call.aiAnalysis.symptomMatch > 60 ? 'bg-orange-500' : 'bg-yellow-500'}
            />
            <ConfidenceBar 
              label="Time Sensitivity" 
              value={call.aiAnalysis.timeSensitivity} 
              color={call.aiAnalysis.timeSensitivity > 80 ? 'bg-red-500' : call.aiAnalysis.timeSensitivity > 50 ? 'bg-orange-500' : 'bg-green-500'}
            />
          </div>

          {/* Overall Triage Score */}
          <div className="pt-2 border-t border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Overall Triage Score</span>
              <span className="text-lg font-bold">{call.aiAnalysis.triageScore}</span>
            </div>
            <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full ${getPriorityColor(call.priority)} transition-all duration-300`}
                style={{ width: `${call.aiAnalysis.triageScore}%` }}
              />
            </div>
          </div>

          {/* AI Recommendation */}
          <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border">
            <AlertTriangle className={`w-4 h-4 mt-0.5 shrink-0 ${
              call.priority === 'critical' ? 'text-red-500' :
              call.priority === 'high' ? 'text-orange-500' :
              call.priority === 'medium' ? 'text-yellow-500' : 'text-green-500'
            }`} />
            <span className="text-sm leading-relaxed">{call.aiAnalysis.recommendation}</span>
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={onDispatch}
        className="w-full"
        size="lg"
        disabled={call.status !== 'pending'}
      >
        {call.status === 'pending' ? 'Dispatch Unit' : 'Already Dispatched'}
      </Button>
    </div>
  )
}

export function DispatcherView() {
  const { pendingCalls, dispatchCall, addCall } = useEMSCalls()
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null)

  const selectedCall = pendingCalls.find(c => c.id === selectedCallId)

  const handleDispatch = () => {
    if (selectedCallId) {
      dispatchCall(selectedCallId)
      setSelectedCallId(null)
    }
  }

  return (
    <div className="h-full flex gap-6">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold">Live Call Queue</h2>
            <p className="text-sm text-muted-foreground">{pendingCalls.length} pending calls</p>
          </div>
          <Button onClick={addCall} variant="outline" size="sm">
            <Plus className="w-4 h-4 mr-1" />
            Simulate Call
          </Button>
        </div>
        <Card className="flex-1 overflow-hidden">
          <ScrollArea className="h-[calc(100vh-220px)]">
            {pendingCalls.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <Phone className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No pending calls</p>
              </div>
            ) : (
              pendingCalls.map(call => (
                <CallRow
                  key={call.id}
                  call={call}
                  isSelected={selectedCallId === call.id}
                  onSelect={() => setSelectedCallId(call.id)}
                />
              ))
            )}
          </ScrollArea>
        </Card>
      </div>

      <div className="w-96 shrink-0 h-[calc(100vh-220px)] overflow-y-auto">
        {selectedCall ? (
          <PatientDetailsPanel call={selectedCall} onDispatch={handleDispatch} />
        ) : (
          <Card className="h-full flex items-center justify-center">
            <div className="text-center text-muted-foreground p-8">
              <ChevronRight className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>Select a call to view details</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}