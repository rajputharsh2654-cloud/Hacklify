import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const SubmissionForm = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { teamId, hackathonId } = useParams()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [teams, setTeams] = useState([])
  const [challenges, setChallenges] = useState([])
  const [selectedTeam, setSelectedTeam] = useState(teamId || '')
  const [selectedHackathon, setSelectedHackathon] = useState(hackathonId || '')
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    challenge: '',
    repositoryUrl: '',
    demoUrl: '',
    technologies: ''
  })

  useEffect(() => {
    fetchTeamsAndHackathons()
  }, [])

  useEffect(() => {
    if (selectedHackathon) {
      fetchChallenges(selectedHackathon)
    }
  }, [selectedHackathon])

  const fetchTeamsAndHackathons = async () => {
    try {
      const teamsRes = await api.get('/teams')
      setTeams(teamsRes.data.teams || [])
      
      if (teamsRes.data.teams?.length > 0) {
        const firstTeam = teamsRes.data.teams[0]
        setSelectedTeam(firstTeam._id)
        // Handle both object and ID formats for hackathon
        const hackathonId = typeof firstTeam.hackathon === 'object' 
          ? firstTeam.hackathon._id 
          : firstTeam.hackathon
        setSelectedHackathon(hackathonId)
      }
    } catch (error) {
      console.error('Error fetching teams:', error)
      toast.error('Failed to load teams')
    } finally {
      setLoading(false)
    }
  }

  const fetchChallenges = async (hackId) => {
    try {
      const res = await api.get('/challenges', { params: { hackathon: hackId } })
      setChallenges(res.data.challenges || [])
    } catch (error) {
      console.error('Error fetching challenges:', error)
      toast.error('Failed to load challenges')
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

    if (!selectedTeam) {
      toast.error('Please select a team')
      return
    }

    if (!formData.challenge) {
      toast.error('Please select a challenge')
      return
    }

    if (!formData.title.trim()) {
      toast.error('Title is required')
      return
    }

    if (!formData.description.trim()) {
      toast.error('Description is required')
      return
    }

    setSubmitting(true)
    try {
      const submitData = {
        ...formData,
        team: selectedTeam,
        technologies: formData.technologies
          ? formData.technologies.split(',').map(t => t.trim())
          : []
      }

      const response = await api.post('/submissions', submitData)
      toast.success('Submission created successfully!')
      navigate(`/submissions/${response.data.submission._id}`)
    } catch (error) {
      console.error('Error creating submission:', error)
      toast.error(error.response?.data?.message || 'Failed to create submission')
    } finally {
      setSubmitting(false)
    }
  }

  if (user?.role === 'organizer' || user?.role === 'admin' || user?.role === 'judge') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <p className="text-gray-500">Only participants can create submissions</p>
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

  if (teams.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <h2 className="text-2xl font-bold mb-4">No Teams Found</h2>
          <p className="text-gray-600 mb-6">
            You need to create or join a team before submitting a solution.
          </p>
          <button
            onClick={() => navigate('/teams')}
            className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700"
          >
            Go to Teams
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <button
          onClick={() => navigate('/submissions')}
          className="text-primary-600 hover:text-primary-700 mb-4"
        >
          ← Back to Submissions
        </button>
        <h1 className="text-3xl font-bold">Create Submission</h1>
        <p className="text-gray-600 mt-2">Submit your team's solution to a challenge</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-8">
        <div className="space-y-6">
          {/* Team Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Team *
            </label>
            <select
              value={selectedTeam}
              onChange={(e) => {
                const team = teams.find(t => t._id === e.target.value)
                setSelectedTeam(e.target.value)
                if (team) {
                  // Handle both object and ID formats for hackathon
                  const hackathonId = typeof team.hackathon === 'object' 
                    ? team.hackathon._id 
                    : team.hackathon
                  setSelectedHackathon(hackathonId)
                }
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              required
            >
              <option value="">Select a team...</option>
              {teams.map(team => (
                <option key={team._id} value={team._id}>
                  {team.name} ({team.hackathon?.title || 'N/A'})
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Choose the team submitting this solution
            </p>
          </div>

          {/* Challenge Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Challenge *
            </label>
            <select
              name="challenge"
              value={formData.challenge}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              required
            >
              <option value="">Select a challenge...</option>
              {challenges.map(challenge => (
                <option key={challenge._id} value={challenge._id}>
                  {challenge.title}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              {challenges.length === 0
                ? 'No challenges available for this hackathon'
                : 'Select the challenge you are solving'}
            </p>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Submission Title *
            </label>
            <input
              type="text"
              name="title"
              required
              placeholder="e.g., AI-Powered Chatbot Solution"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              value={formData.title}
              onChange={handleChange}
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description *
            </label>
            <textarea
              name="description"
              required
              rows="5"
              placeholder="Describe your solution, approach, and key features..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          {/* Technologies */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Technologies (comma-separated)
            </label>
            <input
              type="text"
              name="technologies"
              placeholder="e.g., Python, TensorFlow, React, Node.js"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              value={formData.technologies}
              onChange={handleChange}
            />
          </div>

          {/* Repository URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Repository URL
            </label>
            <input
              type="url"
              name="repositoryUrl"
              placeholder="https://github.com/username/repo"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              value={formData.repositoryUrl}
              onChange={handleChange}
            />
            <p className="text-xs text-gray-500 mt-1">
              Link to your source code (GitHub, GitLab, etc.)
            </p>
          </div>

          {/* Demo URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Demo URL
            </label>
            <input
              type="url"
              name="demoUrl"
              placeholder="https://example-demo.com"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              value={formData.demoUrl}
              onChange={handleChange}
            />
            <p className="text-xs text-gray-500 mt-1">
              Live demo link if available
            </p>
          </div>

          {/* Submit Button */}
          <div className="flex space-x-4 pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
            >
              {submitting ? 'Creating...' : 'Create Submission'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/submissions')}
              className="bg-gray-300 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-400"
            >
              Cancel
            </button>
          </div>
        </div>
      </form>

      {/* Info Box */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-2">💡 Before You Submit</h3>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>Submissions are created in DRAFT status and can be edited</li>
          <li>Once submitted (FINAL), your solution cannot be edited</li>
          <li>Repository and demo links help judges evaluate your solution</li>
          <li>List all technologies your solution uses for reference</li>
        </ul>
      </div>
    </div>
  )
}

export default SubmissionForm
