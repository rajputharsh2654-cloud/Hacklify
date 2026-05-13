import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const ManageParticipants = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [hackathon, setHackathon] = useState(null)
  const [participants, setParticipants] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterTeam, setFilterTeam] = useState('')

  useEffect(() => {
    fetchHackathonAndParticipants()
  }, [id])

  const fetchHackathonAndParticipants = async () => {
    try {
      const response = await api.get(`/hackathons/${id}`)
      setHackathon(response.data.hackathon)
      setParticipants(response.data.hackathon.participants || [])
    } catch (error) {
      console.error('Error fetching hackathon:', error)
      toast.error('Failed to load hackathon')
      navigate('/hackathons')
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveParticipant = async (participantId) => {
    if (!window.confirm('Are you sure you want to remove this participant?')) {
      return
    }

    try {
      await api.delete(`/hackathons/${id}/participants/${participantId}`)
      toast.success('Participant removed successfully')
      fetchHackathonAndParticipants()
    } catch (error) {
      console.error('Error removing participant:', error)
      toast.error(error.response?.data?.message || 'Failed to remove participant')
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

  const filteredParticipants = participants.filter(participant => {
    const participantData = typeof participant === 'object' ? participant : { _id: participant }
    const name = participantData.name || participantData.email || ''
    return name.toLowerCase().includes(searchTerm.toLowerCase())
  })

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <button
          onClick={() => navigate(`/hackathons/${id}`)}
          className="text-primary-600 hover:text-primary-700 mb-4"
        >
          ← Back to Hackathon
        </button>
        <h1 className="text-3xl font-bold">{hackathon.title} - Manage Participants</h1>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Participants ({filteredParticipants.length})</h2>
            <span className="text-sm text-gray-600">
              Total: {participants.length} {hackathon.maxParticipants && `/ ${hackathon.maxParticipants}`}
            </span>
          </div>
          <input
            type="text"
            placeholder="Search participants by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
          />
        </div>

        {filteredParticipants.length === 0 ? (
          <p className="text-gray-500 text-center py-8">
            {participants.length === 0 ? 'No participants registered yet' : 'No participants match your search'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4">Name</th>
                  <th className="text-left py-3 px-4">Email</th>
                  <th className="text-left py-3 px-4">Skills</th>
                  <th className="text-right py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredParticipants.map(participant => {
                  const participantData = typeof participant === 'object' ? participant : { _id: participant }
                  const skills = participantData.skills ? (
                    Array.isArray(participantData.skills) 
                      ? participantData.skills.join(', ')
                      : participantData.skills
                  ) : '-'
                  
                  return (
                    <tr key={participantData._id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">{participantData.name || 'Unknown'}</td>
                      <td className="py-3 px-4">{participantData.email || 'No email'}</td>
                      <td className="py-3 px-4 text-sm text-gray-600">{skills}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleRemoveParticipant(participantData._id)}
                          className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 text-sm"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default ManageParticipants
