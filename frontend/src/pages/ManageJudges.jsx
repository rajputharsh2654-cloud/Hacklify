import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const ManageJudges = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [hackathon, setHackathon] = useState(null)
  const [judges, setJudges] = useState([])
  const [availableUsers, setAvailableUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedJudgeId, setSelectedJudgeId] = useState('')

  useEffect(() => {
    fetchHackathonAndJudges()
    fetchAvailableUsers()
  }, [id])

  const fetchHackathonAndJudges = async () => {
    try {
      const response = await api.get(`/hackathons/${id}`)
      setHackathon(response.data.hackathon)
      setJudges(response.data.hackathon.judges || [])
    } catch (error) {
      console.error('Error fetching hackathon:', error)
      toast.error('Failed to load hackathon')
      navigate('/hackathons')
    } finally {
      setLoading(false)
    }
  }

  const fetchAvailableUsers = async () => {
    try {
      // Fetch all users - in a real app you'd have a dedicated endpoint
      const response = await api.get('/auth/users')
      setAvailableUsers(response.data.users || [])
    } catch (error) {
      console.error('Error fetching users:', error)
      // This is okay if the endpoint doesn't exist
    }
  }

  const handleAddJudge = async (e) => {
    e.preventDefault()
    if (!selectedJudgeId) {
      toast.error('Please select a judge')
      return
    }

    try {
      await api.post(`/hackathons/${id}/judges`, { judgeId: selectedJudgeId })
      toast.success('Judge added successfully')
      fetchHackathonAndJudges()
      setSelectedJudgeId('')
    } catch (error) {
      console.error('Error adding judge:', error)
      toast.error(error.response?.data?.message || 'Failed to add judge')
    }
  }

  const handleRemoveJudge = async (judgeId) => {
    if (!window.confirm('Are you sure you want to remove this judge?')) {
      return
    }

    try {
      await api.delete(`/hackathons/${id}/judges/${judgeId}`)
      toast.success('Judge removed successfully')
      fetchHackathonAndJudges()
    } catch (error) {
      console.error('Error removing judge:', error)
      toast.error(error.response?.data?.message || 'Failed to remove judge')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!hackathon) {
    return <div className="max-w-7xl mx-auto px-4 py-8">Hackathon not found</div>
  }

  const filteredJudges = judges.filter(judge => {
    const judgeData = typeof judge === 'object' ? judge : { _id: judge }
    const name = judgeData.name || judgeData.email || ''
    return name.toLowerCase().includes(searchTerm.toLowerCase())
  })

  const availableJudgesForAdd = availableUsers.filter(user => 
    !judges.some(j => (typeof j === 'object' ? j._id : j) === user._id)
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <button
          onClick={() => navigate(`/hackathons/${id}`)}
          className="text-primary-600 hover:text-primary-700 mb-4"
        >
          ← Back to Hackathon
        </button>
        <h1 className="text-3xl font-bold">{hackathon.title} - Manage Judges</h1>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Add Judge Form */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Add Judge</h2>
          <form onSubmit={handleAddJudge} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Select Judge
              </label>
              <select
                value={selectedJudgeId}
                onChange={(e) => setSelectedJudgeId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">Choose a user...</option>
                {availableJudgesForAdd.map(user => (
                  <option key={user._id} value={user._id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
              {availableJudgesForAdd.length === 0 && (
                <p className="text-sm text-gray-500 mt-2">All users are already judges</p>
              )}
            </div>
            <button
              type="submit"
              className="w-full bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50"
              disabled={!selectedJudgeId}
            >
              Add Judge
            </button>
          </form>
        </div>

        {/* Judges List */}
        <div className="md:col-span-2 bg-white rounded-lg shadow-md p-6">
          <div className="mb-4">
            <h2 className="text-xl font-semibold mb-4">Current Judges ({filteredJudges.length})</h2>
            <input
              type="text"
              placeholder="Search judges..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {filteredJudges.length === 0 ? (
            <p className="text-gray-500">No judges assigned to this hackathon</p>
          ) : (
            <div className="space-y-2">
              {filteredJudges.map(judge => {
                const judgeData = typeof judge === 'object' ? judge : { _id: judge }
                return (
                  <div key={judgeData._id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <div className="font-semibold">{judgeData.name || 'Unknown'}</div>
                      <div className="text-sm text-gray-600">{judgeData.email || 'No email'}</div>
                    </div>
                    <button
                      onClick={() => handleRemoveJudge(judgeData._id)}
                      className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ManageJudges
