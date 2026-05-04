'use client'

import { useSyncExternalStore, useCallback } from 'react'

export type Priority = 'critical' | 'high' | 'medium' | 'low'
export type CallStatus = 'pending' | 'dispatched' | 'en-route' | 'on-scene' | 'completed'
export type Outcome = 'transported' | 'treated-on-scene' | 'no-treatment'

export interface AIAnalysis {
  triageScore: number
  overallConfidence: number
  amiLikelihood: number
  symptomMatch: number
  timeSensitivity: number
  symptoms: string[]
  recommendation: string
}

export interface EMSCall {
  id: string
  callerName: string
  callerPhone: string
  location: string
  address: string
  chiefComplaint: string
  patientAge: number
  patientGender: 'male' | 'female' | 'unknown'
  priority: Priority
  aiAnalysis: AIAnalysis
  status: CallStatus
  createdAt: number
  dispatchedAt?: number
  completedAt?: number
  outcome?: Outcome
  notes?: string
  callSource?: 'self-called' | 'gp-referred'
}

export interface EMSStats {
  totalCallsToday: number
  averageResponseTime: number
  activeCalls: number
  completedToday: number
  outcomes: {
    transported: number
    treatedOnScene: number
    noTreatment: number
  }
  callsByPriorityLast7Days: {
    day: string
    critical: number
    high: number
    medium: number
    low: number
  }[]
}

export interface AIThresholds {
  criticalMin: number
  highMin: number
  mediumMin: number
}

// Clinically consistent call scenarios
interface CallScenario {
  complaint: string
  symptoms: string[]
  priority: Priority
  amiLikelihood: number
  symptomMatch: number
  timeSensitivity: number
  recommendation: string
}

const criticalScenarios: CallScenario[] = [
  {
    complaint: 'Cardiac arrest - CPR in progress',
    symptoms: ['Unresponsive', 'No pulse', 'Agonal breathing', 'Cyanosis'],
    priority: 'critical',
    amiLikelihood: 95,
    symptomMatch: 98,
    timeSensitivity: 100,
    recommendation: 'Immediate dispatch. Cardiac arrest confirmed. ALS unit required.'
  },
  {
    complaint: 'Severe chest pain with arm numbness',
    symptoms: ['Crushing chest pain', 'Left arm numbness', 'Diaphoresis', 'Shortness of breath', 'Nausea'],
    priority: 'critical',
    amiLikelihood: 92,
    symptomMatch: 95,
    timeSensitivity: 95,
    recommendation: 'Immediate dispatch. STEMI suspected. Activate cath lab protocol.'
  },
  {
    complaint: 'Stroke symptoms - sudden onset',
    symptoms: ['Facial droop', 'Arm weakness', 'Slurred speech', 'Sudden onset'],
    priority: 'critical',
    amiLikelihood: 15,
    symptomMatch: 94,
    timeSensitivity: 98,
    recommendation: 'Immediate dispatch. Stroke alert. Time-sensitive intervention required.'
  }
]

const highScenarios: CallScenario[] = [
  {
    complaint: 'Severe allergic reaction',
    symptoms: ['Facial swelling', 'Difficulty breathing', 'Hives', 'Known allergy exposure'],
    priority: 'high',
    amiLikelihood: 5,
    symptomMatch: 88,
    timeSensitivity: 85,
    recommendation: 'Priority dispatch. Anaphylaxis possible. Epinephrine may be needed.'
  },
  {
    complaint: 'Diabetic emergency - altered mental status',
    symptoms: ['Confusion', 'Tremors', 'Sweating', 'Known diabetic', 'Missed insulin'],
    priority: 'high',
    amiLikelihood: 8,
    symptomMatch: 82,
    timeSensitivity: 80,
    recommendation: 'Priority dispatch. Hypoglycemia suspected. Glucose administration likely needed.'
  },
  {
    complaint: 'Fall with head injury - elderly patient',
    symptoms: ['Head laceration', 'Dizziness', 'Brief loss of consciousness', 'On blood thinners'],
    priority: 'high',
    amiLikelihood: 3,
    symptomMatch: 78,
    timeSensitivity: 75,
    recommendation: 'Priority dispatch. Anticoagulant use increases bleeding risk. Trauma assessment needed.'
  },
  {
    complaint: 'Severe breathing difficulty',
    symptoms: ['Wheezing', 'Tripod position', 'Accessory muscle use', 'History of COPD'],
    priority: 'high',
    amiLikelihood: 12,
    symptomMatch: 85,
    timeSensitivity: 82,
    recommendation: 'Priority dispatch. Respiratory distress. Bronchodilator and oxygen likely needed.'
  }
]

