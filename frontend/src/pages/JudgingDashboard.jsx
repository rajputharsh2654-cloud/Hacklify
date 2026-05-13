import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const JudgingDashboard = () => {
  const { user } = useAuth()
  const [hackathons, setHackathons] = useState([])
  const [hackathonStats, setHackathonStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [selectedHackathon, setSelectedHackathon] = useState(null)

  useEffect(() => {
    if (user?.role === 'judge') {
      fetchJudgeData()
    }
  }, [user])

  const fetchJudgeData = async () => {
    try {
      // Fetch all hackathons where user is a judge
      const hacksResponse = await api.get('/hackathons')
      const userId = user?.id || user?._id
      const judgeHackathons = hacksResponse.data.hackathons.filter(h => {
        // Check if judges array exists and has items
        if (!h.judges || h.judges.length === 0) return false
        // Check if current user is in judges array
        return h.judges.some(j => {
          const judgeId = typeof j === 'object' ? j._id : j
          return judgeId?.toString() === userId?.toString()
        })
      })
      setHackathons(judgeHackathons)

      // Fetch judge's scores
      const scoresResponse = await api.get('/scores')
      const judgeScores = scoresResponse.data.scores || []

      // Calculate statistics per hackathon
      const stats = {}
      for (const hackathon of judgeHackathons) {
        const hacksScores = judgeScores.filter(s => 
          (typeof s.hackathon === 'object' ? s.hackathon._id : s.hackathon) === hackathon._id
        )

        // Get all submissions for this hackathon
        const submissionsRes = await api.get('/submissions', { 
          params: { 
            hackathon: hackathon._id,
            status: 'submitted,under-review,judged'
          } 
        })
        const submissions = submissionsRes.data.submissions || []

        stats[hackathon._id] = {
          totalSubmissions: submissions.length,
          scoredSubmissions: hacksScores.length,
          pendingSubmissions: submissions.length - hacksScores.length,
          averageScore: hacksScores.length > 0 
            ? (hacksScores.reduce((sum, s) => sum + s.totalScore, 0) / hacksScores.length).toFixed(2)
            : 0,
          scores: hacksScores
        }
      }
      setHackathonStats(stats)
      if (judgeHackathons.length > 0) {
        setSelectedHackathon(judgeHackathons[0]._id)
      }
    } catch (error) {
      console.error('Error fetching judge data:', error)
      toast.error('Failed to load judging dashboard')
    } finally {
      setLoading(false)
    }
  }

  if (user?.role !== 'judge') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <p className="text-gray-500">You must be a judge to access this page</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const currentHackathon = hackathons.find(h => h._id === selectedHackathon)
  const currentStats = hackathonStats[selectedHackathon] || {}

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Judge Dashboard</h1>
        <p className="text-gray-600 mt-2">Overview of your judging assignments and progress</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-8">
        {/* Hackathons Overview */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Assigned Hackathons</h2>
          <div className="space-y-2">
            {hackathons.length === 0 ? (
              <p className="text-gray-500 text-sm">No hackathons assigned</p>
            ) : (
              hackathons.map(hackathon => (
                <button
                  key={hackathon._id}
                  onClick={() => setSelectedHackathon(hackathon._id)}
                  className={`w-full text-left p-4 rounded-lg transition ${
                    selectedHackathon === hackathon._id
                      ? 'bg-primary-600 text-white shadow-lg'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border'
                  }`}
                >
                  <h3 className="font-semibold text-sm">{hackathon.title}</h3>
                  <p className={`text-xs mt-1 ${
                    selectedHackathon === hackathon._id ? 'opacity-90' : 'text-gray-600'
                  }`}>
                    Status: {hackathon.status}
                  </p>
                  {hackathonStats[hackathon._id] && (
                    <p className={`text-xs mt-1 font-medium ${
                      selectedHackathon === hackathon._id ? 'opacity-90' : 'text-primary-600'
                    }`}>
                      {hackathonStats[hackathon._id].scoredSubmissions} / {hackathonStats[hackathon._id].totalSubmissions} scored
                    </p>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Statistics Cards */}
        {currentHackathon && (
          <div className="lg:col-span-2">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* Total Submissions */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="text-3xl font-bold text-primary-600">
                  {currentStats.totalSubmissions || 0}
                </div>
                <p className="text-sm text-gray-600 mt-1">Total Submissions</p>
              </div>

              {/* Scored */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="text-3xl font-bold text-green-600">
                  {currentStats.scoredSubmissions || 0}
                </div>
                <p className="text-sm text-gray-600 mt-1">Scored</p>
              </div>

              {/* Pending */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="text-3xl font-bold text-orange-600">
                  {currentStats.pendingSubmissions || 0}
                </div>
                <p className="text-sm text-gray-600 mt-1">Pending</p>
              </div>

              {/* Average Score */}
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="text-3xl font-bold text-purple-600">
                  {currentStats.averageScore}
                </div>
                <p className="text-sm text-gray-600 mt-1">Avg. Score</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="bg-white p-6 rounded-lg shadow-md mt-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold">Scoring Progress</h3>
                <span className="text-sm text-gray-600">
                  {currentStats.totalSubmissions > 0 
                    ? Math.round((currentStats.scoredSubmissions / currentStats.totalSubmissions) * 100)
                    : 0}%
                </span>
              </div>
              <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary-500 to-primary-600 transition-all"
                  style={{
                    width: `${currentStats.totalSubmissions > 0 
                      ? (currentStats.scoredSubmissions / currentStats.totalSubmissions) * 100
                      : 0}%`
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recent Scores Table */}
      {currentHackathon && currentStats.scores && currentStats.scores.length > 0 && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">Your Scores - {currentHackathon.title}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Submission</th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Team</th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Score</th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Percentage</th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-700">Scored At</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {currentStats.scores.map(score => {
                  const percentage = ((score.totalScore / score.maxScore) * 100).toFixed(0);
                  const isHighScore = percentage >= 80;
                  const isMediumScore = percentage >= 60;
                  
                  return (
                    <tr key={score._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <Link
                          to={`/submissions/${score.submission._id}`}
                          className="text-primary-600 hover:underline font-medium"
                        >
                          {score.submission.title}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {score.submission.team?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`font-semibold ${
                          isHighScore ? 'text-green-600' :
                          isMediumScore ? 'text-blue-600' :
                          'text-orange-600'
                        }`}>
                          {score.totalScore.toFixed(1)} / {score.maxScore}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-gray-300 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                isHighScore ? 'bg-green-500' :
                                isMediumScore ? 'bg-blue-500' :
                                'bg-orange-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-gray-600">{percentage}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(score.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Action Button */}
      <div className="mt-8">
        <Link
          to="/judging"
          className="inline-block bg-primary-600 text-white px-6 py-3 rounded-md hover:bg-primary-700 font-semibold"
        >
          Continue Judging →
        </Link>
      </div>
    </div>
  )
}

export default JudgingDashboard
