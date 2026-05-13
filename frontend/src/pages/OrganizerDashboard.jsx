import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import { format } from 'date-fns'

const OrganizerDashboard = () => {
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
        api.get('/hackathons', { params: { organizer: user.id } }),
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

  const myHackathons = hackathons.filter(h => {
    const organizerId = h.organizer?._id || h.organizer
    const userId = user.id || user._id
    return organizerId?.toString() === userId?.toString()
  })

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Organizer Dashboard</h1>
        <Link
          to="/hackathons/new"
          className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
        >
          Create Hackathon
        </Link>
      </div>
      
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">My Hackathons</h3>
          <p className="text-3xl font-bold text-primary-600">{myHackathons.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Total Teams</h3>
          <p className="text-3xl font-bold text-primary-600">{teams.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Submissions</h3>
          <p className="text-3xl font-bold text-primary-600">{submissions.length}</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <h2 className="text-2xl font-bold mb-4">My Hackathons</h2>
          <div className="space-y-4">
            {myHackathons.length === 0 ? (
              <p className="text-gray-500">No hackathons created yet</p>
            ) : (
              myHackathons.map((hackathon) => (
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
                  <div className="text-sm text-gray-500 mt-2">
                    Participants: {hackathon.participants?.length || 0}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">Recent Submissions</h2>
          <div className="space-y-4">
            {submissions.length === 0 ? (
              <p className="text-gray-500">No submissions yet</p>
            ) : (
              submissions.slice(0, 5).map((submission) => (
                <Link
                  key={submission._id}
                  to={`/submissions/${submission._id}`}
                  className="block bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition"
                >
                  <h3 className="text-xl font-semibold mb-2">{submission.title}</h3>
                  <p className="text-gray-600 mb-2">{submission.description.substring(0, 100)}...</p>
                  <div className="text-sm text-gray-500">
                    Team: {submission.team?.name || 'N/A'}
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

export default OrganizerDashboard

