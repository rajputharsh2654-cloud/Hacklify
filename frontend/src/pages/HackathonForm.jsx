import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const HackathonForm = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { id } = useParams()
  const [loading, setLoading] = useState(false)
  const [pageLoading, setPageLoading] = useState(id && id !== 'new')
  const isEditMode = id && id !== 'new'
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    registrationStart: '',
    registrationEnd: '',
    startDate: '',
    endDate: '',
    maxParticipants: '',
    maxTeamSize: 4,
    minTeamSize: 1,
    status: 'draft',
    tags: '',
    rules: '',
    prizes: []
  })

  // Load existing hackathon data if in edit mode
  useEffect(() => {
    if (isEditMode) {
      fetchHackathon()
    }
  }, [id])

  const fetchHackathon = async () => {
    try {
      const response = await api.get(`/hackathons/${id}`)
      const hackathon = response.data.hackathon

      setFormData({
        title: hackathon.title || '',
        description: hackathon.description || '',
        registrationStart: hackathon.registrationStart ? new Date(hackathon.registrationStart).toISOString().slice(0, 16) : '',
        registrationEnd: hackathon.registrationEnd ? new Date(hackathon.registrationEnd).toISOString().slice(0, 16) : '',
        startDate: hackathon.startDate ? new Date(hackathon.startDate).toISOString().slice(0, 16) : '',
        endDate: hackathon.endDate ? new Date(hackathon.endDate).toISOString().slice(0, 16) : '',
        maxParticipants: hackathon.maxParticipants || '',
        maxTeamSize: hackathon.maxTeamSize || 4,
        minTeamSize: hackathon.minTeamSize || 1,
        status: hackathon.status || 'draft',
        tags: Array.isArray(hackathon.tags) ? hackathon.tags.join(', ') : '',
        rules: Array.isArray(hackathon.rules) ? hackathon.rules.join('\n') : '',
        prizes: hackathon.prizes || []
      })
    } catch (error) {
      console.error('Error fetching hackathon:', error)
      toast.error('Failed to load hackathon details')
      navigate('/hackathons')
    } finally {
      setPageLoading(false)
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
    setLoading(true)

    try {
      const submitData = {
        ...formData,
        maxParticipants: formData.maxParticipants ? parseInt(formData.maxParticipants) : null,
        maxTeamSize: parseInt(formData.maxTeamSize),
        minTeamSize: parseInt(formData.minTeamSize),
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
        rules: formData.rules ? formData.rules.split('\n').filter(r => r.trim()) : []
      }

      let response
      if (isEditMode) {
        response = await api.put(`/hackathons/${id}`, submitData)
        toast.success('Hackathon updated successfully!')
      } else {
        response = await api.post('/hackathons', submitData)
        toast.success('Hackathon created successfully!')
      }
      navigate(`/hackathons/${response.data.hackathon._id}`)
    } catch (error) {
      console.error('Error:', error)
      toast.error(error.response?.data?.message || `Failed to ${isEditMode ? 'update' : 'create'} hackathon`)
    } finally {
      setLoading(false)
    }
  }

  if (user?.role !== 'organizer' && user?.role !== 'admin') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <p className="text-gray-500">You must be an organizer or admin to create hackathons</p>
      </div>
    )
  }

  if (pageLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">{isEditMode ? 'Edit Hackathon' : 'Create New Hackathon'}</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-8">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title *
            </label>
            <input
              type="text"
              name="title"
              required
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
              rows="5"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Registration Start *
              </label>
              <input
                type="datetime-local"
                name="registrationStart"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={formData.registrationStart}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Registration End *
              </label>
              <input
                type="datetime-local"
                name="registrationEnd"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={formData.registrationEnd}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date *
              </label>
              <input
                type="datetime-local"
                name="startDate"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={formData.startDate}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Date *
              </label>
              <input
                type="datetime-local"
                name="endDate"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={formData.endDate}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Min Team Size
              </label>
              <input
                type="number"
                name="minTeamSize"
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={formData.minTeamSize}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Max Team Size
              </label>
              <input
                type="number"
                name="maxTeamSize"
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={formData.maxTeamSize}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Max Participants (optional)
              </label>
              <input
                type="number"
                name="maxParticipants"
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={formData.maxParticipants}
                onChange={handleChange}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              name="status"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              value={formData.status}
              onChange={handleChange}
            >
              <option value="draft">Draft</option>
              <option value="upcoming">Upcoming</option>
              <option value="registration">Registration Open</option>
              <option value="active">Active (Happening Now)</option>
              <option value="judging">Judging Phase</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              name="tags"
              placeholder="AI, Web Development, Mobile"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              value={formData.tags}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Rules (one per line)
            </label>
            <textarea
              name="rules"
              rows="5"
              placeholder="Rule 1&#10;Rule 2&#10;Rule 3"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              value={formData.rules}
              onChange={handleChange}
            />
          </div>

          <div className="flex space-x-4">
            <button
              type="submit"
              disabled={loading}
              className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (isEditMode ? 'Updating...' : 'Creating...') : (isEditMode ? 'Update Hackathon' : 'Create Hackathon')}
            </button>
            <button
              type="button"
              onClick={() => navigate(isEditMode ? `/hackathons/${id}` : '/hackathons')}
              className="bg-gray-300 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-400"
            >
              Cancel
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

export default HackathonForm

