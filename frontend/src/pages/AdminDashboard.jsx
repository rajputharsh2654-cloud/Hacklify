import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

const AdminDashboard = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalHackathons: 0,
    totalTeams: 0,
    totalSubmissions: 0,
    usersByRole: {}
  })
  const [users, setUsers] = useState([])
  const [hackathons, setHackathons] = useState([])
  const [recentAudit, setRecentAudit] = useState([])
  const [loading, setLoading] = useState(true)
  const [userFilter, setUserFilter] = useState('all')
  const [userSearch, setUserSearch] = useState('')
  const [statusData, setStatusData] = useState(null)
  const [statusLoading, setStatusLoading] = useState(false)

  useEffect(() => {
    fetchDashboardData()
    fetchStatus()

    // Poll status every 30 seconds
    const interval = setInterval(() => {
      fetchStatus()
    }, 30000)

    return () => clearInterval(interval)
  }, [userFilter, userSearch])

  const fetchStatus = async () => {
    try {
      setStatusLoading(true)
      const res = await api.get('/status')
      setStatusData(res.data)
    } catch (error) {
      console.error('Error fetching status:', error)
      setStatusData({ success: false, error: error?.response?.data || error.message })
    } finally {
      setStatusLoading(false)
    }
  }

  const fetchDashboardData = async () => {
    try {
      // Fetch all data in parallel
      const [usersRes, hackathonsRes, teamsRes, submissionsRes, auditRes] = await Promise.all([
        api.get('/users', { params: { role: userFilter !== 'all' ? userFilter : undefined, search: userSearch || undefined } }),
        api.get('/hackathons'),
        api.get('/teams'),
        api.get('/submissions'),
        api.get('/audit', { params: { limit: 10 } })
      ])

      const allUsers = usersRes?.data?.users || []
      const allHackathons = hackathonsRes.data.hackathons || []
      const allTeams = teamsRes.data.teams || []
      const allSubmissions = submissionsRes.data.submissions || []

      // Calculate stats
      const usersByRole = {
        participant: allUsers.filter(u => u.role === 'participant').length,
        judge: allUsers.filter(u => u.role === 'judge').length,
        organizer: allUsers.filter(u => u.role === 'organizer').length,
        admin: allUsers.filter(u => u.role === 'admin').length
      }

      setStats({
        totalUsers: allUsers.length,
        totalHackathons: allHackathons.length,
        totalTeams: allTeams.length,
        totalSubmissions: allSubmissions.length,
        usersByRole
      })

      setUsers(allUsers)
      setHackathons(allHackathons.slice(0, 5)) // Show recent 5
      setRecentAudit(auditRes.data.events || [])
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      toast.error('Failed to fetch dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const handleUserStatusToggle = async (userId, currentStatus) => {
    try {
      await api.put(`/users/${userId}`, { isActive: !currentStatus })
      toast.success(`User ${!currentStatus ? 'activated' : 'deactivated'}`)
      fetchDashboardData()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update user status')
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
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <div className="flex space-x-4">
          <Link
            to="/hackathons/new"
            className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
          >
            Create Hackathon
          </Link>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Total Users</h3>
          <p className="text-3xl font-bold text-primary-600">{stats.totalUsers}</p>
          <div className="mt-2 text-sm text-gray-500">
            <div>Participants: {stats.usersByRole.participant || 0}</div>
            <div>Judges: {stats.usersByRole.judge || 0}</div>
            <div>Organizers: {stats.usersByRole.organizer || 0}</div>
            <div>Admins: {stats.usersByRole.admin || 0}</div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Hackathons</h3>
          <p className="text-3xl font-bold text-primary-600">{stats.totalHackathons}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Teams</h3>
          <p className="text-3xl font-bold text-primary-600">{stats.totalTeams}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Submissions</h3>
          <p className="text-3xl font-bold text-primary-600">{stats.totalSubmissions}</p>
        </div>
      </div>

      {/* System Status Card */}
      <div className="mb-6">
        <div className="bg-white p-4 rounded-lg shadow-md mb-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">System Status</h3>
            <div>
              <button onClick={fetchStatus} className="mr-2 px-3 py-1 bg-primary-600 text-white rounded text-sm">Run Check</button>
              {statusLoading && <span className="text-sm text-gray-500">Checking...</span>}
            </div>
          </div>
          {statusData ? (
            statusData.success ? (
              <div className="mt-3 grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 rounded">
                  <div className="text-sm text-gray-600">MongoDB Connected</div>
                  <div className={`font-semibold ${statusData.checks?.mongoConnected ? 'text-green-600' : 'text-red-600'}`}>
                    {String(statusData.checks?.mongoConnected)}
                  </div>
                  <div className="text-xs text-gray-500">mongoState: {statusData.checks?.mongoState}</div>
                </div>
                <div className="p-3 bg-gray-50 rounded">
                  <div className="text-sm text-gray-600">DB Ping</div>
                  <div className={`font-semibold ${statusData.checks?.dbPing ? 'text-green-600' : 'text-yellow-600'}`}>
                    {String(statusData.checks?.dbPing)}
                  </div>
                  <div className="text-xs text-gray-500">Counts: U:{statusData.checks?.counts?.users} H:{statusData.checks?.counts?.hackathons} T:{statusData.checks?.counts?.teams} S:{statusData.checks?.counts?.submissions}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-sm text-gray-600 mb-2">Recent Teams</div>
                  {statusData.recentTeams && statusData.recentTeams.length > 0 ? (
                    <div className="space-y-2">
                      {statusData.recentTeams.map((t) => (
                        <div key={t._id} className="p-2 bg-white border rounded flex justify-between items-center">
                          <div>
                            <div className="font-medium">{t.name}</div>
                            <div className="text-xs text-gray-500">Created: {new Date(t.createdAt).toLocaleString()}</div>
                          </div>
                          <div className="font-mono text-sm text-primary-600">{t.inviteCode}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm text-gray-500">No recent teams</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-sm text-red-600 mt-3">Status check failed: {JSON.stringify(statusData.error || statusData)}</div>
            )
          ) : (
            <div className="text-sm text-gray-500 mt-3">No status data yet. Click "Run Check" to execute.</div>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8 mb-8">
        {/* User Management */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">User Management</h2>
          </div>
          
          <div className="mb-4 space-y-2">
            <input
              type="text"
              placeholder="Search users..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
            <div className="flex space-x-2">
              {['all', 'participant', 'judge', 'organizer', 'admin'].map((role) => (
                <button
                  key={role}
                  onClick={() => setUserFilter(role)}
                  className={`px-3 py-1 rounded-md text-sm ${
                    userFilter === role
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {users.length === 0 ? (
              <p className="text-gray-500">No users found</p>
            ) : (
              users.map((u) => (
                <div key={u._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <div className="font-semibold">{u.name}</div>
                    <div className="text-sm text-gray-500">{u.email}</div>
                    <div className="text-xs">
                      <span className={`px-2 py-1 rounded ${
                        u.role === 'admin' ? 'bg-red-100 text-red-800' :
                        u.role === 'organizer' ? 'bg-blue-100 text-blue-800' :
                        u.role === 'judge' ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {u.role}
                      </span>
                      {!u.isActive && (
                        <span className="ml-2 px-2 py-1 rounded bg-red-100 text-red-800 text-xs">
                          Inactive
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleUserStatusToggle(u._id, u.isActive)}
                    className={`px-3 py-1 rounded text-sm ${
                      u.isActive
                        ? 'bg-red-100 text-red-700 hover:bg-red-200'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}
                  >
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Hackathons */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">Recent Hackathons</h2>
            <Link
              to="/hackathons"
              className="text-primary-600 hover:text-primary-700 text-sm"
            >
              View All
            </Link>
          </div>
          <div className="space-y-4">
            {hackathons.length === 0 ? (
              <p className="text-gray-500">No hackathons</p>
            ) : (
              hackathons.map((hackathon) => (
                <Link
                  key={hackathon._id}
                  to={`/hackathons/${hackathon._id}`}
                  className="block p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                >
                  <h3 className="font-semibold mb-1">{hackathon.title}</h3>
                  <div className="text-sm text-gray-500">
                    <div>Status: {hackathon.status}</div>
                    <div>Participants: {hackathon.participants?.length || 0}</div>
                    <div>Created: {format(new Date(hackathon.createdAt), 'MMM dd, yyyy')}</div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Audit Log */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold mb-4">Recent Activity</h2>
        <div className="space-y-2">
          {recentAudit.length === 0 ? (
            <p className="text-gray-500">No recent activity</p>
          ) : (
            recentAudit.map((event) => (
              <div key={event._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-semibold">{event.action}</div>
                  <div className="text-sm text-gray-500">
                    {event.user?.name} - {event.entityType} - {format(new Date(event.timestamp), 'MMM dd, yyyy HH:mm')}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard

