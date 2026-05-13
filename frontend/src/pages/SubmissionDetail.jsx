import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const SubmissionDetail = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const [submission, setSubmission] = useState(null)
  const [scoreSummary, setScoreSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSubmission()
  }, [id])

  const fetchSubmission = async () => {
    try {
      const response = await api.get(`/submissions/${id}`)
      setSubmission(response.data.submission)

      // Fetch score summary
      try {
        const sumRes = await api.get(`/scores/submission/${id}/summary`)
        setScoreSummary(sumRes.data.summary)
      } catch (err) {
        setScoreSummary(null)
      }
    } catch (error) {
      console.error('Error fetching submission:', error)
      toast.error('Failed to fetch submission details')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    try {
      await api.post(`/submissions/${id}/submit`)
      toast.success('Submission submitted successfully!')
      fetchSubmission()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!submission) {
    return <div className="max-w-7xl mx-auto px-4 py-8">Submission not found</div>
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-lg shadow-md p-8">
        <h1 className="text-4xl font-bold mb-4">{submission.title}</h1>

        {/* Status */}
        <div className="mb-6">
          <span
            className={`px-3 py-1 rounded-full text-sm font-semibold ${
              submission.status === 'submitted'
                ? 'bg-green-100 text-green-800'
                : submission.status === 'judged'
                ? 'bg-blue-100 text-blue-800'
                : submission.status === 'under-review'
                ? 'bg-yellow-100 text-yellow-800'
                : 'bg-gray-100 text-gray-800'
            }`}
          >
            {submission.status}
          </span>
        </div>

        {/* Description */}
        <div className="prose max-w-none mb-8">
          <h2 className="text-2xl font-semibold mb-2">Description</h2>
          <p className="text-gray-700">{submission.description}</p>
        </div>

        {/* Main Grid */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div>
            <h3 className="text-lg font-semibold mb-2">Team</h3>
            <p className="text-gray-600">{submission.team?.name || 'N/A'}</p>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Challenge</h3>
            <p className="text-gray-600">{submission.challenge?.title || 'N/A'}</p>
          </div>

          {/* Repository */}
          {submission.repositoryUrl && (
            <div>
              <h3 className="text-lg font-semibold mb-2">Repository</h3>
              <a
                href={submission.repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 hover:underline"
              >
                {submission.repositoryUrl}
              </a>

              {/* Score Summary */}
              {scoreSummary && scoreSummary.totalJudges > 0 && (
                <div className="bg-white rounded-lg shadow-md p-6 mt-6">
                  <h3 className="text-xl font-semibold mb-2">Scores</h3>

                  <div className="mb-4">
                    <span className="text-3xl font-bold text-primary-600">
                      {scoreSummary.averageScore}
                    </span>
                    <span className="text-sm text-gray-600 ml-2">
                      average ({scoreSummary.totalJudges} judges)
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 text-left">
                        <tr>
                          <th className="px-4 py-2">Judge</th>
                          <th className="px-4 py-2">Score</th>
                          <th className="px-4 py-2">Comments</th>
                          <th className="px-4 py-2">Date</th>
                        </tr>
                      </thead>

                      <tbody>
                        {scoreSummary.scores.map((s, idx) => (
                          <tr key={idx} className="border-t">
                            <td className="px-4 py-2">
                              {s.judge?.name || s.judge?.email || 'Judge'}
                            </td>
                            <td className="px-4 py-2">
                              {s.totalScore} / {s.maxScore}
                            </td>
                            <td className="px-4 py-2">{s.comments || '-'}</td>
                            <td className="px-4 py-2">
                              {new Date(s.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Demo URL (ONLY if draft + demo exists) */}
        {submission.status === 'draft' && submission.demoUrl && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-2">Demo</h3>
            <a
              href={submission.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-600 hover:underline"
            >
              {submission.demoUrl}
            </a>
          </div>
        )}

        {/* Technologies */}
        {submission.technologies && submission.technologies.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-2">Technologies</h3>
            <div className="flex flex-wrap gap-2">
              {submission.technologies.map((tech, index) => (
                <span
                  key={index}
                  className="bg-primary-100 text-primary-800 px-3 py-1 rounded-full text-sm"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Submit Button */}
        {submission.status === 'draft' && (
          <button
            onClick={handleSubmit}
            className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700"
          >
            Submit for Judging
          </button>
        )}
      </div>
    </div>
  )
}

export default SubmissionDetail
