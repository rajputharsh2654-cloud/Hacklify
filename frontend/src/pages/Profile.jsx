import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'

const Profile = () => {
  const { user, fetchUser } = useAuth()
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    skills: []
  })
  const [skillsInput, setSkillsInput] = useState('')

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        bio: user.bio || '',
        skills: user.skills || []
      })
      setSkillsInput((user.skills || []).join(', '))
    }
  }, [user])

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSkillsChange = (e) => {
    setSkillsInput(e.target.value)
    const skills = e.target.value.split(',').map(s => s.trim()).filter(s => s)
    setFormData({
      ...formData,
      skills
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.put(`/users/${user.id}`, {
        ...formData,
        skills: formData.skills
      })
      toast.success('Profile updated successfully!')
      fetchUser()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile')
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">Profile</h1>

      <div className="bg-white rounded-lg shadow-md p-8">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name
              </label>
              <input
                type="text"
                name="name"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                value={formData.name}
                onChange={handleChange}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
                value={user?.email || ''}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role
              </label>
              <input
                type="text"
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
                value={user?.role || ''}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bio
              </label>
              <textarea
                name="bio"
                rows="4"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                value={formData.bio}
                onChange={handleChange}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Skills (comma-separated)
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                value={skillsInput}
                onChange={handleSkillsChange}
                placeholder="React, Node.js, Python"
              />
            </div>
            <button
              type="submit"
              className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700"
            >
              Update Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Profile

