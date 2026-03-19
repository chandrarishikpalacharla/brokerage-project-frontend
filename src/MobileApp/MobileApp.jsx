import React from 'react'
import Footer from '../Footer'
import MobileLoginPage from './MobileAuth/MobileLoginPage'
import './MobileApp.css'
import { Routes, Route, Navigate } from 'react-router-dom';

import MobileCreateAccount from './MobileAuth/MobileCreateAccount';
import MobileHomePage from './MobileHomePage/MobileHomePage';
import ForgetPage from '../ForgetPage';
import DashBoard from './MobileHomePage/DashBoard/DashBoard';
import Settings from './MobileHomePage/Settings/Settings';
import Admin from './MobileHomePage/Admin/Admin';
import FileUpload from './MobileHomePage/Uploads/FileUpload';
import UserUpload from './MobileHomePage/Uploads/UserUpload';
import GenerateFile from './MobileHomePage/Uploads/GenerateFile';
import UploadDashboard from './MobileHomePage/DashBoard/UploadDashboard';
import ApproverDashboard from './MobileHomePage/DashBoard/ApproverDashboard';
import CycleProcess from './MobileHomePage/CycleProcess';

const MobileApp = () => {
  return (
    <div className='MobileApp'>
        <Routes>
            <Route path='/' element={
                <>
                    <MobileLoginPage/>
                     <Footer/>
                </>
            } />
            <Route path="/create-account" element={<MobileCreateAccount/>} />
            <Route path="/home-page" element={<MobileHomePage/>}>
                <Route index element={<DashBoard/>}/>
                <Route path="dashboard" element={<DashBoard/>}>
                    <Route index element={<Navigate to="upload" replace />} />
                    <Route path="upload"    element={<UploadDashboard/>} />
                    <Route path="approval"  element={<ApproverDashboard/>} />
                </Route>
                <Route path="settings" element={<Settings />} />
                <Route path="upload" element={<FileUpload />} >
                   <Route index element={<UserUpload/>}/>
                    <Route path="userupload" element={<UserUpload/>}/>
                   <Route path="generatefile" element={<GenerateFile/>}/>
                </Route>
                <Route path="admin" element={<Admin />} />
                <Route path="cycle-process" element={<CycleProcess />} />
            </Route>
            <Route path="/forget-password" element={<ForgetPage/>} />
        </Routes>
    </div>
  )
}

export default MobileApp