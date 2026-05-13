// import React from 'react'
// import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
// import { Toaster } from 'react-hot-toast'
// import { AuthProvider } from './context/AuthContext'
// import PrivateRoute from './components/PrivateRoute'
// import Navbar from './components/Navbar'
// import Home from './pages/Home'
// import Login from './pages/Login'
// import Register from './pages/Register'
// import Dashboard from './pages/Dashboard'
// import Hackathons from './pages/Hackathons'
// import HackathonDetail from './pages/HackathonDetail'
// import HackathonForm from './pages/HackathonForm'
// import ManageJudges from './pages/ManageJudges'
// import ManageParticipants from './pages/ManageParticipants'
// import ChallengesManagement from './pages/ChallengesManagement'
// import Teams from './pages/Teams'
// import TeamDetail from './pages/TeamDetail'
// import Submissions from './pages/Submissions'
// import SubmissionDetail from './pages/SubmissionDetail'
// import SubmissionForm from './pages/SubmissionForm'
// import Judging from './pages/Judging'
// import JudgingDashboard from './pages/JudgingDashboard'
// import Profile from './pages/Profile'
// import Notifications from './pages/Notifications'

// function App() {
//   return (
//     <Router>
//       <AuthProvider>
//         <div className="min-h-screen bg-gray-50">
//           <Navbar />
//           <Routes>
//             <Route path="/" element={<Home />} />
//             <Route path="/login" element={<Login />} />
//             <Route path="/register" element={<Register />} />
//             <Route
//               path="/dashboard"
//               element={
//                 <PrivateRoute>
//                   <Dashboard />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/hackathons"
//               element={
//                 <PrivateRoute>
//                   <Hackathons />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/hackathons/new"
//               element={
//                 <PrivateRoute>
//                   <HackathonForm />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/hackathons/:id/edit"
//               element={
//                 <PrivateRoute>
//                   <HackathonForm />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/hackathons/:id/judges"
//               element={
//                 <PrivateRoute>
//                   <ManageJudges />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/hackathons/:id/challenges"
//               element={
//                 <PrivateRoute>
//                   <ChallengesManagement />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/hackathons/:id/participants"
//               element={
//                 <PrivateRoute>
//                   <ManageParticipants />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/hackathons/:id"
//               element={
//                 <PrivateRoute>
//                   <HackathonDetail />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/teams"
//               element={
//                 <PrivateRoute>
//                   <Teams />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/teams/:id"
//               element={
//                 <PrivateRoute>
//                   <TeamDetail />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/submissions"
//               element={
//                 <PrivateRoute>
//                   <Submissions />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/submissions/new"
//               element={
//                 <PrivateRoute>
//                   <SubmissionForm />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/submissions/:id"
//               element={
//                 <PrivateRoute>
//                   <SubmissionDetail />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/judging"
//               element={
//                 <PrivateRoute>
//                   <Judging />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/judging-dashboard"
//               element={
//                 <PrivateRoute>
//                   <JudgingDashboard />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/profile"
//               element={
//                 <PrivateRoute>
//                   <Profile />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/notifications"
//               element={
//                 <PrivateRoute>
//                   <Notifications />
//                 </PrivateRoute>
//               }
//             />
//             <Route path="*" element={<Navigate to="/" replace />} />
//           </Routes>
//           <Toaster position="top-right" />
//         </div>
//       </AuthProvider>
//     </Router>
//   )
// }

// export default App

import { useEffect } from "react";

function App() {

  useEffect(() => {
    fetch("https://your-backend.onrender.com/test")
      .then((res) => res.json())
      .then((data) => console.log(data))
      .catch((err) => console.log(err));
  }, []);

  return <h1>Testing Backend</h1>;
}

export default App;