const mediumScenarios: CallScenario[] = [
  {
    complaint: 'Abdominal pain - moderate severity',
    symptoms: ['Right lower quadrant pain', 'Nausea', 'Low-grade fever', 'Loss of appetite'],
    priority: 'medium',
    amiLikelihood: 2,
    symptomMatch: 72,
    timeSensitivity: 55,
    recommendation: 'Standard dispatch. Possible appendicitis. Hospital evaluation recommended.'
  },
  {
    complaint: 'Minor vehicle accident - neck pain',
    symptoms: ['Neck stiffness', 'Headache', 'No loss of consciousness', 'Ambulatory'],
    priority: 'medium',
    amiLikelihood: 1,
    symptomMatch: 68,
    timeSensitivity: 45,
    recommendation: 'Standard dispatch. Cervical precautions advised. Low mechanism of injury.'
  },
  {
    complaint: 'Fever and body aches',
    symptoms: ['High fever', 'Muscle pain', 'Fatigue', 'Mild dehydration'],
    priority: 'medium',
    amiLikelihood: 3,
    symptomMatch: 65,
    timeSensitivity: 40,
    recommendation: 'Standard dispatch. Viral syndrome likely. Monitor for deterioration.'
  }
]

const lowScenarios: CallScenario[] = [
  {
    complaint: 'Minor laceration - controlled bleeding',
    symptoms: ['Small cut', 'Bleeding controlled', 'No numbness', 'Tetanus up to date'],
    priority: 'low',
    amiLikelihood: 0,
    symptomMatch: 45,
    timeSensitivity: 20,
    recommendation: 'Low priority. Minor wound. Consider clinic referral or self-transport.'
  },
  {
    complaint: 'Medication refill needed',
    symptoms: ['Ran out of medication', 'No acute symptoms', 'Stable condition'],
    priority: 'low',
    amiLikelihood: 0,
    symptomMatch: 30,
    timeSensitivity: 15,
    recommendation: 'Low priority. Non-emergency. Advise pharmacy or urgent care visit.'
  },
  {
    complaint: 'Mild back pain - chronic condition',
    symptoms: ['Chronic lower back pain', 'No new trauma', 'Ambulatory', 'Pain 3/10'],
    priority: 'low',
    amiLikelihood: 1,
    symptomMatch: 40,
    timeSensitivity: 25,
    recommendation: 'Low priority. Chronic condition. Consider alternative transport options.'
  }
]

const locations = [
  { address: '123 Main Street', location: 'Downtown' },
  { address: '456 Oak Avenue', location: 'Westside' },
  { address: '789 Pine Road', location: 'Northgate' },
  { address: '321 Elm Boulevard', location: 'Eastside' },
  { address: '654 Maple Lane', location: 'Southpark' },
  { address: '987 Cedar Drive', location: 'Industrial District' }
]

const names = ['John Smith', 'Maria Garcia', 'James Wilson', 'Sarah Johnson', 'Michael Brown', 'Emily Davis']

function calculateTriageScore(scenario: CallScenario): number {
  return Math.round(
    scenario.amiLikelihood * 0.3 + 
    scenario.symptomMatch * 0.35 + 
    scenario.timeSensitivity * 0.35
  )
}

// Static seed data
const staticSeedData = [
  { scenario: criticalScenarios[0], locIndex: 0, nameIndex: 0, age: 72, gender: 'male' as const, confidence: 94, phone: '(555) 234-5678', callSource: 'self-called' as const },
  { scenario: criticalScenarios[1], locIndex: 1, nameIndex: 1, age: 58, gender: 'female' as const, confidence: 91, phone: '(555) 345-6789', callSource: 'gp-referred' as const },
  { scenario: highScenarios[0], locIndex: 2, nameIndex: 2, age: 34, gender: 'female' as const, confidence: 88, phone: '(555) 456-7890', callSource: 'self-called' as const },
  { scenario: highScenarios[1], locIndex: 3, nameIndex: 3, age: 67, gender: 'male' as const, confidence: 85, phone: '(555) 567-8901', callSource: 'gp-referred' as const },
  { scenario: highScenarios[2], locIndex: 4, nameIndex: 4, age: 81, gender: 'female' as const, confidence: 82, phone: '(555) 678-9012', callSource: 'gp-referred' as const },
  { scenario: mediumScenarios[0], locIndex: 5, nameIndex: 5, age: 28, gender: 'male' as const, confidence: 86, phone: '(555) 789-0123', callSource: 'self-called' as const },
  { scenario: mediumScenarios[1], locIndex: 0, nameIndex: 0, age: 42, gender: 'female' as const, confidence: 83, phone: '(555) 890-1234', callSource: 'self-called' as const },
  { scenario: lowScenarios[0], locIndex: 1, nameIndex: 1, age: 25, gender: 'male' as const, confidence: 89, phone: '(555) 901-2345', callSource: 'self-called' as const },
]

