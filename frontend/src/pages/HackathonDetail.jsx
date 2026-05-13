import React, { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

const HackathonDetail = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [hackathon, setHackathon] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchHackathon()
  }, [id])

  const fetchHackathon = async () => {
    // Don't fetch if id is 'new' - this should be handled by HackathonForm route
    if (id === 'new') {
      setLoading(false)
      return
    }

    try {
      const response = await api.get(`/hackathons/${id}`)
      setHackathon(response.data.hackathon)
    } catch (error) {
      console.error('Error fetching hackathon:', error)
      toast.error('Failed to fetch hackathon details')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async () => {
    try {
      const response = await api.post(`/hackathons/${id}/register`)
      toast.success(response.data?.message || 'Successfully registered!')
      fetchHackathon()
    } catch (error) {
      console.error('Registration error:', error.response?.data)
      const errorMessage = error.response?.data?.message || 'Failed to register'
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

  if (!hackathon) {
    return <div className="max-w-7xl mx-auto px-4 py-8">Hackathon not found</div>
  }

  const isRegistered = hackathon.participants?.some(p => 
    (typeof p === 'object' ? p._id : p) === (user?.id || user?._id)
  )

  const isOrganizerOrAdmin = user && (user.role === 'organizer' || user.role === 'admin')
  const isHackathonOwner = hackathon && hackathon.organizer && 
    (typeof hackathon.organizer === 'object' ? hackathon.organizer._id : hackathon.organizer) === (user?.id || user?._id)
  const canManage = isOrganizerOrAdmin && (isHackathonOwner || user.role === 'admin')

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-lg shadow-md p-8">
        <h1 className="text-4xl font-bold mb-4">{hackathon.title}</h1>
        <div className="mb-6">
          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
            hackathon.status === 'active' ? 'bg-green-100 text-green-800' :
            hackathon.status === 'registration' ? 'bg-blue-100 text-blue-800' :
            hackathon.status === 'completed' ? 'bg-gray-100 text-gray-800' :
            'bg-yellow-100 text-yellow-800'
          }`}>
            {hackathon.status}
          </span>
        </div>

        <div className="prose max-w-none mb-8">
          <p className="text-gray-700 text-lg">{hackathon.description}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div>
            <h3 className="text-lg font-semibold mb-2">Schedule</h3>
            <div className="space-y-2 text-gray-600">
              <div>Registration: {format(new Date(hackathon.registrationStart), 'MMM dd, yyyy')} - {format(new Date(hackathon.registrationEnd), 'MMM dd, yyyy')}</div>
              <div>Start: {format(new Date(hackathon.startDate), 'MMM dd, yyyy HH:mm')}</div>
              <div>End: {format(new Date(hackathon.endDate), 'MMM dd, yyyy HH:mm')}</div>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-2">Details</h3>
            <div className="space-y-2 text-gray-600">
              <div>Participants: {hackathon.participants?.length || 0}</div>
              <div>Judges: {hackathon.judges?.length || 0}</div>
              <div>Team Size: {hackathon.minTeamSize} - {hackathon.maxTeamSize} members</div>
            </div>
          </div>
        </div>

        {hackathon.rules && hackathon.rules.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-2">Rules</h3>
            <ul className="list-disc list-inside space-y-1 text-gray-600">
              {hackathon.rules.map((rule, index) => (
                <li key={index}>{rule}</li>
              ))}
            </ul>
          </div>
        )}

        {hackathon.prizes && hackathon.prizes.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-2">Prizes</h3>
            <div className="grid md:grid-cols-3 gap-4">
              {hackathon.prizes.map((prize, index) => (
                <div key={index} className="bg-gray-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-primary-600">#{prize.position}</div>
                  <div className="font-semibold">{prize.title}</div>
                  <div className="text-gray-600">{prize.value}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex space-x-4">
          {(hackathon.status === 'registration' || hackathon.status === 'upcoming') && !isRegistered && (
            <button
              onClick={handleRegister}
              className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700"
            >
              Register for Hackathon
            </button>
          )}
          {isRegistered && (
            <>
              <Link
                to="/teams"
                className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700"
              >
                Create/Join Team
              </Link>
              {(hackathon.status === 'active' || hackathon.status === 'judging') && (
                <Link
                  to="/submissions/new"
                  className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
                >
                  Create Submission
                </Link>
              )}
            </>
          )}
          {canManage && (
            <>
              <Link
                to={`/hackathons/${hackathon._id}/edit`}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
              >
                Edit
              </Link>
              <Link
                to={`/hackathons/${hackathon._id}/challenges`}
                className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700"
              >
                Manage Challenges
              </Link>
              <Link
                to={`/hackathons/${hackathon._id}/judges`}
                className="bg-purple-600 text-white px-6 py-2 rounded-md hover:bg-purple-700"
              >
                Manage Judges
              </Link>
              <Link
                to={`/hackathons/${hackathon._id}/participants`}
                className="bg-orange-600 text-white px-6 py-2 rounded-md hover:bg-orange-700"
              >
                Manage Participants
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default HackathonDetail

