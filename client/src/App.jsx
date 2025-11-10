import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import HomePage from './Pages/HomePage.jsx'
import LoginPage from './Pages/Loginpage.jsx'
import ProfilePage from './Pages/ProfilePage.jsx'
import {Toaster} from "react-hot-toast";
import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext.jsx'

const App = () => {
  const {authUser} = useContext(AuthContext)
  return (
    <div className='bg-[url("./src/assets/bgImage.svg")] 
    bg-contain'>
    <Toaster></Toaster>
      <Routes>
        <Route path='/' element={authUser ? <HomePage/> : <Navigate to='/login'/>}/>
        <Route path='/login' element={!authUser ? <LoginPage/> : <Navigate to="/"/>}/>
        <Route path='/profile' element={authUser ? <ProfilePage/> : <Navigate to='/login'/>}/>
      </Routes>
      
    </div>
  )
}

export default App
