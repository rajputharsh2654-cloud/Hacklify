import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import { format } from 'date-fns'

const ParticipantDashboard = () => {
  const { user } = useAuth()
  const [hackathons, setHackathons] = useState([])
  const [teams, setTeams] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [hackathonsRes, teamsRes, submissionsRes] = await Promise.all([
        api.get('/hackathons', { params: { status: 'active,registration,upcoming' } }),
        api.get('/teams'),
        api.get('/submissions')
      ])

      setHackathons(hackathonsRes.data.hackathons || [])
      setTeams(teamsRes.data.teams || [])
      setSubmissions(submissionsRes.data.submissions || [])
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">Dashboard</h1>
      
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Active Hackathons</h3>
          <p className="text-3xl font-bold text-primary-600">{hackathons.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">My Teams</h3>
          <p className="text-3xl font-bold text-primary-600">{teams.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Submissions</h3>
          <p className="text-3xl font-bold text-primary-600">{submissions.length}</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <h2 className="text-2xl font-bold mb-4">Active Hackathons</h2>
          <div className="space-y-4">
            {hackathons.length === 0 ? (
              <p className="text-gray-500">No active hackathons</p>
            ) : (
              hackathons.map((hackathon) => (
                <Link
                  key={hackathon._id}
                  to={`/hackathons/${hackathon._id}`}
                  className="block bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition"
                >
                  <h3 className="text-xl font-semibold mb-2">{hackathon.title}</h3>
                  <p className="text-gray-600 mb-2">{hackathon.description.substring(0, 100)}...</p>
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span>Status: {hackathon.status}</span>
                    <span>{format(new Date(hackathon.startDate), 'MMM dd, yyyy')}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">My Teams</h2>
          <div className="space-y-4">
            {teams.length === 0 ? (
              <p className="text-gray-500">No teams yet</p>
            ) : (
              teams.map((team) => (
                <Link
                  key={team._id}
                  to={`/teams/${team._id}`}
                  className="block bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition"
                >
                  <h3 className="text-xl font-semibold mb-2">{team.name}</h3>
                  <p className="text-gray-600 mb-2">
                    Hackathon: {team.hackathon?.title || 'N/A'}
                  </p>
                  <div className="text-sm text-gray-500">
                    Members: {team.members?.length || 0}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ParticipantDashboard

