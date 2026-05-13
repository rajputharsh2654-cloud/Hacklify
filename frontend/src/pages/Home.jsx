import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Home = () => {
  const { user } = useAuth()

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Skill-Based Hackathon Platform
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-primary-100">
              Manage hackathons from planning to judging with comprehensive project governance
            </p>
            {!user && (
              <div className="space-x-4">
                <Link
                  to="/register"
                  className="bg-white text-primary-600 px-8 py-3 rounded-lg font-semibold hover:bg-primary-50 transition"
                >
                  Get Started
                </Link>
                <Link
                  to="/login"
                  className="bg-primary-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-600 transition"
                >
                  Login
                </Link>
              </div>
            )}
            {user && (
              <Link
                to="/dashboard"
                className="inline-block bg-white text-primary-600 px-8 py-3 rounded-lg font-semibold hover:bg-primary-50 transition"
              >
                Go to Dashboard
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">Features</h2>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-primary-600 text-4xl mb-4">👥</div>
            <h3 className="text-xl font-semibold mb-2">Role-Based Access</h3>
            <p className="text-gray-600">
              Participants, Judges, Organizers, and Admins with appropriate permissions
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-primary-600 text-4xl mb-4">🏆</div>
            <h3 className="text-xl font-semibold mb-2">Lifecycle Management</h3>
            <p className="text-gray-600">
              Complete hackathon lifecycle from creation to archiving
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-primary-600 text-4xl mb-4">👨‍👩‍👧‍👦</div>
            <h3 className="text-xl font-semibold mb-2">Team Formation</h3>
            <p className="text-gray-600">
              Easy team creation and member management with invite codes
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-primary-600 text-4xl mb-4">📝</div>
            <h3 className="text-xl font-semibold mb-2">Challenges & Submissions</h3>
            <p className="text-gray-600">
              Create challenges and manage submission workflow
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-primary-600 text-4xl mb-4">⭐</div>
            <h3 className="text-xl font-semibold mb-2">Evidence-Based Scoring</h3>
            <p className="text-gray-600">
              Multi-judge validation with evidence-based scoring system
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-primary-600 text-4xl mb-4">🔔</div>
            <h3 className="text-xl font-semibold mb-2">Notifications & Audit</h3>
            <p className="text-gray-600">
              Real-time notifications and comprehensive audit trail
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Home

