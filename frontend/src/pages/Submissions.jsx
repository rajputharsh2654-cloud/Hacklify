import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const Submissions = () => {
  const { user } = useAuth()
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSubmissions()
  }, [])

  const fetchSubmissions = async () => {
    try {
      const response = await api.get('/submissions')
      setSubmissions(response.data.submissions || [])
    } catch (error) {
      console.error('Error fetching submissions:', error)
      toast.error('Failed to fetch submissions')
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
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Submissions</h1>
        {user?.role === 'participant' && (
          <Link
            to="/submissions/new"
            className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 font-semibold"
          >
            + Create Submission
          </Link>
        )}
      </div>

      <div className="space-y-4">
        {submissions.length === 0 ? (
          <p className="text-gray-500">No submissions found</p>
        ) : (
          submissions.map((submission) => (
            <Link
              key={submission._id}
              to={`/submissions/${submission._id}`}
              className="block bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-semibold mb-2">{submission.title}</h3>
                  <p className="text-gray-600 mb-2">{submission.description.substring(0, 150)}...</p>
                  <div className="text-sm text-gray-500">
                    Team: {submission.team?.name || 'N/A'} | Challenge: {submission.challenge?.title || 'N/A'}
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                  submission.status === 'submitted' ? 'bg-green-100 text-green-800' :
                  submission.status === 'judged' ? 'bg-blue-100 text-blue-800' :
                  submission.status === 'under-review' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {submission.status}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}

export default Submissions

