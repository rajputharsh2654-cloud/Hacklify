import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const Teams = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [createFormData, setCreateFormData] = useState({
    name: '',
    hackathon: ''
  })
  const [hackathons, setHackathons] = useState([])

  useEffect(() => {
    fetchTeams()
    fetchHackathons()
  }, [])

  const fetchTeams = async () => {
    try {
      const response = await api.get('/teams')
      setTeams(response.data.teams || [])
    } catch (error) {
      console.error('Error fetching teams:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchHackathons = async () => {
    try {
      // Fetch all hackathons and filter to only show ones where user is registered
      const response = await api.get('/hackathons')
      const allHackathons = response.data.hackathons || []
      
      console.log('All hackathons:', allHackathons)
      console.log('Current user:', user)
      
      // Filter hackathons where user is a participant and status allows team creation
      const registeredHackathons = allHackathons.filter(h => {
        // Get the user ID (could be in id or _id)
        const userId = user?.id || user?._id
        
        console.log('Checking hackathon:', h.title, 'Participants:', h.participants)
        
        // Check if user is in participants array
        const isParticipant = h.participants && h.participants.some(p => {
          // Handle both ObjectId and string comparisons
          const pId = typeof p === 'object' ? (p._id || p) : p
          return pId.toString() === userId.toString()
        })
        
        // Check if hackathon status allows team creation
        const validStatus = ['registration', 'active', 'upcoming'].includes(h.status)
        
        console.log('Hackathon:', h.title, 'isParticipant:', isParticipant, 'validStatus:', validStatus)
        
        return isParticipant && validStatus
      })
      
      console.log('Registered hackathons:', registeredHackathons)
      setHackathons(registeredHackathons)
    } catch (error) {
      console.error('Error fetching hackathons:', error)
      toast.error('Failed to fetch hackathons')
    }
  }

  const handleCreateTeam = async (e) => {
    e.preventDefault()
    
    // Validate form data before sending
    if (!createFormData.name || !createFormData.name.trim()) {
      toast.error('Team name is required')
      return
    }
    
    if (!createFormData.hackathon) {
      toast.error('Please select a hackathon')
      return
    }
    
    try {
      console.log('Creating team with data:', {
        name: createFormData.name,
        hackathon: createFormData.hackathon
      })
      
      const response = await api.post('/teams', {
        name: createFormData.name.trim(),
        hackathon: createFormData.hackathon
      })
      
      console.log('Team created response:', response.data)
      const newTeamId = response.data.team?._id
      
      toast.success(response.data?.message || 'Team created successfully!')
      setShowCreateForm(false)
      setCreateFormData({ name: '', hackathon: '' })
      
      // Navigate to team detail page to see invite code
      if (newTeamId) {
        setTimeout(() => {
          navigate(`/teams/${newTeamId}`)
        }, 500) // Small delay to let toast show
      } else {
        fetchTeams()
      }
    } catch (error) {
      console.error('Error creating team:', error.response?.data)
      console.error('Full error:', error)
      
      let errorMessage = 'Failed to create team'
      
      if (error.response?.data) {
        // Show the main message first
        if (error.response.data.message) {
          errorMessage = error.response.data.message
        }
        
        // If there are validation errors, append them
        if (error.response.data.errors && Array.isArray(error.response.data.errors)) {
          const validationMessages = error.response.data.errors
            .map(err => err.msg || err.message || JSON.stringify(err))
            .filter(msg => msg && msg !== 'null')
            .join(', ')
          
          if (validationMessages) {
            errorMessage = errorMessage + ': ' + validationMessages
          }
        }
      }
      
      console.log('Final error message:', errorMessage)
      toast.error(errorMessage)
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
        <h1 className="text-3xl font-bold">Teams</h1>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
        >
          {showCreateForm ? 'Cancel' : 'Create Team'}
        </button>
      </div>

      {showCreateForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-8">
          <h2 className="text-xl font-semibold mb-4">Create New Team</h2>
          <form onSubmit={handleCreateTeam}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Team Name
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  value={createFormData.name}
                  onChange={(e) => setCreateFormData({ ...createFormData, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Hackathon
                </label>
                <select
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  value={createFormData.hackathon}
                  onChange={(e) => setCreateFormData({ ...createFormData, hackathon: e.target.value })}
                >
                  <option value="">Select a hackathon</option>
                  {hackathons.length === 0 ? (
                    <option value="" disabled>No registered hackathons available</option>
                  ) : (
                    hackathons.map((h) => (
                      <option key={h._id} value={h._id}>
                        {h.title} ({h.status})
                      </option>
                    ))
                  )}
                </select>
                {hackathons.length === 0 && (
                  <p className="text-sm text-gray-500 mt-1">
                    You need to register for a hackathon first before creating a team.
                  </p>
                )}
              </div>
              <button
                type="submit"
                className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
              >
                Create Team
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {teams.length === 0 ? (
          <p className="text-gray-500 col-span-full">No teams found</p>
        ) : (
          teams.map((team) => (
            <Link
              key={team._id}
              to={`/teams/${team._id}`}
              className="block bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition"
            >
              <h3 className="text-xl font-semibold mb-2">{team.name}</h3>
              <p className="text-gray-600 mb-2">
                Hackathon: {team.hackathon?.title || 'N/A'}
              </p>
              <div className="text-sm text-gray-500 mb-2">
                Leader: {team.leader?.name || 'N/A'}
              </div>
              <div className="text-sm text-gray-500">
                Members: {team.members?.length || 0}
              </div>
              <div className="mt-4">
                <span className={`px-2 py-1 rounded text-xs ${
                  team.status === 'active' ? 'bg-green-100 text-green-800' :
                  team.status === 'forming' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {team.status}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}

export default Teams

