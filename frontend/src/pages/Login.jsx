// import React, { useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { useAuth } from "../context/AuthContext";

// const Login = () => {
//   const [formData, setFormData] = useState({
//     email: "",
//     password: "",
//   });
//   const [open, setOpen] = useState();
//   const [newPassword, setNewPassword] = useState();
//   const { login } = useAuth();
//   const navigate = useNavigate();

//   const handleChange = (e) => {
//     setFormData({
//       ...formData,
//       [e.target.name]: e.target.value,
//     });
//   };

//   const handlePasswordUpdate = () => {
//     setOpen(true), 2000;
//   };

//   const handleCancel = () => {
//     setOpen(false);
//   };
//   const handleConfirmPasswordUpdate = async (e) => {
//   e.preventDefault();

//   if (!resetEmail || !newPassword) {
//     alert("Please fill all fields.");
//     return;
//   }

//   try {
//     await updatePassword(resetEmail, newPassword);
//     alert("Password updated successfully!");
//     setOpen(false);
//   } catch (err) {
//     alert("Failed to update password");
//   }
// };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     const result = await login(formData.email, formData.password);
//     if (result.success) {
//       navigate("/dashboard");
//     }
//   };

//   return (
//     <div className="min-h-screen flex items-center justify-center z-0 bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
//       <div className="max-w-md w-full space-y-8">
//         <div>
//           <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
//             Sign in to your account
//           </h2>
//           <p className="mt-2 text-center text-sm text-gray-600">
//             Or{" "}
//             <Link
//               to="/register"
//               className="font-medium text-primary-500 hover:text-primary-700"
//             >
//               create a new account
//             </Link>
//           </p>
//         </div>
//         <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
//           <div className="rounded-md shadow-2xl -space-y-px flex flex-col gap-2 ">
//             <div>
//               <label htmlFor="email" className="sr-only">
//                 Email address
//               </label>
//               <input
//                 id="email"
//                 name="email"
//                 type="email"
//                 autoComplete="email"
//                 required
//                 className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 focus:z-10 sm:text-sm"
//                 placeholder="Email address"
//                 value={formData.email}
//                 onChange={handleChange}
//               />
//             </div>
//             <div>
//               <label htmlFor="password" className="sr-only">
//                 Password
//               </label>
//               <input
//                 id="password"
//                 name="password"
//                 type="password"
//                 autoComplete="current-password"
//                 required
//                 className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 focus:z-10 sm:text-sm"
//                 placeholder="Password"
//                 value={formData.password}
//                 onChange={handleChange}
//               />
//             </div>
//           </div>
//         </form>
//         <div className="text-sm  w-fit h-fit ">
//           <button
//             type="button"
//             onClick={handlePasswordUpdate}
//             className="hover:text-orange-600"
//           >
//             Forgot password ?{" "}
//           </button>
//         </div>
//         <div>
//           <button
//             type="submit"
//             className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
//           >
//             Sign in
//           </button>
//         </div>

//         {open && (
//           <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm flex justify-center items-center z-50">
//             <div className="bg-white p-6 rounded-xl shadow-xl w-[350px] space-y-4 animate-scale">
//               <h1 className="text-xl font-semibold text-center">
//                 Update Password
//               </h1>

//               <div className="flex flex-col gap-2">
//                 <label>Email:</label>
//                 <input
//                   type="email"
//                   required
//                   placeholder="Email address"
//                   className="border px-2 py-1 rounded"
//                 />
//               </div>

//               <div className="flex flex-col gap-2">
//                 <label>New password:</label>
//                 <input
//                   type="password"
//                   required
//                   placeholder="Enter new password"
//                   value={newPassword}
//                   onChange={(e) => setNewPassword(e.target.value)}
//                   className="border px-2 py-1 rounded"
//                 />
//               </div>

//               <div className="flex justify-between pt-2">
//                 <button
//                   onClick={handleConfirmPasswordUpdate}
//                   className="bg-blue-600 text-white px-3 py-1 rounded"
//                 >
//                   Confirm
//                 </button>

//                 <button
//                   onClick={handleCancel}
//                   className="text-red-600 font-medium"
//                 >
//                   Cancel
//                 </button>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default Login;
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });

  // Popup states
  const [open, setOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [emailExists, setEmailExists] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Open reset popup
  const handlePasswordUpdate = () => setOpen(true);

  // STEP 1: Check email
  const checkEmail = async () => {
    const res = await fetch("https://hacklify.onrender.com/api/apiapi/auth/check-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: resetEmail }),
    });

    const data = await res.json();
    alert(data.message);

    if (data.success) setEmailExists(true);
  };

  // STEP 2: Update password
  const updatePassword = async () => {
    if (!newPassword) return alert("Enter new password");

    const res = await fetch("https://hacklify.onrender.com/api/apiapi/auth/update-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: resetEmail, newPassword }),
    });

    const data = await res.json();
    alert(data.message);

    if (data.success) {
      setOpen(false);
      setEmailExists(false);
      setResetEmail("");
      setNewPassword("");
    }
  };

  // LOGIN SUBMISSION
  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(formData.email, formData.password);
    if (result.success) navigate("/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="flex flex-col gap-3">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          Sign in to your account
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Or{" "}
          <Link
            to="/register"
            className="font-medium text-primary-500 hover:text-primary-700"
          >
            create a new account
          </Link>
        </p>

        {/* LOGIN FORM */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            name="email"
            type="email"
            placeholder="Email address"
            className="w-full px-3 py-2 border rounded"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <input
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            className="w-full px-3 py-2 border rounded"
            value={formData.password}
            onChange={handleChange}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className=" flex text-sm "
          >
            {showPassword ? "Hide" : "Show"}
          </button>

          <button
            type="button"
            onClick={handlePasswordUpdate}
            className="text-blue-600 text-sm"
          >
            Forgot password?
          </button>

          <button
            type="submit"
            className="w-full py-2 bg-blue-600 text-white rounded"
          >
            Sign in
          </button>
        </form>
      </div>

      {/* FORGOT PASSWORD POPUP */}
      {open && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
          <div className="bg-white p-6 rounded-lg w-[350px] shadow-xl space-y-4">
            <h2 className="text-xl font-bold text-center">Reset Password</h2>

            {/* Step 1: Email */}
            <input
              type="email"
              className="w-full px-2 py-2 border rounded"
              placeholder="Enter your email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
            />

            {!emailExists && (
              <button
                type="button"
                onClick={checkEmail}
                className="w-full py-2 bg-blue-600 text-white rounded"
              >
                Check Email
              </button>
            )}

            {/* Step 2: New Password */}
            {emailExists && (
              <>
                <input
                  type={showPassword ? "text" : "password"}
                  className="w-full px-2 py-2 border rounded"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="text-sm"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
                <button
                  type="button"
                  onClick={updatePassword}
                  className="w-full py-2 bg-green-600 text-white rounded"
                >
                  Update Password
                </button>
              </>
            )}

            <button
              className="w-full py-2 text-red-600 font-bold"
              onClick={() => {
                setOpen(false);
                setEmailExists(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
