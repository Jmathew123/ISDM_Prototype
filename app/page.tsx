'use client'

import { useState, useEffect } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DispatcherView } from '@/components/ems/dispatcher-view'
import { ParamedicView } from '@/components/ems/paramedic-view'
import { ManagerView } from '@/components/ems/manager-view'
import { Radio, Stethoscope, BarChart3 } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'

export default function EMSDispatchSystem() {
  const [activeTab, setActiveTab] = useState('dispatcher')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Spinner className="w-8 h-8 mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">Loading EMS Dispatch System...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center">
                <span className="text-background font-bold text-sm">EMS</span>
              </div>
              <div>
                <h1 className="font-semibold">Dispatch System</h1>
                <p className="text-xs text-muted-foreground">Emergency Medical Services</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm text-muted-foreground">System Online</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6 bg-muted p-1">
            <TabsTrigger value="dispatcher" className="gap-2">
              <Radio className="w-4 h-4" />
              Dispatcher
            </TabsTrigger>
            <TabsTrigger value="paramedic" className="gap-2">
              <Stethoscope className="w-4 h-4" />
              Paramedic
            </TabsTrigger>
            <TabsTrigger value="manager" className="gap-2">
              <BarChart3 className="w-4 h-4" />
              Manager
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dispatcher" className="mt-0">
            <DispatcherView />
          </TabsContent>

          <TabsContent value="paramedic" className="mt-0">
            <ParamedicView />
          </TabsContent>

          <TabsContent value="manager" className="mt-0">
            <ManagerView />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
