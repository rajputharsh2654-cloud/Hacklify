import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const TeamDetail = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const [team, setTeam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [inviteCode, setInviteCode] = useState('')

  useEffect(() => {
    fetchTeam()
  }, [id])

  const fetchTeam = async () => {
    try {
      console.log('Fetching team with ID:', id)
      const response = await api.get(`/teams/${id}`)
      console.log('Full team response:', response.data)
      console.log('Team data fetched:', response.data.team)
      console.log('Invite code from response:', response.data.team?.inviteCode)
      console.log('Team object keys:', Object.keys(response.data.team || {}))
      setTeam(response.data.team)
      if (response.data.team?.inviteCode) {
        console.log('✅ Invite code found:', response.data.team.inviteCode)
      } else {
        console.warn('⚠️ No invite code in response')
      }
    } catch (error) {
      console.error('Error fetching team:', error)
      toast.error('Failed to fetch team details')
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async (e) => {
    e.preventDefault()
    try {
      await api.post(`/teams/${id}/join`, { inviteCode })
      toast.success('Successfully joined team!')
      setInviteCode('')
      fetchTeam()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to join team')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!team) {
    return <div className="max-w-7xl mx-auto px-4 py-8">Team not found</div>
  }

  console.log('TeamDetail render - Checking leadership:')
  console.log('  team.leader:', team.leader)
  console.log('  team.leader._id:', team.leader._id)
  console.log('  team.leader._id type:', typeof team.leader._id)
  console.log('  user:', user)
  console.log('  user._id:', user?._id)
  console.log('  user._id type:', typeof user?._id)
  
  // Convert both to strings for comparison (since one might be string from JSON)
  const leaderId = String(team.leader._id)
  const userId = String(user?._id)
  const isLeader = leaderId === userId
  
  console.log('  leaderId:', leaderId)
  console.log('  userId:', userId)
  console.log('  isLeader result:', isLeader)
  
  const isMember = team.members?.some(m => String(m._id) === userId) || isLeader
  console.log('  isMember result:', isMember)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-lg shadow-md p-8">
        <h1 className="text-4xl font-bold mb-4">{team.name}</h1>
        <div className="mb-6">
          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
            team.status === 'active' ? 'bg-green-100 text-green-800' :
            team.status === 'forming' ? 'bg-yellow-100 text-yellow-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {team.status}
          </span>
        </div>

        <div className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Team Members</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <div className="font-semibold">{team.leader.name}</div>
                <div className="text-sm text-gray-500">{team.leader.email}</div>
                <span className="text-xs bg-primary-100 text-primary-800 px-2 py-1 rounded">Leader</span>
              </div>
            </div>
            {team.members?.map((member) => (
              <div key={member._id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-semibold">{member.name}</div>
                  <div className="text-sm text-gray-500">{member.email}</div>
                  {member.skills && member.skills.length > 0 && (
                    <div className="text-sm text-gray-600 mt-1">
                      Skills: {member.skills.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {isLeader && (
          <div className="mb-8 p-6 bg-blue-50 border-2 border-blue-200 rounded-lg">
            <h3 className="font-semibold mb-3 text-lg">📋 Team Invite Code</h3>
            {team.inviteCode ? (
              <>
                <p className="text-3xl font-mono font-bold text-primary-600 bg-white p-4 rounded border-2 border-primary-300 text-center">
                  {team.inviteCode}
                </p>
                <p className="text-sm text-gray-600 mt-3">
                  📌 Share this code with team members so they can join your team
                </p>
              </>
            ) : (
              <p className="text-sm text-red-600">
                ⚠️ Invite code is loading... Refresh the page if it doesn't appear
              </p>
            )}
          </div>
        )}

        {!isLeader && team.inviteCode && (
          <div className="mb-8 p-6 bg-green-50 border-2 border-green-200 rounded-lg">
            <h3 className="font-semibold mb-3 text-lg">📋 Team Invite Code</h3>
            <p className="text-3xl font-mono font-bold text-green-600 bg-white p-4 rounded border-2 border-green-300 text-center">
              {team.inviteCode}
            </p>
            <p className="text-sm text-gray-600 mt-3">
              ℹ️ This is your team's invite code. Members can use this to join.
            </p>
          </div>
        )}

        {!isMember && (
          <div className="mb-8 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold mb-2">Join Team</h3>
            <form onSubmit={handleJoin} className="flex space-x-2">
              <input
                type="text"
                placeholder="Enter invite code"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md"
                required
              />
              <button
                type="submit"
                className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
              >
                Join
              </button>
            </form>
          </div>
        )}

        <div>
          <h2 className="text-2xl font-semibold mb-4">Hackathon</h2>
          <div className="p-4 bg-gray-50 rounded-lg mb-8">
            <div className="font-semibold">{team.hackathon?.title || 'N/A'}</div>
            <div className="text-sm text-gray-600 mt-1">
              {team.hackathon?.description || 'No description'}
            </div>
          </div>
        </div>

        {isMember && (
          <div>
            <Link
              to="/submissions/new"
              className="inline-block bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 font-semibold"
            >
              + Create Submission
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

export default TeamDetail

