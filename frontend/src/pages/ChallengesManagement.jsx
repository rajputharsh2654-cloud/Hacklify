import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const ChallengesManagement = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [hackathon, setHackathon] = useState(null)
  const [challenges, setChallenges] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    difficulty: 'medium'
  })

  useEffect(() => {
    fetchData()
  }, [id])

  const fetchData = async () => {
    try {
      const [hackathonRes, challengesRes] = await Promise.all([
        api.get(`/hackathons/${id}`),
        api.get('/challenges', { params: { hackathon: id } })
      ])

      setHackathon(hackathonRes.data.hackathon)
      setChallenges(challengesRes.data.challenges || [])
    } catch (error) {
      console.error('Error fetching data:', error)
      toast.error('Failed to load challenges')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData({
      ...formData,
      [name]: value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.title.trim()) {
      toast.error('Challenge title is required')
      return
    }

    if (!formData.description.trim()) {
      toast.error('Challenge description is required')
      return
    }

    if (!formData.category.trim()) {
      toast.error('Challenge category is required')
      return
    }

    try {
      if (editingId) {
        // Update existing challenge
        await api.put(`/challenges/${editingId}`, {
          ...formData,
          hackathon: id
        })
        toast.success('Challenge updated successfully!')
      } else {
        // Create new challenge
        await api.post('/challenges', {
          ...formData,
          hackathon: id
        })
        toast.success('Challenge created successfully!')
      }

      setFormData({
        title: '',
        description: '',
        category: '',
        difficulty: 'medium'
      })
      setShowForm(false)
      setEditingId(null)
      fetchData()
    } catch (error) {
      console.error('Error saving challenge:', error)
      toast.error(error.response?.data?.message || 'Failed to save challenge')
    }
  }

  const handleEdit = (challenge) => {
    setFormData({
      title: challenge.title,
      description: challenge.description,
      category: challenge.category || '',
      difficulty: challenge.difficulty || 'medium'
    })
    setEditingId(challenge._id)
    setShowForm(true)
  }

  const handleDelete = async (challengeId) => {
    if (window.confirm('Are you sure you want to delete this challenge?')) {
      try {
        await api.delete(`/challenges/${challengeId}`)
        toast.success('Challenge deleted successfully!')
        fetchData()
      } catch (error) {
        console.error('Error deleting challenge:', error)
        toast.error('Failed to delete challenge')
      }
    }
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData({
      title: '',
      description: '',
      category: '',
      difficulty: 'medium'
    })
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

  // Check if user is the organizer
  const isHackathonOwner = hackathon && hackathon.organizer && 
    (typeof hackathon.organizer === 'object' ? hackathon.organizer._id : hackathon.organizer) === (user?.id || user?._id)
  const canManage = user && (user.role === 'admin' || (user.role === 'organizer' && isHackathonOwner))

  if (!canManage) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <p className="text-gray-500">You don't have permission to manage challenges for this hackathon</p>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <button
          onClick={() => navigate(`/hackathons/${id}`)}
          className="text-primary-600 hover:text-primary-700 mb-4"
        >
          ← Back to Hackathon
        </button>
        <h1 className="text-3xl font-bold">Manage Challenges</h1>
        <p className="text-gray-600 mt-2">Hackathon: {hackathon.title}</p>
      </div>

      {/* Form Section */}
      {showForm && (
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-2xl font-bold mb-6">{editingId ? 'Edit Challenge' : 'Create New Challenge'}</h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title *
              </label>
              <input
                type="text"
                name="title"
                required
                placeholder="e.g., Build an AI Chatbot"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={formData.title}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description *
              </label>
              <textarea
                name="description"
                required
                rows="4"
                placeholder="Describe what participants need to build or solve..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={formData.description}
                onChange={handleChange}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category *
                </label>
                <input
                  type="text"
                  name="category"
                  required
                  placeholder="e.g., AI/ML, Web Development"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  value={formData.category}
                  onChange={handleChange}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Difficulty
                </label>
                <select
                  name="difficulty"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  value={formData.difficulty}
                  onChange={handleChange}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>

            <div className="flex space-x-4">
              <button
                type="submit"
                className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700"
              >
                {editingId ? 'Update Challenge' : 'Create Challenge'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="bg-gray-300 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Challenge Button */}
      {!showForm && (
        <div className="mb-8">
          <button
            onClick={() => setShowForm(true)}
            className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700"
          >
            + Add Challenge
          </button>
        </div>
      )}

      {/* Challenges List */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-6">Challenges ({challenges.length})</h2>

          {challenges.length === 0 ? (
            <p className="text-gray-500">No challenges created yet. Click "Add Challenge" to create one.</p>
          ) : (
            <div className="space-y-4">
              {challenges.map((challenge) => (
                <div key={challenge._id} className="border border-gray-200 rounded-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-800">{challenge.title}</h3>
                      <p className="text-gray-600 mt-2">{challenge.description}</p>
                      <div className="flex items-center space-x-4 mt-4">
                        <span className="inline-block bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full">
                          {challenge.category}
                        </span>
                        <span className={`inline-block text-xs px-3 py-1 rounded-full ${
                          challenge.difficulty?.toLowerCase() === 'easy' ? 'bg-green-100 text-green-800' :
                          challenge.difficulty?.toLowerCase() === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {challenge.difficulty ? challenge.difficulty.charAt(0).toUpperCase() + challenge.difficulty.slice(1) : 'Medium'}
                        </span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(challenge)}
                        className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 text-sm"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(challenge._id)}
                        className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600 text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ChallengesManagement
