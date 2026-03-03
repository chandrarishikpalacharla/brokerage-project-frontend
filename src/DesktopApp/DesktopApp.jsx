import React from 'react'
import DesktopLoginPage from './DesktopAuth/DesktopLoginPage'
import Footer from '../Footer'
import './DesktopApp.css'
import { Route, Routes } from 'react-router-dom'
import DesktopCreateAccount from './DesktopAuth/DesktopCreateAccount'
import DesktopHomePage from './DesktopHomePage/DesktopHomePage'
import ForgetPage from '../ForgetPage'
import DesktopDashboard from './DesktopHomePage/DasktopDashboard/DesktopDashboard'
import DesktopSettings from './DesktopHomePage/DesktopSettings/DesktopSettings'
import DesktopUploads from './DesktopHomePage/Uploads/DesktopUploads'
import DesktopAdmin from './DesktopHomePage/Admin/DesktopAdmin'
import DesktopUserUpload from './DesktopHomePage/Uploads/DesktopUserUpload'
import DesktopGenerateFile from './DesktopHomePage/Uploads/DesktopGenerateFile'

const DesktopApp = () => {
  return (
    <Routes>

      {/* Auth pages — split layout (left panel + right form) */}
      <Route path='/' element={
        <div className='Desktop'>
          <div className='DesktopLeft'>
            <h1>Welcome to Our Platform</h1>
          </div>
          <div className='DesktopApp'>
            <DesktopLoginPage/>
            <Footer/>
          </div>
        </div>
      }/>

      <Route path='/create-account' element={
        <div className='Desktop'>
          <div className='DesktopLeft'>
            <h1>Welcome to Our Platform</h1>
          </div>
          <div className='DesktopApp'>
            <DesktopCreateAccount/>
          </div>
        </div>
      }/>

      {/* Home page — full screen, no left panel */}
      <Route path='/home-page' element={<DesktopHomePage/>}>
            <Route index element={<DesktopDashboard/>}/>
            <Route path="dashboard" element={<DesktopDashboard/>} />
            <Route path="settings" element={<DesktopSettings />} />
            <Route path="upload" element={<DesktopUploads />} >
              <Route path="userupload" element={<DesktopUserUpload/>}/>
                   <Route path="generatefile" element={<DesktopGenerateFile/>}/>
            </Route>
            <Route path="admin" element={<DesktopAdmin />} />
      </Route>
      <Route path="/forget-password" element={<ForgetPage/>}
            />
    </Routes>
  )
}

export default DesktopApp