function generateInitialCalls(): EMSCall[] {
  const calls: EMSCall[] = []
  const baseTime = Date.now()

  for (let i = 0; i < staticSeedData.length; i++) {
    const seed = staticSeedData[i]
    const scenario = seed.scenario
    const loc = locations[seed.locIndex]
    const name = names[seed.nameIndex]
    const triageScore = calculateTriageScore(scenario)

    calls.push({
      id: `call-${i}`,
      callerName: name,
      callerPhone: seed.phone,
      location: loc.location,
      address: loc.address,
      chiefComplaint: scenario.complaint,
      patientAge: seed.age,
      patientGender: seed.gender,
      priority: scenario.priority,
      aiAnalysis: {
        triageScore,
        overallConfidence: seed.confidence,
        amiLikelihood: scenario.amiLikelihood,
        symptomMatch: scenario.symptomMatch,
        timeSensitivity: scenario.timeSensitivity,
        symptoms: scenario.symptoms,
        recommendation: scenario.recommendation
      },
      status: 'pending',
      createdAt: baseTime - (i * 120000),
      callSource: seed.callSource
    })
  }

  return calls.sort((a, b) => {
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 }
    if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
      return priorityOrder[a.priority] - priorityOrder[b.priority]
    }
    return a.createdAt - b.createdAt
  })
}

function generateInitialStats(): EMSStats {
  return {
    totalCallsToday: 42,
    averageResponseTime: 8,
    activeCalls: 8,
    completedToday: 0,
    outcomes: {
      transported: 18,
      treatedOnScene: 7,
      noTreatment: 3
    },
    callsByPriorityLast7Days: [
      { day: 'Mon', critical: 3, high: 8, medium: 12, low: 4 },
      { day: 'Tue', critical: 2, high: 11, medium: 9, low: 6 },
      { day: 'Wed', critical: 4, high: 7, medium: 14, low: 3 },
      { day: 'Thu', critical: 1, high: 9, medium: 11, low: 5 },
      { day: 'Fri', critical: 5, high: 12, medium: 8, low: 7 },
      { day: 'Sat', critical: 2, high: 6, medium: 15, low: 4 },
      { day: 'Sun', critical: 3, high: 10, medium: 10, low: 5 },
    ]
  }
}

// Create a simple store with subscription pattern
type Listener = () => void

interface Store {
  calls: EMSCall[]
  stats: EMSStats
  thresholds: AIThresholds
}

let store: Store = {
  calls: generateInitialCalls(),
  stats: generateInitialStats(),
  thresholds: {
    criticalMin: 85,
    highMin: 65,
    mediumMin: 40
  }
}

const listeners = new Set<Listener>()

function emitChange() {
  listeners.forEach(listener => listener())
}

function subscribe(listener: Listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return store
}

function getServerSnapshot() {
  return store
}

// Actions
function dispatchCall(callId: string) {
  const callIndex = store.calls.findIndex(c => c.id === callId)
  if (callIndex !== -1) {
    const newCalls = [...store.calls]
    newCalls[callIndex] = {
      ...newCalls[callIndex],
      status: 'dispatched',
      dispatchedAt: Date.now()
    }
    store = {
      ...store,
      calls: newCalls,
      stats: {
        ...store.stats,
        activeCalls: newCalls.filter(c => c.status !== 'completed').length
      }
    }
    emitChange()
  }
}

function updateCallStatus(callId: string, status: CallStatus) {
  const callIndex = store.calls.findIndex(c => c.id === callId)
  if (callIndex !== -1) {
    const newCalls = [...store.calls]
    newCalls[callIndex] = {
      ...newCalls[callIndex],
      status,
      ...(status === 'completed' ? { completedAt: Date.now() } : {})
    }
    store = {
      ...store,
      calls: newCalls,
      stats: {
        ...store.stats,
        activeCalls: newCalls.filter(c => c.status !== 'completed').length
      }
    }
    emitChange()
  }
}

