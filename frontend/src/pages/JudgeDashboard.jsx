import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import { format } from 'date-fns'

const JudgeDashboard = () => {
  const { user } = useAuth()
  const [submissions, setSubmissions] = useState([])
  const [scores, setScores] = useState([])
  const [hackathons, setHackathons] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [submissionsRes, scoresRes, hackathonsRes] = await Promise.all([
        api.get('/submissions', { params: { status: 'submitted,under-review' } }),
        api.get('/scores', { params: { judge: user.id || user._id } }),
        api.get('/hackathons', { params: { status: 'judging,active' } })
      ])

      setSubmissions(submissionsRes.data.submissions || [])
      setScores(scoresRes.data.scores || [])
      
      // Filter: Only show hackathons where user (judge) is assigned
      const allHackathons = hackathonsRes.data.hackathons || []
      const userId = user?.id || user?._id
      const assignedHackathons = allHackathons.filter(h => {
        // Check if judges array exists and has items
        if (!h.judges || h.judges.length === 0) return false
        // Check if current user is in judges array
        return h.judges.some(j => {
          const judgeId = typeof j === 'object' ? j._id : j
          return judgeId?.toString() === userId?.toString()
        })
      })
      setHackathons(assignedHackathons)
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
      <h1 className="text-3xl font-bold mb-8">Judge Dashboard</h1>
      
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Pending Submissions</h3>
          <p className="text-3xl font-bold text-primary-600">{submissions.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Scores Given</h3>
          <p className="text-3xl font-bold text-primary-600">{scores.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Active Hackathons</h3>
          <p className="text-3xl font-bold text-primary-600">{hackathons.length}</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">Pending Submissions</h2>
            <Link
              to="/judging"
              className="text-primary-600 hover:text-primary-700 text-sm"
            >
              View All
            </Link>
          </div>
          <div className="space-y-4">
            {submissions.length === 0 ? (
              <p className="text-gray-500">No pending submissions</p>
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
                    Team: {submission.team?.name || 'N/A'} | Challenge: {submission.challenge?.title || 'N/A'}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">My Scores</h2>
          <div className="space-y-4">
            {scores.length === 0 ? (
              <p className="text-gray-500">No scores yet</p>
            ) : (
              scores.slice(0, 5).map((score) => (
                <div key={score._id} className="bg-white p-6 rounded-lg shadow-md">
                  <h3 className="text-xl font-semibold mb-2">{score.submission?.title || 'N/A'}</h3>
                  <div className="text-sm text-gray-500 mb-2">
                    Score: {score.totalScore} / {score.maxScore}
                  </div>
                  {score.isFinal && (
                    <span className="px-2 py-1 rounded bg-green-100 text-green-800 text-xs">
                      Finalized
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default JudgeDashboard

