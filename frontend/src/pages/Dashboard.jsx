import React from 'react'
import { useAuth } from '../context/AuthContext'
import AdminDashboard from './AdminDashboard'
import OrganizerDashboard from './OrganizerDashboard'
import JudgeDashboard from './JudgeDashboard'
import ParticipantDashboard from './ParticipantDashboard'

const Dashboard = () => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  // Render role-specific dashboard
  switch (user?.role) {
    case 'admin':
      return <AdminDashboard />
    case 'organizer':
      return <OrganizerDashboard />
    case 'judge':
      return <JudgeDashboard />
    case 'participant':
    default:
      return <ParticipantDashboard />
  }
}

export default Dashboard

