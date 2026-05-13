import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const Judging = () => {
  const { user } = useAuth()
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedSubmission, setSelectedSubmission] = useState(null)
  const [challenge, setChallenge] = useState(null)
  const [existingScore, setExistingScore] = useState(null)
  const [scoreData, setScoreData] = useState({
    totalScore: 0,
    maxScore: 100,
    comments: '',
    criteriaScores: [],
    evidence: []
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (user?.role === 'judge') {
      fetchSubmissions()
    }
  }, [user])

  const fetchSubmissions = async () => {
    try {
      // First, get judge's assigned hackathons
      const hacksResponse = await api.get('/hackathons')
      const userId = user?.id || user?._id
      const judgeHackathons = hacksResponse.data.hackathons.filter(h => {
        if (!h.judges || h.judges.length === 0) return false
        return h.judges.some(j => {
          const judgeId = typeof j === 'object' ? j._id : j
          return judgeId?.toString() === userId?.toString()
        })
      })

      // Get submissions for these hackathons
      if (judgeHackathons.length === 0) {
        setSubmissions([])
        setLoading(false)
        return
      }

      // Fetch all submitted submissions
      const response = await api.get('/submissions', { params: { status: 'submitted,under-review' } })
      const allSubmissions = response.data.submissions || []

      // Filter to only show submissions from judge's assigned hackathons
      const judgeHackathonIds = judgeHackathons.map(h => (h._id && h._id.toString) ? h._id.toString() : h._id)
      const filteredSubmissions = allSubmissions.filter(sub => {
        const subHackathon = typeof sub.hackathon === 'object' ? (sub.hackathon._id || sub.hackathon) : sub.hackathon
        const subHackathonId = subHackathon && subHackathon.toString ? subHackathon.toString() : subHackathon
        return judgeHackathonIds.includes(subHackathonId)
      })

      setSubmissions(filteredSubmissions)
    } catch (error) {
      console.error('Error fetching submissions:', error)
      toast.error('Failed to fetch submissions')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectSubmission = async (submission) => {
    setSelectedSubmission(submission)
    setChallenge(null)
    setExistingScore(null)
    setScoreData({
      totalScore: 0,
      maxScore: 100,
      comments: '',
      criteriaScores: [],
      evidence: []
    })

    // Fetch challenge details to get criteria
    try {
      // `submission.challenge` may be populated as an object or just an ID
      const challengeId = typeof submission.challenge === 'object' ? (submission.challenge._id || submission.challenge) : submission.challenge
      const challengeRes = await api.get(`/challenges/${challengeId}`)
      const challenge = challengeRes.data.challenge
      setChallenge(challenge)

      // Initialize criteria scores
      const initCriteria = challenge.criteria.map(c => ({
        criterion: c.criterion,
        points: 0,
        maxPoints: c.maxPoints || 0,
        comments: ''
      }))
      setScoreData(prev => ({
        ...prev,
        criteriaScores: initCriteria,
        maxScore: challenge.maxScore || 100
      }))

      // Check if judge already scored this
      try {
        const scoreRes = await api.get(`/scores?submission=${submission._id}&judge=${user._id}`)
        if (scoreRes.data.scores && scoreRes.data.scores.length > 0) {
          const existing = scoreRes.data.scores[0]
          setExistingScore(existing)
          setScoreData({
            totalScore: existing.totalScore,
            maxScore: existing.maxScore,
            comments: existing.comments || '',
            criteriaScores: existing.criteriaScores || initCriteria,
            evidence: existing.evidence || []
          })
        }
      } catch (err) {
        // No existing score, which is fine
      }
    } catch (error) {
      console.error('Error fetching challenge:', error)
      toast.error('Failed to load challenge details')
    }
  }

  const handleScoreSubmit = async (e) => {
    e.preventDefault()
    
    // Validate that all criteria are scored
    if (challenge && challenge.criteria.length > 0) {
      const allScored = scoreData.criteriaScores.every(cs => cs.points >= 0)
      if (!allScored) {
        toast.error('Please score all criteria')
        return
      }
    }

    // Validate total score
    if (scoreData.totalScore < 0 || scoreData.totalScore > scoreData.maxScore) {
      toast.error(`Total score must be between 0 and ${scoreData.maxScore}`)
      return
    }

    // Ensure criteriaScores sum matches totalScore to satisfy backend validation.
    // If there's a mismatch, distribute the totalScore across criteria proportionally by maxPoints.
    let adjustedCriteria = null
    if (challenge && challenge.criteria?.length > 0 && Array.isArray(scoreData.criteriaScores) && scoreData.criteriaScores.length > 0) {
      const criteria = scoreData.criteriaScores.map(cs => ({ ...cs }))
      const sumCriteria = criteria.reduce((s, c) => s + (parseFloat(c.points) || 0), 0)
      const desiredTotal = parseFloat(scoreData.totalScore) || 0

      if (Math.abs(sumCriteria - desiredTotal) > 0.1) {
        // Try to distribute proportionally by maxPoints from challenge.criteria
        const maxPointsArr = challenge.criteria.map(c => c.maxPoints || 0)
        const totalMax = maxPointsArr.reduce((s, v) => s + v, 0)

        if (totalMax > 0) {
          let distributed = []
          let acc = 0
          for (let i = 0; i < criteria.length; i++) {
            const mp = maxPointsArr[i] || 0
            const pts = parseFloat(((mp / totalMax) * desiredTotal).toFixed(2))
            distributed.push(pts)
            acc += pts
          }
          // Fix rounding residual on last criterion
          const residual = Math.round((desiredTotal - acc) * 100) / 100
          distributed[distributed.length - 1] = Math.round((distributed[distributed.length - 1] + residual) * 100) / 100

          const newCriteria = criteria.map((c, idx) => ({ ...c, points: distributed[idx] }))
          adjustedCriteria = newCriteria
          setScoreData(prev => ({ ...prev, criteriaScores: newCriteria, totalScore: desiredTotal }))
          toast.success('Adjusted criterion scores to match total score')
        } else {
          // If no maxPoints to base distribution on, and criteria exist, block submit and ask user to match
          toast.error('Please make sure the sum of criterion scores equals the total score')
          return
        }
      }
    }

    setSubmitting(true)
    try {
      // Coerce numeric fields to numbers to satisfy backend validators
      const criteriaSource = adjustedCriteria || scoreData.criteriaScores
      const payload = {
        submission: selectedSubmission._id,
        totalScore: parseFloat(scoreData.totalScore) || 0,
        maxScore: parseFloat(scoreData.maxScore) || 0,
        comments: scoreData.comments || '',
        evidence: scoreData.evidence || [],
        ...(Array.isArray(criteriaSource) && criteriaSource.length > 0 ? {
          criteriaScores: criteriaSource.map(cs => ({
            criterion: cs.criterion,
            points: parseFloat(cs.points) || 0,
            maxPoints: cs.maxPoints !== undefined ? (parseFloat(cs.maxPoints) || 0) : undefined,
            comments: cs.comments || ''
          }))
        } : {})
      }

      const res = await api.post('/scores', payload)
      toast.success(existingScore ? 'Score updated successfully!' : 'Score submitted successfully!')
      setSelectedSubmission(null)
      setChallenge(null)
      setExistingScore(null)
      setScoreData({ totalScore: 0, maxScore: 100, comments: '', criteriaScores: [], evidence: [] })
      fetchSubmissions()
    } catch (error) {
      const errData = error.response?.data
      console.error('Error submitting score:', error, errData)
      const userMsg = errData?.message || (errData?.errors ? errData.errors.map(e => e.msg).join(', ') : null)
      toast.error(userMsg || 'Failed to submit score')
    } finally {
      setSubmitting(false)
    }
  }

  const updateCriteriaScore = (index, field, value) => {
    const updated = [...scoreData.criteriaScores]
    updated[index] = { ...updated[index], [field]: value }
    setScoreData({ ...scoreData, criteriaScores: updated })
    
    // Auto-update total score
    if (field === 'points') {
      const total = updated.reduce((sum, cs) => sum + parseFloat(cs.points || 0), 0)
      setScoreData(prev => ({ ...prev, totalScore: total }))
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">Judge Submissions</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Submissions List */}
        <div className="lg:col-span-1">
          <h2 className="text-2xl font-semibold mb-4">Pending Submissions</h2>
          <div className="space-y-2 max-h-screen overflow-y-auto">
            {submissions.length === 0 ? (
              <p className="text-gray-500">No submissions to judge</p>
            ) : (
              submissions.map((submission) => (
                <button
                  key={submission._id}
                  onClick={() => handleSelectSubmission(submission)}
                  className={`w-full text-left bg-white p-4 rounded-lg shadow hover:shadow-lg transition ${
                    selectedSubmission?._id === submission._id 
                      ? 'ring-2 ring-primary-600 bg-primary-50' 
                      : ''
                  }`}
                >
                  <h3 className="font-semibold text-sm truncate">{submission.title}</h3>
                  <p className="text-xs text-gray-600 truncate">{submission.team?.name || 'N/A'}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Status: <span className="font-medium">{submission.status}</span>
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Submission Details and Scoring Form */}
        <div className="lg:col-span-2">
          {selectedSubmission ? (
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              {/* Submission Details */}
              <div className="bg-primary-50 p-6 border-b">
                <h2 className="text-2xl font-semibold mb-2">{selectedSubmission.title}</h2>
                <div className="space-y-2 text-sm text-gray-600">
                  <div><strong>Team:</strong> {selectedSubmission.team?.name || 'N/A'}</div>
                  <div><strong>Description:</strong> {selectedSubmission.description}</div>
                  {selectedSubmission.repositoryUrl && (
                    <div>
                      <strong>Repository:</strong> 
                      <a href={selectedSubmission.repositoryUrl} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline ml-1">
                        View Code
                      </a>
                    </div>
                  )}
                  {selectedSubmission.demoUrl && (
                    <div>
                      <strong>Demo:</strong> 
                      <a href={selectedSubmission.demoUrl} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline ml-1">
                        View Demo
                      </a>
                    </div>
                  )}
                  {selectedSubmission.technologies?.length > 0 && (
                    <div>
                      <strong>Technologies:</strong> {selectedSubmission.technologies.join(', ')}
                    </div>
                  )}
                </div>
              </div>

              {/* Scoring Form */}
              <div className="p-6">
                {existingScore && (
                  <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                    ✓ You have already scored this submission. Submitting will update your score.
                  </div>
                )}

                <form onSubmit={handleScoreSubmit} className="space-y-6">
                  {/* Criteria Scoring */}
                  {challenge && challenge.criteria?.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Scoring Criteria</h3>
                      <div className="space-y-4">
                        {scoreData.criteriaScores.map((criteria, index) => (
                          <div key={index} className="border rounded-lg p-4 bg-gray-50">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <label className="block text-sm font-semibold text-gray-700">
                                  {criteria.criterion}
                                </label>
                                {challenge.criteria[index]?.description && (
                                  <p className="text-xs text-gray-600 mt-1">
                                    {challenge.criteria[index].description}
                                  </p>
                                )}
                              </div>
                              <span className="text-sm font-medium text-primary-600">
                                /{criteria.maxPoints}
                              </span>
                            </div>
                            
                            <div className="flex gap-4 items-end">
                              <div className="flex-1">
                                <input
                                  type="number"
                                  min="0"
                                  max={criteria.maxPoints}
                                  step="0.5"
                                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                                  value={criteria.points}
                                  onChange={(e) => updateCriteriaScore(index, 'points', parseFloat(e.target.value) || 0)}
                                />
                              </div>
                              {/* Visual indicator */}
                              <div className="w-24 h-2 bg-gray-300 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-primary-600 transition-all"
                                  style={{ width: `${(criteria.points / criteria.maxPoints) * 100}%` }}
                                />
                              </div>
                            </div>

                            <textarea
                              placeholder="Comments for this criterion..."
                              rows="2"
                              className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                              value={criteria.comments}
                              onChange={(e) => updateCriteriaScore(index, 'comments', e.target.value)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Total Score */}
                  <div className="border-t pt-4">
                    <div className="flex items-baseline justify-between mb-4">
                      <label className="block text-lg font-semibold text-gray-700">
                        Total Score
                      </label>
                      <div className="text-3xl font-bold text-primary-600">
                        {scoreData.totalScore.toFixed(1)} / {scoreData.maxScore}
                      </div>
                    </div>

                    {/* Score Bar */}
                    <div className="w-full h-4 bg-gray-300 rounded-full overflow-hidden mb-4">
                      <div
                        className="h-full bg-gradient-to-r from-green-400 to-primary-600 transition-all"
                        style={{ width: `${(scoreData.totalScore / scoreData.maxScore) * 100}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Manual Adjustment
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={scoreData.maxScore}
                          step="0.5"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                          value={scoreData.totalScore}
                          onChange={(e) => setScoreData({ ...scoreData, totalScore: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Max Score
                        </label>
                        <input
                          type="number"
                          min="1"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                          value={scoreData.maxScore}
                          onChange={(e) => setScoreData({ ...scoreData, maxScore: parseFloat(e.target.value) || 100 })}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Overall Comments */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Overall Comments
                    </label>
                    <textarea
                      rows="4"
                      maxLength="1000"
                      placeholder="Provide feedback for the team..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                      value={scoreData.comments}
                      onChange={(e) => setScoreData({ ...scoreData, comments: e.target.value })}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {scoreData.comments.length}/1000 characters
                    </p>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-primary-600 text-white px-4 py-3 rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                  >
                    {submitting ? 'Submitting...' : existingScore ? 'Update Score' : 'Submit Score'}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="bg-white p-12 rounded-lg shadow-md text-center text-gray-500">
              <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-lg">Select a submission to start scoring</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Judging

