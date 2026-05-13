import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

const Hackathons = () => {
  const { user } = useAuth()
  const [hackathons, setHackathons] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchHackathons()
  }, [filter])

  const fetchHackathons = async () => {
    try {
      const params = filter !== 'all' ? { status: filter } : {}
      const response = await api.get('/hackathons', { params })
      setHackathons(response.data.hackathons || [])
    } catch (error) {
      console.error('Error fetching hackathons:', error)
      toast.error('Failed to fetch hackathons')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (hackathonId) => {
    try {
      const response = await api.post(`/hackathons/${hackathonId}/register`)
      toast.success(response.data?.message || 'Successfully registered for hackathon!')
      fetchHackathons()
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Hackathons</h1>
        {user && (user.role === 'organizer' || user.role === 'admin') && (
          <Link
            to="/hackathons/new"
            className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
          >
            Create Hackathon
          </Link>
        )}
      </div>

      <div className="mb-6">
        <div className="flex space-x-4">
          {['all', 'upcoming', 'registration', 'active', 'judging', 'completed'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-md ${
                filter === status
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {hackathons.length === 0 ? (
          <p className="text-gray-500 col-span-full">No hackathons found</p>
        ) : (
          hackathons.map((hackathon) => (
            <div key={hackathon._id} className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold mb-2">{hackathon.title}</h3>
              <p className="text-gray-600 mb-4 text-sm">
                {hackathon.description.substring(0, 150)}...
              </p>
              <div className="space-y-2 mb-4 text-sm text-gray-500">
                <div>Start: {format(new Date(hackathon.startDate), 'MMM dd, yyyy')}</div>
                <div>End: {format(new Date(hackathon.endDate), 'MMM dd, yyyy')}</div>
                <div>Status: <span className="font-semibold">{hackathon.status}</span></div>
                <div>Participants: {hackathon.participants?.length || 0}</div>
              </div>
              <div className="flex space-x-2">
                <Link
                  to={`/hackathons/${hackathon._id}`}
                  className="flex-1 bg-primary-600 text-white text-center px-4 py-2 rounded-md hover:bg-primary-700"
                >
                  View Details
                </Link>
                {(hackathon.status === 'registration' || hackathon.status === 'upcoming') &&
                  !hackathon.participants?.some(p => 
                    (typeof p === 'object' ? p._id : p) === (user?.id || user?._id)
                  ) && (
                    <button
                      onClick={() => handleRegister(hackathon._id)}
                      className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
                    >
                      Register
                    </button>
                  )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default Hackathons