function completeCall(callId: string, outcome: Outcome, notes?: string) {
  const callIndex = store.calls.findIndex(c => c.id === callId)
  if (callIndex !== -1) {
    const newCalls = [...store.calls]
    newCalls[callIndex] = {
      ...newCalls[callIndex],
      status: 'completed',
      completedAt: Date.now(),
      outcome,
      notes
    }
    
    const newStats = { ...store.stats }
    newStats.completedToday++
    newStats.activeCalls = newCalls.filter(c => c.status !== 'completed').length
    
    if (outcome === 'transported') {
      newStats.outcomes = { ...newStats.outcomes, transported: newStats.outcomes.transported + 1 }
    } else if (outcome === 'treated-on-scene') {
      newStats.outcomes = { ...newStats.outcomes, treatedOnScene: newStats.outcomes.treatedOnScene + 1 }
    } else {
      newStats.outcomes = { ...newStats.outcomes, noTreatment: newStats.outcomes.noTreatment + 1 }
    }
    
    store = {
      ...store,
      calls: newCalls,
      stats: newStats
    }
    emitChange()
  }
}

function addCall() {
  const allScenarios = [...criticalScenarios, ...highScenarios, ...mediumScenarios, ...lowScenarios]
  const scenario = allScenarios[Math.floor(Math.random() * allScenarios.length)]
  const loc = locations[Math.floor(Math.random() * locations.length)]
  const name = names[Math.floor(Math.random() * names.length)]
  const triageScore = calculateTriageScore(scenario)

  const newCall: EMSCall = {
    id: `call-${Date.now()}`,
    callerName: name,
    callerPhone: `(555) ${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 9000) + 1000}`,
    location: loc.location,
    address: loc.address,
    chiefComplaint: scenario.complaint,
    patientAge: Math.floor(Math.random() * 70) + 18,
    patientGender: ['male', 'female'][Math.floor(Math.random() * 2)] as 'male' | 'female',
    priority: scenario.priority,
    aiAnalysis: {
      triageScore,
      overallConfidence: Math.floor(Math.random() * 15) + 80,
      amiLikelihood: scenario.amiLikelihood,
      symptomMatch: scenario.symptomMatch,
      timeSensitivity: scenario.timeSensitivity,
      symptoms: scenario.symptoms,
      recommendation: scenario.recommendation
    },
    status: 'pending',
    createdAt: Date.now(),
    callSource: Math.random() > 0.3 ? 'self-called' : 'gp-referred'
  }

  store = {
    ...store,
    calls: [newCall, ...store.calls],
    stats: {
      ...store.stats,
      totalCallsToday: store.stats.totalCallsToday + 1,
      activeCalls: store.stats.activeCalls + 1
    }
  }
  emitChange()
}

function updateThresholds(newThresholds: Partial<AIThresholds>) {
  const updatedThresholds = { ...store.thresholds, ...newThresholds }
  
  // Recalculate priorities for pending calls
  const newCalls = store.calls.map(call => {
    if (call.status === 'pending') {
      const score = call.aiAnalysis.triageScore
      let priority: Priority = 'low'
      if (score >= updatedThresholds.criticalMin) priority = 'critical'
      else if (score >= updatedThresholds.highMin) priority = 'high'
      else if (score >= updatedThresholds.mediumMin) priority = 'medium'
      
      return { ...call, priority }
    }
    return call
  })
  
  store = {
    ...store,
    calls: newCalls,
    thresholds: updatedThresholds
  }
  emitChange()
}

// Hooks
export function useEMSCalls() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  
  return {
    calls: state.calls,
    pendingCalls: state.calls.filter(c => c.status === 'pending'),
    dispatchedCalls: state.calls.filter(c => c.status === 'dispatched' || c.status === 'en-route' || c.status === 'on-scene'),
    completedCalls: state.calls.filter(c => c.status === 'completed'),
    dispatchCall: useCallback(dispatchCall, []),
    updateCallStatus: useCallback(updateCallStatus, []),
    completeCall: useCallback(completeCall, []),
    addCall: useCallback(addCall, [])
  }
}

export function useEMSStats() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  
  return {
    stats: state.stats
  }
}

export function useAIThresholds() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  
  return {
    thresholds: state.thresholds,
    updateThresholds: useCallback(updateThresholds, [])
  }
}